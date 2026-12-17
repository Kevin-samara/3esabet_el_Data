/* Frontend logic: the 7-week journey + the models lab. No framework. */
const $ = (sel, root = document) => root.querySelector(sel);

/** Small DOM helper. Text is always inserted as text (never as HTML). */
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid != null && kid !== false) node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

async function api(path, opts = {}) {
  const res = await fetch("/api" + path, { headers: { "Content-Type": "application/json" }, ...opts });
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw new Error((data && data.error) || `خطأ ${res.status}`);
  return data;
}

const state = { week: 0, models: [], current: null, ops: [], chart: null, status: {}, lang: localStorage.getItem("mlhub-lang") || "ar" };
const I18N = {
  ar: { brand:"عصابة الداتا", homeNav:"الرئيسية", homeEyebrow:"مشروعنا في تعلم الآلة", projectNameLead:"عصابة", projectNameAccent:"الداتا", homeSubtitle:"مجموعة من مشاريع تعلم الآلة وواجهات API، تم تطويرها وتحويلها إلى تجربة تفاعلية واحدة.", modelsCount:"موديلات مستقلة", teamCount:"فرق عمل", platformCount:"منصة موحدة", teamEyebrow:"أصحاب المشروع", teamTitle:"فريق عصابة الداتا", teamLead:"تعرّف على أصحاب الموديلات والمساهمين في المشروع.", coreTeamRole:"المؤسسون وتطوير المنصة وتجميع المشاريع", platformTeam:"الفريق الأساسي", gamingOwner:"صاحب موديل Gaming Addiction", fitnessOwner:"صاحب موديل Fitness Coach", bankOwner:"أصحاب موديل Bank Marketing", tryModelBtn:"جرّب الموديل", directApi:"رابط الـ API", exploreTitle:"جاهز تستكشف الموديلات؟", exploreLead:"انتقل إلى معمل الموديلات وشغّل أي نموذج بنفسك.", exploreBtn:"استكشف الموديلات", journeyNav:"الأسابيع السبعة", labNav:"معمل الموديلات", heroTitle:"سبعة أسابيع من Python إلى موديلات تتوقع", heroLead:"هذا ملخص تفاعلي لرحلة التعلّم. اختر أي أسبوع على المنحنى لتشاهد ما تعلمته والكود المستخدم. وفي معمل الموديلات تجرّب الـ APIs الحقيقية، وتضيف موديلًا جديدًا بمجرد رابطه.", curveCaption:"الساعات التراكمية. اختر أسبوعًا من النقاط.", weekHeading:"الأسبوع", labTitle:"معمل الموديلات", labLead:"كل موديل هو API مستقل. الصفحة تقرأ وصفه من openapi.json وتبني فورم التجربة تلقائيًا، لذلك يعمل أي موديل جديد بدون تعديل في الكود.", addModel:"إضافة موديل", deleteModel:"حذف الموديل", confirmDelete:"هل أنت متأكد من حذف «{name}» من قائمة الموقع؟ لن يتم حذف الـ API الأصلي.", deleteSuccess:"تم حذف الموديل من القائمة.", footer:"الواجهة: HTML و CSS و JavaScript. الـ Backend: Flask. الموديلات: APIs مستقلة.", addHint:"الصق رابط الـ API أو رابط صفحة /docs الخاصة به. يجب أن يعرض الـ API الملف /openapi.json (مثل FastAPI).", apiUrl:"رابط الـ API", optionalName:"الاسم (اختياري)", checkAdd:"فحص وإضافة", cancel:"إلغاء", back:"العودة إلى كل الموديلات", previous:"السابق", next:"التالي", run:"تشغيل الموديل", calling:"جاري التشغيل…", operation:"العملية", docs:"صفحة الـ docs الأصلية", loading:"جاري قراءة وصف الـ API… قد يستغرق الطلب الأول بضع ثوانٍ.", noModels:"لا توجد موديلات بعد. اضغط «إضافة موديل» والصق رابط الـ API.", noOps:"لا توجد عمليات في هذا الـ API.", connectionError:"تعذر تحميل قائمة الموديلات. تأكد أن الـ Backend يعمل. ", addUrlError:"اكتب رابط الـ API", checking:"جاري فحص الـ API…", copy:"نسخ", copied:"تم النسخ", copyFailed:"تعذر النسخ", resultRaw:"الرد الخام (JSON)", prediction:"نتيجة التوقع", numericChart:"المؤشرات الرقمية", modelPage:"صفحة الموديل", tryModel:"أدخل البيانات وشغّل الموديل لعرض النتيجة والتحليل البياني." },
  en: { brand:"3esabet el data", homeNav:"Home", homeEyebrow:"OUR MACHINE LEARNING PROJECT", projectNameLead:"3esabet", projectNameAccent:"el data", homeSubtitle:"A collection of machine-learning projects and APIs, brought together in one interactive experience.", modelsCount:"Independent models", teamCount:"Project teams", platformCount:"Unified platform", teamEyebrow:"THE PEOPLE BEHIND THE PROJECT", teamTitle:"The 3esabet el data Team", teamLead:"Meet the model owners and contributors behind the project.", coreTeamRole:"Founders, platform development and project integration", platformTeam:"Core team", gamingOwner:"Owner of the Gaming Addiction model", fitnessOwner:"Owner of the Fitness Coach model", bankOwner:"Owners of the Bank Marketing model", tryModelBtn:"Try model", directApi:"Direct API link", exploreTitle:"Ready to explore the models?", exploreLead:"Open the Model Lab and run any model yourself.", exploreBtn:"Explore models", journeyNav:"7-week journey", labNav:"Model Lab", heroTitle:"Seven Weeks: From Python to Predictive Models", heroLead:"An interactive summary of the learning journey. Select a week on the curve to explore the work and code. In the Model Lab, test live APIs and add another model using its URL.", curveCaption:"Cumulative hours. Select a point to explore a week.", weekHeading:"Week", labTitle:"Model Lab", labLead:"Each model is an independent API. Its openapi.json specification builds the test form automatically, so new APIs can be added without changing the frontend code.", addModel:"Add model", deleteModel:"Delete model", confirmDelete:"Are you sure you want to remove “{name}” from this website? The original API will not be deleted.", deleteSuccess:"Model removed from the list.", footer:"Frontend: HTML, CSS and JavaScript. Backend: Flask. Models: independent APIs.", addHint:"Paste the API URL or its /docs URL. The API must expose /openapi.json (for example, FastAPI).", apiUrl:"API URL", optionalName:"Name (optional)", checkAdd:"Check & add", cancel:"Cancel", back:"All models", previous:"Previous", next:"Next", run:"Run model", calling:"Running…", operation:"Operation", docs:"Open API docs", loading:"Loading the API specification… The first request may take a few seconds.", noModels:"No models yet. Select “Add model” and paste an API URL.", noOps:"This API has no available operations.", connectionError:"Could not load the models. Make sure the backend is running. ", addUrlError:"Enter the API URL", checking:"Checking the API…", copy:"Copy", copied:"Copied", copyFailed:"Copy failed", resultRaw:"Raw response (JSON)", prediction:"Prediction result", numericChart:"Numeric metrics", modelPage:"Model page", tryModel:"Enter input values and run the model to see its result and charts." }
};
const t = (key) => I18N[state.lang][key] || I18N.ar[key] || key;
function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((node) => { const value = t(node.dataset.i18n); if (value) node.textContent = value; });
  const toggle = $("#langToggle"); if (toggle) { toggle.textContent = state.lang === "ar" ? "EN" : "عربي"; toggle.setAttribute("aria-label", state.lang === "ar" ? "Switch to English" : "التبديل إلى العربية"); }
}

