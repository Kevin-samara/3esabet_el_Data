"""ML Models Hub - backend.

Responsibilities
1. Keep a registry of model APIs (data/models.json).
2. Read each API's OpenAPI spec (/openapi.json) and turn it into a simple
   description of its operations and input fields, so the frontend can build
   a form for any model without knowing it in advance.
3. Forward calls to the model APIs (a proxy), which avoids browser CORS limits.

Run:  python app.py      ->  http://127.0.0.1:5000
"""
import ipaddress
import json
import os
import re
import secrets
import socket
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlparse

import requests
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).parent
DATA_FILE = Path(os.environ.get("MODELS_FILE", BASE_DIR / "data" / "models.json"))
# Registering a model on localhost / a private network is blocked by default,
# so a deployed copy of this app cannot be used to probe internal services.
ALLOW_PRIVATE_HOSTS = os.environ.get("ALLOW_PRIVATE_HOSTS") == "1"

REQUEST_TIMEOUT = 30          # seconds (Vercel cold starts can be slow)
SPEC_TTL = 300                # seconds a fetched spec stays cached
MAX_BYTES = 2_000_000         # max size accepted from a model API
MAX_MODELS = 30
HTTP_METHODS = ("get", "post", "put", "patch", "delete")

app = Flask(__name__, static_folder="static", static_url_path="")
_file_lock = threading.Lock()
_spec_cache = {}              # base_url -> (fetched_at, spec)


class ApiError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


@app.errorhandler(ApiError)
def handle_api_error(err):
    return jsonify({"error": err.message}), err.status


# --------------------------------------------------------------------------
# Registry (JSON file)
# --------------------------------------------------------------------------
def load_models():
    if not DATA_FILE.exists():
        return []
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []


def save_models(models):
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(models, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(DATA_FILE)


def get_model(model_id):
    for m in load_models():
        if m["id"] == model_id:
            return m
    raise ApiError("الموديل غير موجود", 404)


def public(m):
    return {k: m.get(k) for k in ("id", "name", "base_url", "description", "builtin", "added_at")}


# --------------------------------------------------------------------------
# URL safety + fetching
# --------------------------------------------------------------------------
def normalize_base(url):
    """Accept a base URL, a /docs link or an /openapi.json link."""
    url = (url or "").strip()
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    url = re.sub(r"[?#].*$", "", url)
    url = re.sub(r"/(docs|redoc|openapi\.json)/?$", "", url, flags=re.I)
    return url.rstrip("/")


def check_host(url):
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ApiError("الرابط غير صالح. استخدم رابطًا يبدأ بـ http أو https")
    if ALLOW_PRIVATE_HOSTS:
        return
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    try:
        infos = socket.getaddrinfo(parsed.hostname, port)
    except socket.gaierror:
        raise ApiError("تعذر العثور على هذا العنوان. تأكد من كتابة الرابط صحيحًا")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ApiError("لا يمكن إضافة عنوان داخلي أو محلي")


def upstream(method, url, **kwargs):
    check_host(url)
    try:
        r = requests.request(method, url, timeout=REQUEST_TIMEOUT, allow_redirects=False, **kwargs)
    except requests.Timeout:
        raise ApiError("انتهت مهلة الاتصال بالـ API", 504)
    except requests.RequestException:
        raise ApiError("تعذر الاتصال بالـ API", 502)
    if len(r.content) > MAX_BYTES:
        raise ApiError("استجابة الـ API كبيرة جدًا", 502)
    return r


def fetch_spec(base_url, force=False):
    cached = _spec_cache.get(base_url)
    if cached and not force and time.time() - cached[0] < SPEC_TTL:
        return cached[1]
    r = upstream("GET", base_url + "/openapi.json")
    if 300 <= r.status_code < 400:
        raise ApiError("الـ API حوّل الطلب لعنوان آخر. استخدم الرابط النهائي له", 502)
    if r.status_code != 200:
        raise ApiError(f"لم أجد /openapi.json في هذا الـ API (الرد {r.status_code})", 422)
    try:
        spec = r.json()
    except ValueError:
        raise ApiError("الرد ليس JSON. هل الرابط لـ API يدعم OpenAPI؟", 422)
    if not isinstance(spec, dict) or not isinstance(spec.get("paths"), dict):
        raise ApiError("الملف ليس OpenAPI صالحًا", 422)
    _spec_cache[base_url] = (time.time(), spec)
    return spec


# --------------------------------------------------------------------------
# OpenAPI -> simple description
# --------------------------------------------------------------------------
def lookup_ref(ref, spec):
    node = spec
    for part in ref.lstrip("#/").split("/"):
        node = node.get(part, {}) if isinstance(node, dict) else {}
    return node


KEEP = ("title", "description", "default", "enum", "format", "minimum", "maximum",
        "minLength", "maxLength", "pattern", "examples", "example")


def simplify(s, spec, depth=0):
    """Flatten $ref / anyOf / allOf into a plain schema the form builder understands."""
    if not isinstance(s, dict) or depth > 8:
        return {}
    if "$ref" in s:
        return simplify(lookup_ref(s["$ref"], spec), spec, depth + 1)

    for key in ("anyOf", "oneOf"):
        if key in s:
            options = [o for o in s[key] if not (isinstance(o, dict) and o.get("type") == "null")]
            if len(options) == 1:
                out = simplify(options[0], spec, depth + 1)
                for k in KEEP:
                    if k in s:
                        out[k] = s[k]
                out["nullable"] = len(options) != len(s[key])
                return out
            return {"type": "json", "description": s.get("description")}

    if "allOf" in s:
        out = {}
        for part in s["allOf"]:
            merged = simplify(part, spec, depth + 1)
            props = {**out.get("properties", {}), **merged.get("properties", {})}
            req = list(dict.fromkeys(out.get("required", []) + merged.get("required", [])))
            out.update(merged)
            if props:
                out["properties"], out["required"] = props, req
        for k in KEEP:
            if k in s:
                out[k] = s[k]
        return out

    out = {}
    t = s.get("type")
    if isinstance(t, list):
        t = next((x for x in t if x != "null"), None)
    if t:
        out["type"] = t
    elif "properties" in s:
        out["type"] = "object"
    for k in KEEP:
        if k in s:
            out[k] = s[k]
    if "const" in s:
        out["enum"] = [s["const"]]
    if "properties" in s:
        out["properties"] = {k: simplify(v, spec, depth + 1) for k, v in s["properties"].items()}
        out["required"] = s.get("required", [])
    if "items" in s:
        out["items"] = simplify(s["items"], spec, depth + 1)
    return out


def describe_operations(spec):
    ops = []
    for path, item in spec.get("paths", {}).items():
        if not isinstance(item, dict):
            continue
        shared = item.get("parameters", [])
        for method in HTTP_METHODS:
            op = item.get(method)
            if not isinstance(op, dict):
                continue
            params = []
            for p in shared + op.get("parameters", []):
                if "$ref" in p:
                    p = lookup_ref(p["$ref"], spec)
                if p.get("in") in ("query", "path"):
                    params.append({
                        "name": p["name"],
                        "in": p["in"],
                        "required": p.get("required", p["in"] == "path"),
                        "schema": simplify(p.get("schema", {}), spec),
                    })
            body, unsupported = None, None
            content = (op.get("requestBody") or {}).get("content", {})
            if "application/json" in content:
                body = simplify(content["application/json"].get("schema", {}), spec)
            elif content:
                unsupported = ", ".join(content.keys())
            ops.append({
                "method": method.upper(),
                "path": path,
                "summary": op.get("summary") or op.get("operationId") or "",
                "description": (op.get("description") or "")[:400],
                "params": params,
                "body": body,
                "unsupported": unsupported,
            })
    return ops


# --------------------------------------------------------------------------
# Routes
# --------------------------------------------------------------------------
@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/api/health")
def health():
    return jsonify({"ok": True})


@app.get("/api/models")
def list_models():
    return jsonify([public(m) for m in load_models()])


@app.post("/api/models")
def add_model():
    payload = request.get_json(silent=True) or {}
    base_url = normalize_base(payload.get("url"))
    if not payload.get("url", "").strip():
        raise ApiError("اكتب رابط الـ API")
    check_host(base_url)
    spec = fetch_spec(base_url, force=True)
    info = spec.get("info", {}) if isinstance(spec.get("info"), dict) else {}
    name = (payload.get("name") or "").strip() or info.get("title") or urlparse(base_url).hostname
    with _file_lock:
        models = load_models()
        if len(models) >= MAX_MODELS:
            raise ApiError("وصلت للحد الأقصى من الموديلات", 400)
        if any(m["base_url"] == base_url for m in models):
            raise ApiError("هذا الـ API مضاف بالفعل", 409)
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "model"
        model = {
            "id": f"{slug}-{secrets.token_hex(2)}",
            "name": name[:80],
            "base_url": base_url,
            "description": (info.get("description") or "")[:300],
            "builtin": False,
            "added_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        models.append(model)
        save_models(models)
    return jsonify(public(model)), 201


@app.delete("/api/models/<model_id>")
def delete_model(model_id):
    with _file_lock:
        models = load_models()
        remaining = [m for m in models if m["id"] != model_id]
        if len(remaining) == len(models):
            raise ApiError("الموديل غير موجود", 404)
        save_models(remaining)
    return jsonify({"deleted": model_id})


@app.get("/api/models/<model_id>/status")
def model_status(model_id):
    model = get_model(model_id)
    started = time.time()
    try:
        fetch_spec(model["base_url"], force=True)
        return jsonify({"online": True, "ms": round((time.time() - started) * 1000)})
    except ApiError as err:
        return jsonify({"online": False, "error": err.message})


@app.get("/api/models/<model_id>/schema")
def model_schema(model_id):
    model = get_model(model_id)
    spec = fetch_spec(model["base_url"], force=request.args.get("refresh") == "1")
    info = spec.get("info", {}) if isinstance(spec.get("info"), dict) else {}
    return jsonify({
        "model": public(model),
        "info": {"title": info.get("title"), "version": info.get("version"),
                 "description": info.get("description")},
        "operations": describe_operations(spec),
    })


@app.post("/api/models/<model_id>/call")
def call_model(model_id):
    model = get_model(model_id)
    payload = request.get_json(silent=True) or {}
    method = str(payload.get("method", "")).upper()
    path = str(payload.get("path", ""))

    # Only operations that really exist in the model's spec can be called.
    spec = fetch_spec(model["base_url"])
    if not any(o["method"] == method and o["path"] == path for o in describe_operations(spec)):
        raise ApiError("هذه العملية غير موجودة في الـ API", 400)

    path_params = payload.get("path_params") or {}
    for name in re.findall(r"{([^}]+)}", path):
        if name not in path_params:
            raise ApiError(f"قيمة {name} مطلوبة")
        path = path.replace("{" + name + "}", quote(str(path_params[name]), safe=""))

    query = {k: (str(v).lower() if isinstance(v, bool) else v)
             for k, v in (payload.get("query") or {}).items() if v not in (None, "")}
    kwargs = {"params": query}
    if payload.get("body") is not None:
        kwargs["json"] = payload["body"]

    started = time.time()
    r = upstream(method, model["base_url"] + path, **kwargs)
    ms = round((time.time() - started) * 1000)
    try:
        data = r.json()
    except ValueError:
        data = r.text[:2000]
    return jsonify({"status": r.status_code, "ok": r.ok, "ms": ms, "data": data})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5000)),
            debug=os.environ.get("FLASK_DEBUG") == "1")
