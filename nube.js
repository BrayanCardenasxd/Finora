"use strict";
/* Cuenta y copia en la nube. El teléfono sigue guardando todo (funciona sin internet)
   y aquí solo se suben y bajan los cambios. */
(() => {
  const OWNER = "finora-dueno", BASE = "finora-base", BACKUP = "finora-respaldo";
  const config = window.FIREBASE_CONFIG;
  const owner = () => localStorage.getItem(OWNER);
  const hash = (s) => { if (s === undefined) return undefined; let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return s.length + ":" + (h >>> 0).toString(36); };
  const hashes = (flat) => Object.fromEntries(Object.entries(flat).map(([k, v]) => [k, hash(v)]));

  /* ---------- Datos <-> documentos ---------- */
  // Cada dato es una entrada "documento/campo". Los movimientos van en un documento por mes.
  function flatten(s) {
    const f = {}, put = (k, v) => (f[k] = JSON.stringify(v));
    s.tx.forEach((t) => put(`m-${t.date.slice(0, 7)}/t_${t.id}`, t));
    for (const [list, p] of [[s.accounts, "a"], [s.cats, "c"], [s.recurring, "r"]]) list.forEach((x, i) => put(`cfg/${p}_${x.id}`, { ...x, _o: i }));
    (s.debts || []).forEach(({ photo, ...x }, i) => { put(`cfg/d_${x.id}`, { ...x, _o: i }); if (photo) put(`foto-${x.id}/p`, photo); });
    s.goals.forEach(({ photo, ...g }, i) => { put(`cfg/g_${g.id}`, { ...g, _o: i }); if (photo) put(`foto-${g.id}/p`, photo); });
    Object.entries(s.budgets).forEach(([id, v]) => put(`cfg/b_${id}`, v));
    for (const k of ["name", "profile", "currency", "ready", "key", "limit"]) put(`cfg/${k}`, s[k]);
    return f;
  }
  function unflatten(f) {
    const d = { tx: [], accounts: [], cats: [], goals: [], debts: [], recurring: [], budgets: {} }, txs = new Map(), photos = {};
    for (const [key, json] of Object.entries(f)) {
      const [docId, field] = [key.slice(0, key.indexOf("/")), key.slice(key.indexOf("/") + 1)];
      const v = JSON.parse(json), p = field.slice(0, 2);
      if (docId.startsWith("m-")) txs.set(v.id, v);
      else if (docId.startsWith("foto-")) photos[docId.slice(5)] = v;
      else if (p === "a_") d.accounts.push(v);
      else if (p === "c_") d.cats.push(v);
      else if (p === "d_") d.debts.push(v);
      else if (p === "g_") d.goals.push(v);
      else if (p === "r_") d.recurring.push(v);
      else if (p === "b_") d.budgets[field.slice(2)] = v;
      else d[field] = v;
    }
    d.tx = [...txs.values()].sort((a, b) => a.at - b.at);
    for (const list of [d.accounts, d.cats, d.goals, d.recurring, d.debts]) { list.sort((a, b) => a._o - b._o); list.forEach((x) => delete x._o); }
    [...d.goals, ...d.debts].forEach((g) => (g.photo = photos[g.id] || ""));
    if (!d.accounts.length) d.accounts = [{ ...CASH }];
    return d;
  }
  const fromDocs = (docs) => Object.fromEntries(Object.entries(docs).flatMap(([id, data]) => Object.entries(data).map(([k, v]) => [`${id}/${k}`, v])));

  /* ---------- Sincronización ---------- */
  let fb, user = null, base = {}, sent = {}, linked = false, stop = null, waiting = null, timer, leaving = false;
  let state = "Conectando…";
  const readBase = () => { try { return JSON.parse(localStorage.getItem(BASE)) || {}; } catch { return {}; } };
  const writeBase = () => { try { localStorage.setItem(BASE, JSON.stringify(base)); } catch {} };
  function changes() {
    const local = flatten(S), known = { ...base, ...sent }, out = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(known)])) {
      const h = hash(local[k]);
      if (h !== known[k]) out[k] = { value: local[k] ?? null, h };
    }
    return out;
  }
  function failed(e) {
    sent = {};
    state = e?.code === "permission-denied" ? "Sin permiso: revisa las reglas de Firebase" : "Pendiente de subir";
    if (e?.code === "permission-denied") toast(state);
  }
  function push() {
    if (!linked || !user) return;
    const docs = {};
    for (const [k, { value, h }] of Object.entries(changes())) {
      const i = k.indexOf("/");
      (docs[k.slice(0, i)] ||= {})[k.slice(i + 1)] = value;
      sent[k] = h;
    }
    for (const [id, data] of Object.entries(docs)) { state = "Pendiente de subir"; fb.write(user.uid, id, data).catch(failed); }
  }
  // Junta lo de la nube con lo del teléfono: lo que cambiaste aquí y no se ha subido, gana.
  function merge(docs) {
    // Con un formulario abierto se espera, para no cambiar los datos bajo tus dedos.
    if (document.body.classList.contains("open")) { const first = !waiting; waiting = docs; if (first) retry(); return; }
    const remote = fromDocs(docs), local = flatten(S), out = {};
    for (const k of new Set([...Object.keys(remote), ...Object.keys(local), ...Object.keys(base)])) {
      const v = hash(local[k]) !== base[k] ? local[k] : remote[k];
      if (v !== undefined) out[k] = v;
    }
    const clash = Object.keys(remote).filter((k) => base[k] && hash(local[k]) !== base[k] && hash(remote[k]) !== base[k] && local[k] !== remote[k]).length;
    if (clash) localStorage.setItem("finora-conflictos", JSON.stringify({ at: Date.now(), n: clash }));
    localStorage.setItem("finora-sync", Date.now());
    base = hashes(remote); sent = {}; writeBase();
    const same = Object.keys(out).length === Object.keys(local).length && Object.entries(out).every(([k, v]) => local[k] === v);
    if (!same) {
      S = migrate(unflatten(out)); persist();
      if (S.ready) { $("#onb").hidden = true; }
      render();
    }
    state = "Todo guardado en la nube ✓";
    push();
    runRecurring(); render(); checkAlerts();
  }
  function retry() { setTimeout(() => { if (document.body.classList.contains("open")) return retry(); const d = waiting; waiting = null; if (d && user) merge(d); }, 600); }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("No se pudo guardar en este navegador"); } };
  function follow() {
    stop?.();
    linked = true; base = readBase(); sent = {};
    stop = fb.listen(user.uid, merge, failed);
    push();
  }

  // Primera vez que esta cuenta se usa en este teléfono.
  async function link() {
    gate(`<p class="mut">Buscando tus datos…</p>`);
    let docs;
    try { docs = await fb.fetch(user.uid); } catch (e) {
      gate(`<p class="mut">No pude conectar con tu base de datos.${e?.code === "permission-denied" ? " Revisa las reglas de Firebase." : " Revisa tu internet."}</p><button class="btn" id="again">Reintentar</button><button class="btn alt" id="out">Cerrar sesión</button>`);
      $("#again").onclick = link; $("#out").onclick = () => fb.logout();
      return;
    }
    const previous = owner();
    if (previous && previous !== user.uid) {
      if (!confirm("En este teléfono hay datos de otra cuenta. Se quitarán de aquí. ¿Continuar?")) return fb.logout();
      S = fresh();
    }
    const remote = fromDocs(docs);
    if (remote["cfg/ready"] === "true") {
      if (S.ready && S.tx.length) {
        if (!confirm("Tu cuenta ya tiene datos guardados. Reemplazarán los de este teléfono. ¿Continuar?")) return fb.logout();
        try { localStorage.setItem(BACKUP, JSON.stringify(S)); } catch {}
      }
      S = migrate(unflatten(remote)); base = hashes(remote);
    } else base = {}; // cuenta nueva: se sube lo que haya en el teléfono
    persist(); writeBase();
    localStorage.setItem(OWNER, user.uid);
    enter();
  }
  function enter() {
    $("#gate")?.remove();
    follow();
    render(true);
    if (!S.ready) welcome(); else $("#onb").hidden = true;
  }

  /* ---------- Pantallas de acceso ---------- */
  function gate(body) {
    let el = $("#gate");
    if (!el) { el = document.createElement("div"); el.id = "gate"; document.body.append(el); }
    el.innerHTML = `<div class="gbox"><img src="finora-180.png" alt=""><h1>Finora</h1>${body}</div>`;
  }
  const ERRORS = {
    "auth/invalid-credential": "Correo o contraseña incorrectos",
    "auth/email-already-in-use": "Ese correo ya tiene cuenta. Inicia sesión.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres",
    "auth/invalid-email": "Ese correo no es válido",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
    "auth/network-request-failed": "No hay conexión a internet",
    "auth/operation-not-allowed": "Activa ese método de acceso en Firebase",
    "auth/unauthorized-domain": "Agrega tu dominio en Firebase → Dominios autorizados",
    "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Toca otra vez.",
  };
  function form(mode, email = "") {
    const title = { login: "Inicia sesión", register: "Crea tu cuenta", reset: "Recupera tu contraseña" }[mode];
    gate(`<p class="mut">${title}</p><form id="gf" novalidate>
      <input id="ge" class="field" type="email" autocomplete="username" autocapitalize="off" placeholder="Correo" value="${esc(email)}">
      ${mode === "reset" ? "" : `<input id="gp" class="field" type="password" autocomplete="${mode === "login" ? "current-password" : "new-password"}" placeholder="${mode === "login" ? "Contraseña de Finora" : "Contraseña nueva para Finora"}">`}
      ${mode === "register" ? `<input id="gp2" class="field" type="password" autocomplete="new-password" placeholder="Repite la contraseña">` : ""}
      <button class="btn" id="gok">${{ login: "Entrar", register: "Registrarme", reset: "Enviarme el correo" }[mode]}</button></form>
      ${mode === "reset" ? "" : `<button type="button" class="btn google" id="gg">Continuar con Google</button>${navigator.standalone ? `<p class="mut small">Si Google no responde aquí, toca «Olvidé mi contraseña» con tu correo de Gmail y entra con esa contraseña.</p>` : ""}`}
      <button type="button" class="btn alt" id="guest">Iniciar como invitado</button>
      ${mode === "login" ? `<button type="button" class="btn alt" data-go="register">Crear una cuenta</button><button type="button" class="link" data-go="reset">Olvidé mi contraseña</button>` : `<button type="button" class="link" data-go="login">Ya tengo cuenta</button>`}
      ${S.ready ? `<button type="button" class="link" id="gcopy">Guardar copia de este teléfono</button>` : ""}
      <p class="mut small">Finora no es un banco. Nunca escribas aquí la clave de tu banco.</p>`);
    $$("#gate [data-go]").forEach((b) => (b.onclick = () => form(b.dataset.go, val("ge"))));
    if ($("#gcopy")) $("#gcopy").onclick = () => actions.export();
    // Sin desactivar el botón: en iPhone, si se cierra la ventana, puede que nunca haya respuesta.
    if ($("#gg")) $("#gg").onclick = () => fb.google().catch((err) => {
      if (/popup-closed-by-user|cancelled-popup-request/.test(err.code)) return;
      toast(ERRORS[err.code] || "No se pudo con Google (" + (err.code || "error") + ")");
    });
    $("#guest").onclick = () => { localStorage.setItem("finora-invitado", "1"); $("#gate").remove(); render(true); if (!S.ready) welcome(); };
    $("#gf").onsubmit = async (e) => {
      e.preventDefault();
      const mail = val("ge"), pass = $("#gp")?.value || "";
      if (!mail) return toast("Escribe tu correo");
      if (mode !== "reset" && !pass) return toast("Escribe la contraseña");
      if (mode === "register" && pass !== $("#gp2").value) return toast("Las contraseñas no coinciden");
      $("#gok").disabled = true;
      try {
        if (mode === "login") await fb.login(mail, pass);
        else if (mode === "register") await fb.register(mail, pass);
        else { await fb.reset(mail); form("login", mail); toast("Si el correo tiene cuenta, llegará un enlace. Mira en spam."); }
      } catch (err) {
        toast(ERRORS[err.code] || "No se pudo (" + (err.code || "error") + ")");
        if ($("#gok")) $("#gok").disabled = false;
      }
    };
  }

  async function logout() {
    closeDrawer();
    push();
    let ok = navigator.onLine;
    if (ok) ok = await Promise.race([fb.flush().then(() => true), new Promise((r) => setTimeout(() => r(false), 6000))]).catch(() => false);
    const pending = !ok || /Pendiente|permiso|Conectando/.test(state);
    if (!confirm(pending ? "Puede haber cambios sin subir que se perderían. ¿Cerrar sesión de todos modos?" : "¿Cerrar sesión? Tus datos quedan guardados en tu cuenta.")) return;
    leaving = true; stop?.(); linked = false;
    await fb.logout();
    [KEY, BASE, OWNER, BACKUP, "finora-copias", "finora-sync", "finora-conflictos"].forEach((k) => localStorage.removeItem(k));
    location.reload();
  }

  /* ---------- Arranque ---------- */
  window.Nube = { logout, pending: () => (linked ? Object.keys(changes()).length : 0), label: () => (user ? { email: user.email, state: navigator.onLine ? state : "Sin internet: se subirá después" } : null) };
  if (!config?.apiKey || !window.FB) {
    if (!S.ready) welcome();
    toast("Falta configurar config.js para usar cuentas");
    return;
  }
  window.onSaved = () => { clearTimeout(timer); timer = setTimeout(push, 400); };
  try { fb = window.FB(config); } catch { if (!S.ready) welcome(); return toast("Revisa los datos de config.js"); }
  if (!owner() && !localStorage.getItem("finora-invitado")) gate(`<p class="mut">Conectando…</p>`);
  fb.onUser((u) => {
    if (leaving) return;
    user = u;
    if (!u && localStorage.getItem("finora-invitado")) { $("#gate")?.remove(); if (!S.ready) welcome(); return; }
    if (!u) { stop?.(); linked = false; $("#onb").hidden = true; return form(S.ready ? "register" : "login"); }
    if (owner() === u.uid) enter(); else link();
  });
  addEventListener("online", () => push());
  document.addEventListener("visibilitychange", () => push());
})();