/* ======================================================================
   Journey: cumulative-hours curve + week detail
   ====================================================================== */
const SVG_NS = "http://www.w3.org/2000/svg";
function svg(tag, attrs = {}, text) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
}

function drawCurve(animate = true) {
  const W = Math.max(300, Math.round($("#curve").clientWidth || 760));
  const H = W < 520 ? 250 : 300;
  const pad = { l: 40, r: 24, t: 34, b: 46 };
  const total = WEEKS.reduce((s, w) => s + w.hours, 0);
  const top = Math.ceil(total / 10) * 10;
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (WEEKS.length - 1);
  const y = (v) => H - pad.b - (v / top) * (H - pad.t - pad.b);

  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "منحنى الساعات التراكمية للأسابيع السبعة" });
  for (let v = 0; v <= top; v += 10) {
    root.append(svg("line", { class: "gridline", x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) }));
    root.append(svg("text", { class: "axis-label", x: pad.l - 8, y: y(v) + 4, "text-anchor": "end" }, v));
  }

  let sum = 0;
  const pts = WEEKS.map((w, i) => { sum += w.hours; return { i, w, cum: sum, px: x(i), py: y(sum) }; });
  const poly = svg("polyline", { class: "line", points: pts.map((p) => `${p.px},${p.py}`).join(" ") });
  root.append(poly);

  for (const p of pts) {
    const g = svg("g", {
      class: "pt", tabindex: 0, role: "button", "aria-pressed": "false",
      "aria-label": `الأسبوع ${p.w.n}: ${p.w.title}، ${p.w.hours} ساعات، المجموع ${p.cum}`
    });
    g.append(svg("circle", { cx: p.px, cy: p.py, r: 20, fill: "transparent" }));   // bigger hit area
    g.append(svg("circle", { class: "ring", cx: p.px, cy: p.py, r: 15 }));
    g.append(svg("circle", { class: "dot", cx: p.px, cy: p.py, r: 7 }));
    g.append(svg("text", { class: "cum", x: p.px, y: p.py - 16 }, p.cum));
    g.append(svg("text", { class: "wk", x: p.px, y: H - pad.b + 28 }, p.w.n));
    g.addEventListener("click", () => selectWeek(p.i));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectWeek(p.i); }
    });
    root.append(g);
  }
  $("#curve").replaceChildren(root);
  poly.style.setProperty("--len", Math.ceil(poly.getTotalLength()));
  if (!animate) { poly.style.animation = "none"; poly.style.strokeDashoffset = "0"; }
  root.querySelectorAll(".pt").forEach((g, i) => g.setAttribute("aria-pressed", String(i === state.week)));
}

