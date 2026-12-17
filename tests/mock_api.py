"""A tiny fake model API shaped like a FastAPI/Pydantic v2 service.

Used only for testing: it serves /openapi.json (with $ref, anyOf-null, enums)
and a /predict endpoint, so the hub can be tested without the real APIs.
"""
from flask import Flask, jsonify, request

mock = Flask(__name__)

SPEC = {
    "openapi": "3.1.0",
    "info": {"title": "Mock Churn API", "version": "1.0.0",
             "description": "Fake model used for tests."},
    "paths": {
        "/predict": {
            "post": {
                "summary": "Predict",
                "operationId": "predict_predict_post",
                "requestBody": {"required": True, "content": {"application/json": {
                    "schema": {"$ref": "#/components/schemas/Features"}}}},
            }
        },
        "/info": {
            "get": {
                "summary": "Model info",
                "parameters": [{"name": "verbose", "in": "query", "required": False,
                                "schema": {"type": "boolean", "default": False}}],
            }
        },
        "/upload": {
            "post": {"summary": "Upload", "requestBody": {"content": {"multipart/form-data": {
                "schema": {"type": "object"}}}}}
        },
    },
    "components": {"schemas": {"Features": {
        "type": "object",
        "required": ["age", "plan"],
        "properties": {
            "age": {"type": "integer", "minimum": 18, "maximum": 90, "title": "Age"},
            "plan": {"$ref": "#/components/schemas/Plan"},
            "income": {"anyOf": [{"type": "number"}, {"type": "null"}], "title": "Income",
                       "default": None},
            "tags": {"type": "array", "items": {"type": "string"}, "title": "Tags"},
        },
    }, "Plan": {"type": "string", "enum": ["basic", "pro"], "title": "Plan"}}},
}


@mock.get("/openapi.json")
def openapi():
    return jsonify(SPEC)


@mock.post("/predict")
def predict():
    body = request.get_json(silent=True) or {}
    missing = [k for k in ("age", "plan") if k not in body]
    if missing:
        return jsonify({"detail": [{"loc": ["body", k], "msg": "Field required",
                                    "type": "missing"} for k in missing]}), 422
    p = 0.8 if body["plan"] == "basic" else 0.2
    return jsonify({"prediction": "Yes" if p > 0.5 else "No",
                    "probabilities": {"No": round(1 - p, 2), "Yes": p}})


@mock.get("/info")
def info():
    return jsonify({"model": "mock", "verbose": request.args.get("verbose")})


if __name__ == "__main__":
    mock.run(port=5055)