function selectWeek(i) {
  state.week = i;
  document.querySelectorAll("#curve .pt").forEach((g, idx) => g.setAttribute("aria-pressed", String(idx === i)));
  const w = WEEKS[i];
  const total = WEEKS.reduce((s, x) => s + x.hours, 0);
  $("#weekNum").textContent = w.n;
  $("#weekTitle").textContent = w.title;
  $("#weekMeta").textContent = state.lang === "en" ? `${w.hours} hours this week, ${total} hours in total.` : `${w.hours} ساعات في هذا الأسبوع، من إجمالي ${total} ساعة.`;

  const list = (items) => el("ul", {}, items.map((t) => el("li", { text: t })));
  const left = el("div", {},
    el("h3", { text: state.lang === "en" ? "My role this week" : "دوري في هذا الأسبوع" }), el("p", { text: w.role }),
    el("h3", { text: state.lang === "en" ? "What I completed" : "ما أنجزته" }), list(w.tasks),
    el("h3", { text: state.lang === "en" ? "Skills acquired" : "المهارات المكتسبة" }),
    el("ul", { class: "skills" }, w.skills.map((s) => el("li", { text: s, dir: "ltr" }))),
    el("h3", { text: state.lang === "en" ? "Challenge & solution" : "الصعوبة وكيف حُلّت" }),
    el("div", { class: "challenge" }, el("p", { text: w.problem }), el("p", { text: w.solution })),
    el("h3", { text: state.lang === "en" ? "Resources" : "المصادر" }), list(w.resources)
  );

  const copyBtn = el("button", { type: "button", text: t("copy") });
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(w.code); copyBtn.textContent = t("copied"); }
    catch { copyBtn.textContent = t("copyFailed"); }
    setTimeout(() => (copyBtn.textContent = t("copy")), 1500);
  });
  const right = el("div", {},
    el("div", { class: "codebox" },
      el("div", { class: "codebar" }, el("span", { text: w.lang }), copyBtn),
      el("pre", {}, el("code", { text: w.code }))),
    w.note ? el("p", { class: "note", text: w.note }) : null
  );
  $("#weekDetail").replaceChildren(left, right);
}

/* ======================================================================
   Lab: models list
   ====================================================================== */
async function loadModels(selectId) {
  try {
    state.models = await api("/models");
  } catch (e) {
    $("#workbench").replaceChildren(el("p", { class: "form-msg", role: "alert", text: t("connectionError") + e.message }));
    return;
  }
  const keep = selectId || (state.models.some((m) => m.id === state.current) ? state.current : null);
  renderModelNav();
  if (keep) selectModel(keep);
  else {
    state.current = null;
    if (state.models.length) showModelDirectory();
    else $("#workbench").replaceChildren(el("p", { class: "empty", text: t("noModels") }));
  }
  state.models.forEach(checkStatus);
}

function statusProps(s) {
  if (!s) return { class: "dot-status", title: "جاري فحص الاتصال" };
  return { class: "dot-status " + (s.online ? "on" : "off"), title: s.online ? `متصل (${s.ms}ms)` : s.error || "غير متصل" };
}

function renderModelNav() {
  const nav = $("#modelNav");
  if (!nav) return;
  nav.replaceChildren(...state.models.map((m) => el("div", { class: "model-nav-item" },
    el("button", {
      type: "button",
      class: "model-nav-link" + (m.id === state.current ? " active" : ""),
      "aria-current": m.id === state.current ? "page" : null,
      title: m.name,
      onclick: () => {
        selectModel(m.id);
        document.querySelector("#lab")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, m.name),
    el("button", {
      type: "button", class: "model-delete-btn", title: t("deleteModel"),
      "aria-label": `${t("deleteModel")}: ${m.name}`,
      onclick: () => removeModel(m)
    }, "×")
  )));
}

async function checkStatus(m) {
  let s;
  try { s = await api(`/models/${m.id}/status`); } catch (e) { s = { online: false, error: e.message }; }
  state.status[m.id] = s;
  renderModelNav();
}

function showModelDirectory() {
  state.current = null;
  if (state.chart) { state.chart.destroy(); state.chart = null; }
  renderModelNav();
  const wb = $("#workbench");
  wb.classList.remove("enter"); void wb.offsetWidth; wb.classList.add("enter");
  wb.replaceChildren(
    el("div", { class: "directory-head" }, el("p", { class: "eyebrow", text: state.lang === "en" ? "AVAILABLE APIS" : "واجهات الـ API المتاحة" }), el("h3", { text: state.lang === "en" ? "Choose a model to get started" : "اختار الموديل اللي عايز تجربه" }), el("p", { class: "muted", text: t("tryModel") })),
    el("div", { class: "model-directory" }, state.models.map((m, i) => el("button", { type: "button", class: "model-card", onclick: () => selectModel(m.id) }, el("span", { class: "model-card-number", text: String(i + 1).padStart(2, "0") }), el("strong", { text: m.name }), el("span", { class: "card-status" }, el("i", { class: statusProps(state.status[m.id]).class }), state.status[m.id]?.online ? (state.lang === "en" ? "Online" : "متصل") : (state.lang === "en" ? "Check status" : "فحص الاتصال")), el("span", { class: "card-arrow", text: "↗" }))))
  );
}

async function removeModel(m) {
  const message = t("confirmDelete").replace("{name}", m.name);
  if (!window.confirm(message)) return;
  try {
    await api(`/models/${m.id}`, { method: "DELETE" });
  } catch (e) {
    alert(e.message);
    return;
  }
  delete state.status[m.id];
  if (state.current === m.id) state.current = null;
  await loadModels();
  if (state.lang === "en") alert(t("deleteSuccess"));
  else alert(t("deleteSuccess"));
}

/* ======================================================================
   Lab: workbench (schema -> form -> call -> result)
   ====================================================================== */
async function selectModel(id) {
  state.current = id;
  renderModelNav();
  const wb = $("#workbench");
  wb.classList.remove("enter"); void wb.offsetWidth; wb.classList.add("enter");
  wb.replaceChildren(el("p", { class: "empty", text: t("loading") }));
  try {
    const schema = await api(`/models/${id}/schema`);
    if (state.current !== id) return;                       // user already picked another model
    state.ops = schema.operations;
    renderWorkbench(schema);
  } catch (e) {
    if (state.current !== id) return;
    const model = state.models.find((m) => m.id === id);
    wb.replaceChildren(
      el("p", { class: "form-msg", role: "alert", text: e.message }),
      el("div", { class: "actions" }, el("button", { type: "button", class: "btn ghost", text: "إعادة المحاولة", onclick: () => selectModel(id) })),
      model ? el("p", { class: "wb-links" }, el("a", { href: model.base_url + "/docs", target: "_blank", rel: "noopener", text: "فتح صفحة الـ docs" })) : null
    );
  }
}

function renderWorkbench(schema) {
  const m = schema.model;
  const ops = state.ops;
  const wb = $("#workbench");
  if (!ops.length) { wb.replaceChildren(el("p", { class: "empty", text: t("noOps") })); return; }

  // Prefer a POST operation with a JSON body (usually the prediction endpoint).
  const rank = (o) => (o.method === "POST" && o.body ? 0 : o.method === "POST" ? 1 : 2);
  const order = ops.map((o, i) => i).sort((a, b) => rank(ops[a]) - rank(ops[b]));

  const select = el("select", { id: "opSelect" }, order.map((i) =>
    el("option", { value: i, text: `${ops[i].method} ${ops[i].path}${ops[i].summary ? " — " + ops[i].summary : ""}` })));
  const formHost = el("div", { id: "formHost" });
  select.addEventListener("change", () => renderOperation(ops[Number(select.value)], formHost));

  const desc = schema.info.description || m.description;
  const currentIndex = state.models.findIndex((item) => item.id === state.current);
  const pageNav = el("div", { class: "model-page-nav" },
    el("div", { class: "page-nav-left" },
      el("button", { type: "button", class: "btn ghost", text: "← " + t("back"), onclick: showModelDirectory }),
      el("button", { type: "button", class: "btn primary", text: "+ " + t("addModel"), onclick: () => $("#addBtn").click() }),
      el("button", { type: "button", class: "btn danger-outline", text: "× " + t("deleteModel"), onclick: () => removeModel(m) })
    ),
    el("div", { class: "page-stepper" },
      el("button", { type: "button", class: "btn ghost", text: "‹ " + t("previous"), disabled: currentIndex <= 0, onclick: () => selectModel(state.models[currentIndex - 1].id) }),
      el("span", { text: `${currentIndex + 1} / ${state.models.length}` }),
      el("button", { type: "button", class: "btn ghost", text: t("next") + " ›", disabled: currentIndex < 0 || currentIndex >= state.models.length - 1, onclick: () => selectModel(state.models[currentIndex + 1].id) })
    ));
  wb.replaceChildren(
    pageNav,
    el("div", { class: "wb-head" },
      el("p", { class: "eyebrow", text: t("modelPage") }),
      el("h3", { text: m.name }),
      schema.info.version ? el("p", { class: "mono muted", text: `v${schema.info.version}` }) : null,
      desc ? el("p", { text: desc, dir: "auto" }) : null,
      el("p", { class: "wb-links" }, el("a", { href: m.base_url + "/docs", target: "_blank", rel: "noopener", text: t("docs") }))),
    el("div", { class: "wb-op" }, el("label", { for: "opSelect" }, el("span", { class: "lbl", text: t("operation") })), select),
    formHost
  );
  renderOperation(ops[order[0]], formHost);
}

let uid = 0;

/** Builds one form control from a (simplified) JSON schema. */
function makeField(key, schema, required, where) {
  const id = "f" + ++uid;
  const type = schema.type;
  const def = schema.default != null ? schema.default : Array.isArray(schema.examples) ? schema.examples[0] : schema.example;
  let input, read, isCheck = false;

  if (schema.enum) {
    input = el("select", { id, required });
    if (!required) input.append(el("option", { value: "", text: "—" }));
    schema.enum.forEach((v, i) => input.append(el("option", { value: String(i), text: String(v), selected: def !== undefined && v === def })));
    read = () => (input.value === "" ? { skip: true } : { value: schema.enum[Number(input.value)] });
  } else if (type === "boolean") {
    isCheck = true;
    input = el("input", { id, type: "checkbox" });
    input.checked = def === true;
    read = () => ({ value: input.checked });
  } else if (type === "integer" || type === "number") {
    input = el("input", { id, type: "number", inputmode: "decimal", step: type === "integer" ? "1" : "any", min: schema.minimum, max: schema.maximum, required });
    if (typeof def === "number") input.value = def;
    read = () => (input.value === "" ? { skip: true } : { value: Number(input.value) });
  } else if (type === "array" || type === "object" || type === "json" || !type) {
    input = el("textarea", { id, rows: 3, spellcheck: "false", required, placeholder: type === "array" ? '["a", "b"]' : "{ }" });
    if (def !== undefined) input.value = JSON.stringify(def);
    read = () => {
      const t = input.value.trim();
      if (!t) return { skip: true };
      try { return { value: JSON.parse(t) }; } catch { return { error: "هذا ليس JSON صالحًا" }; }
    };
  } else {
    input = el("input", { id, type: schema.format === "date" ? "date" : "text", required, minlength: schema.minLength, maxlength: schema.maxLength, pattern: schema.pattern });
    if (def != null) input.value = String(def);
    read = () => (input.value === "" ? { skip: true } : { value: input.value });
  }

  const hints = [];
  if (schema.description) hints.push(schema.description);
  if (schema.minimum != null && schema.maximum != null) hints.push(`من ${schema.minimum} إلى ${schema.maximum}`);
  else if (schema.minimum != null) hints.push(`الحد الأدنى ${schema.minimum}`);
  else if (schema.maximum != null) hints.push(`الحد الأقصى ${schema.maximum}`);

  const label = el("label", { for: id }, el("span", { class: "key", text: key, dir: "ltr" }), required ? el("abbr", { title: "مطلوب", text: "*" }) : null);
  const err = el("p", { class: "field-error", role: "alert", hidden: true });
  const node = isCheck
    ? el("div", { class: "field" }, el("div", { class: "check-row" }, input, label), hints.length ? el("p", { class: "hint", text: hints.join(". "), dir: "auto" }) : null, err)
    : el("div", { class: "field" + (type === "array" || type === "object" || type === "json" ? " wide" : "") }, label, input, hints.length ? el("p", { class: "hint", text: hints.join(". "), dir: "auto" }) : null, err);

  return {
    key, where, node, read,
    setError(msg) { err.textContent = msg; err.hidden = !msg; }
  };
}

function buildFields(op) {
  const fields = op.params.map((p) => makeField(p.name, p.schema, p.required, p.in));
  if (op.body) {
    const props = op.body.type === "object" && op.body.properties ? Object.entries(op.body.properties) : [];
    if (props.length) {
      const req = op.body.required || [];
      props.forEach(([k, s]) => fields.push(makeField(k, s, req.includes(k), "body")));
    } else {
      fields.push(makeField("body (JSON)", op.body, true, "rawbody"));
    }
  }
  return fields;
}

function collect(fields) {
  const out = { query: {}, path_params: {}, body: undefined };
  const body = {};
  let hasBody = false, invalid = false;
  for (const f of fields) {
    const r = f.read();
    if (r.error) { f.setError(r.error); invalid = true; continue; }
    f.setError("");
    if (r.skip) continue;
    if (f.where === "query") out.query[f.key] = r.value;
    else if (f.where === "path") out.path_params[f.key] = r.value;
    else if (f.where === "rawbody") out.body = r.value;
    else { body[f.key] = r.value; hasBody = true; }
  }
  if (hasBody) out.body = body;
  return { out, invalid };
}

function renderOperation(op, host) {
  const box = el("div", { class: "result", hidden: true });
  if (op.unsupported) {
    host.replaceChildren(el("p", { class: "form-msg info", text: `هذه العملية تستقبل ${op.unsupported} (رفع ملفات)، وهذا النوع غير مدعوم في الصفحة.` }));
    return;
  }
  const fields = buildFields(op);
  const submit = el("button", { type: "submit", class: "btn primary", text: fields.length ? t("run") : (state.lang === "en" ? "Call API" : "استدعاء") });
  const form = el("form", { novalidate: true },
    op.description ? el("p", { class: "hint", text: op.description, dir: "auto" }) : null,
    fields.length ? el("div", { class: "fields" }, fields.map((f) => f.node)) : el("p", { class: "hint", text: "هذه العملية لا تحتاج مدخلات." }),
    el("div", { class: "actions" }, submit));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const { out, invalid } = collect(fields);
    if (invalid) return;
    if (op.body && out.body === undefined) out.body = op.body.type === "array" ? [] : {};
    const { query, path_params, body } = out;

    submit.disabled = true;
    submit.textContent = t("calling");
    box.hidden = false;
    box.replaceChildren(el("p", { class: "empty", text: "في انتظار رد الـ API. أول طلب بعد فترة توقف قد يكون أبطأ." }));
    try {
      const res = await api(`/models/${state.current}/call`, {
        method: "POST",
        body: JSON.stringify({ method: op.method, path: op.path, query, path_params, body })
      });
      renderResult(box, res);
    } catch (err) {
      box.replaceChildren(el("p", { class: "form-msg", role: "alert", text: err.message }));
    } finally {
      submit.disabled = false;
      submit.textContent = fields.length ? t("run") : (state.lang === "en" ? "Call API" : "استدعاء");
    }
  });
  host.replaceChildren(form, box);
}

/* ---------------------------- result view ---------------------------- */
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isScalar = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);

function renderResult(box, res) {
  if (state.chart) { state.chart.destroy(); state.chart = null; }
  box.replaceChildren(
    el("div", { class: "res-head" },
      el("span", { class: "badge " + (res.ok ? "ok" : "bad"), text: res.status }),
      el("span", { class: "mono muted", text: `${res.ms} ms`, dir: "ltr" }))
  );
  if (!res.ok) {
    box.append(errorView(res.data), rawView(res.data));
    return;
  }
  const head = headline(res.data);
  if (head) box.append(head);
  const dist = findDistribution(res.data) || findNumericMetrics(res.data);
  if (dist) {
    box.append(el("h4", { class: "chart-title", text: dist.title || t("prediction") }));
    box.append(chartView(dist));
  }
  box.append(tree(res.data), rawView(res.data));
}

function errorView(data) {
  if (data && Array.isArray(data.detail)) {
    return el("ul", { class: "errors" }, data.detail.map((d) => {
      const loc = Array.isArray(d.loc) ? d.loc.filter((x) => x !== "body" && x !== "query").join(".") : "";
      return el("li", { text: `${loc ? loc + ": " : ""}${d.msg || JSON.stringify(d)}` });
    }));
  }
  const text = typeof data === "string" ? data : JSON.stringify(data && data.detail !== undefined ? data.detail : data);
  return el("p", { class: "form-msg", text });
}

function headline(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const key = Object.keys(data).find((k) => /pred|result|label|class|categor|risk|level|recommend|status/i.test(k) && isScalar(data[k]) && data[k] !== null);
  if (!key) return null;
  return el("div", { class: "headline" }, el("div", { class: "k", text: key }), el("div", { class: "v", text: String(data[key]) }));
}

/** Finds {label: number, ...} (e.g. class probabilities) to draw as a chart. */
function findDistribution(data, depth = 0) {
  if (!data || typeof data !== "object" || depth > 3) return null;
  if (!Array.isArray(data)) {
    const entries = Object.entries(data);
    if (entries.length >= 2 && entries.every(([, v]) => isNum(v))) return { labels: entries.map(([k]) => k), values: entries.map(([, v]) => v) };
    for (const [k, v] of entries) {
      if (Array.isArray(v) && v.length >= 2 && v.length <= 20 && v.every(isNum) && /prob|score|confidence/i.test(k)) {
        return { labels: v.map((_, i) => `class ${i}`), values: v };
      }
    }
    for (const v of Object.values(data)) {
      const found = findDistribution(v, depth + 1);
      if (found) return found;
    }
  }
  return null;
}


function findNumericMetrics(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const entries = Object.entries(data).filter(([key, value]) => isNum(value) && !/id|time|ms|timestamp/i.test(key));
  if (entries.length >= 2) return { labels: entries.map(([key]) => key), values: entries.map(([, value]) => value), title: t("numericChart") };
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.length >= 2 && value.length <= 30 && value.every(isNum)) return { labels: value.map((_, i) => `${key} ${i + 1}`), values: value, title: t("numericChart") };
  }
  return null;
}

function chartView(dist) {
  const box = el("div", { class: "chart-box", style: `height:${dist.values.length * 38 + 56}px` });
  if (typeof Chart === "undefined") return el("div");           // Chart.js CDN not reachable: skip the chart
  const canvas = el("canvas", { role: "img", "aria-label": "رسم بياني للقيم: " + dist.labels.map((l, i) => `${l} ${dist.values[i]}`).join("، ") });
  box.append(canvas);
  const max = Math.max(...dist.values);
  state.chart = new Chart(canvas, {
    type: "bar",
    data: { labels: dist.labels, datasets: [{ data: dist.values, backgroundColor: dist.values.map((v) => (v === max ? "#2A56F5" : "#9DB2F9")), borderRadius: 3 }] },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, suggestedMax: max <= 1 ? 1 : undefined, grid: { color: "#DCE7EE" } }, y: { grid: { display: false } } }
    }
  });
  return box;
}

function tree(value) {
  if (isScalar(value)) return el("span", { text: value === null ? "—" : String(value) });
  if (Array.isArray(value)) {
    if (value.every(isScalar)) return el("span", { text: value.join("، ") || "—" });
    return el("dl", { class: "kv" }, value.flatMap((v, i) => [el("dt", { text: `[${i}]` }), el("dd", {}, tree(v))]));
  }
  return el("dl", { class: "kv" }, Object.entries(value).flatMap(([k, v]) => [el("dt", { text: k }), el("dd", {}, tree(v))]));
}

function rawView(data) {
  return el("details", { class: "raw" }, el("summary", { text: t("resultRaw") }),
    el("pre", {}, el("code", { text: typeof data === "string" ? data : JSON.stringify(data, null, 2) })));
}

/* ======================================================================
   Add-model dialog
   ====================================================================== */
function setupDialog() {
  const dlg = $("#addDialog"), form = $("#addForm"), msg = $("#addMsg"), submit = $("#addSubmit");
  const show = (text, info) => { msg.textContent = text; msg.className = "form-msg" + (info ? " info" : ""); msg.hidden = !text; };

  $("#addBtn").addEventListener("click", () => { form.reset(); show(""); dlg.showModal(); $("#addUrl").focus(); });
  $("#addCancel").addEventListener("click", () => dlg.close());
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = $("#addUrl").value.trim();
    if (!url) { show(t("addUrlError")); $("#addUrl").focus(); return; }
    submit.disabled = true;
    show(t("checking"), true);
    try {
      const m = await api("/models", { method: "POST", body: JSON.stringify({ url, name: $("#addName").value.trim() }) });
      dlg.close();
      await loadModels(m.id);
    } catch (err) {
      show(err.message);
    } finally {
      submit.disabled = false;
    }
  });
}

/* ---------------------------- boot ---------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  applyLanguage();
  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");
  menuToggle.addEventListener("click", () => {
    const opened = mainNav.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(opened));
  });
  mainNav.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) { mainNav.classList.remove("menu-open"); menuToggle.setAttribute("aria-expanded", "false"); }
  });
  document.querySelectorAll("[data-open-model]").forEach((button) => button.addEventListener("click", () => {
    selectModel(button.dataset.openModel);
    document.querySelector("#lab").scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  $("#langToggle").addEventListener("click", () => {
    state.lang = state.lang === "ar" ? "en" : "ar";
    localStorage.setItem("mlhub-lang", state.lang);
    applyLanguage();
    if (state.current) selectModel(state.current); else showModelDirectory();
    selectWeek(state.week);
  });
  if (PROJECT.author) { $("#author").textContent = PROJECT.author; $("#author").hidden = false; }
  drawCurve();
  selectWeek(0);
  let lastW = $("#curve").clientWidth, timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = $("#curve").clientWidth;
      if (Math.abs(w - lastW) > 40) { lastW = w; drawCurve(false); }
    }, 150);
  });
  setupDialog();
  loadModels();
});
