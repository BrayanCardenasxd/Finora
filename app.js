"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CURRENCIES = { COP: ["$", 0, "Peso colombiano"], USD: ["US$", 2, "Dólar estadounidense"], EUR: ["€", 2, "Euro"], MXN: ["MX$", 2, "Peso mexicano"],
  PEN: ["S/", 2, "Sol peruano"], ARS: ["AR$", 0, "Peso argentino"], CLP: ["CLP$", 0, "Peso chileno"], BRL: ["R$", 2, "Real brasileño"], GBP: ["£", 2, "Libra esterlina"] };
const cur = () => CURRENCIES[S?.currency] || CURRENCIES.COP;
const fmt = (n) => {
  const [sym, dec] = cur(), a = Math.round(Math.abs(n) * 100) / 100;
  return (n < 0 && a ? "-" : "") + sym + a.toLocaleString("es-CO", { minimumFractionDigits: dec && a % 1 ? 2 : 0, maximumFractionDigits: dec });
};
const short = (n) => (Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + "M" : Math.abs(n) >= 1e3 ? Math.round(n / 1e3) + "K" : String(Math.round(n)));
const axis = (n) => {
  const [v, u] = n >= 1e6 ? [n / 1e6, "M"] : n >= 1e3 ? [n / 1e3, "K"] : [n, ""];
  return cur()[0] + v.toLocaleString("es-CO", { maximumFractionDigits: 2 }) + u;
};
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const hhmm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const nowTime = () => hhmm(new Date());
const hour = (t) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`; };
const newest = (a, b) => b.date.localeCompare(a.date) || (b.time || "").localeCompare(a.time || "") || b.at - a.at;
const nice = (d, o = { day: "numeric", month: "short" }) => d.toLocaleDateString("es-CO", o).replace(/\./g, "");

const C = (id, type, name, icon, color) => ({ id, type, name, icon, color });
const CATS = [
  C("comidas","expense","Comida","hamburger","#f2a81e"), C("mercado","expense","Mercado","basket","#4fa83a"), C("transporte","expense","Transporte","bus","#2f78d0"),
  C("gasolina","expense","Gasolina","fuel","#f97316"), C("hogar","expense","Hogar","house","#b35410"), C("servicios","expense","Servicios","bulb","#d9a906"),
  C("celular","expense","Celular e internet","phone","#0a66b3"), C("salud","expense","Salud","health","#ef4444"), C("educacion","expense","Educación","study","#6366f1"),
  C("ropa","expense","Ropa","shirt","#8b6fe8"), C("ocio","expense","Ocio","game","#2faa97"), C("suscripciones","expense","Suscripciones","repeat","#c044f5"), C("otros","expense","Otros","help","#7d8294"),
  C("in_salario","income","Salario","work","#2f78d0"), C("in_negocio","income","Negocio","store","#14903c"), C("in_ventas","income","Ventas","package","#2faa97"),
  C("in_extra","income","Trabajo extra","handshake","#f97316"), C("in_inversiones","income","Inversiones","trend","#c044f5"), C("in_regalos","income","Regalos","gift","#ec4899"), C("in_otros","income","Otros","help","#7d8294"),
];
// Las marcas se muestran con el ícono oficial que publica cada sitio; si no carga, quedan las iniciales.
const BANKS = [["nequi","Nequi","nequi.com.co","#da0081"],["daviplata","Daviplata","daviplata.com","#e1251b"],["bancolombia","Bancolombia","bancolombia.com","#2c2a29"],
  ["davivienda","Davivienda","davivienda.com","#c8102e"],["nu","Nu","nu.com.co","#820ad1"],["lulo","Lulo Bank","lulobank.com","#5b6b00"],["dale","dale!","dale.com.co","#d84a1b"],
  ["movii","MOVii","movii.com.co","#c0155a"],["rappipay","RappiPay","rappipay.co","#e8462b"],["uala","Ualá","uala.com.co","#2b45d4"],["global66","Global66","global66.com","#27348b"],
  ["pibank","Pibank","pibank.com.co","#0a7d8c"],["mercadopago","Mercado Pago","mercadopago.com.co","#0077c8"],["bbva","BBVA","bbva.com.co","#072146"],
  ["bogota","Banco de Bogotá","bancodebogota.com","#14315e"],["occidente","Banco de Occidente","bancodeoccidente.com.co","#0067b1"],["avvillas","AV Villas","avvillas.com.co","#c4121a"],
  ["popular","Banco Popular","bancopopular.com.co","#00703c"],["cajasocial","Banco Caja Social","bancocajasocial.com","#004a97"],["agrario","Banco Agrario","bancoagrario.gov.co","#00693e"],
  ["itau","Itaú","itau.co","#e86a10"],["falabella","Banco Falabella","bancofalabella.com.co","#2e7d32"],["bancoomeva","Bancoomeva","bancoomeva.com.co","#00558c"],
  ["sudameris","GNB Sudameris","gnbsudameris.com.co","#00543c"],["bancow","Banco W","bancow.com.co","#c8102e"],["bancamia","Bancamía","bancamia.com.co","#6d2077"],
  ["finandina","Banco Finandina","bancofinandina.com","#c8102e"],["coink","Coink","coink.com","#5a2ca0"]].map(([id, name, domain, color]) => ({ id, name, domain, color }));
const CASH = { id: "efectivo", name: "Efectivo", initial: 0 };
const fresh = () => ({
  v: 2, ready: false, name: "", profile: {}, currency: "COP",
  accounts: [{ ...CASH }],
  cats: CATS.map((c) => ({ ...c })), tx: [], budgets: {}, goals: [], debts: [], limit: 0, recurring: [], seen: [],
  key: [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join(""),
});
// Misma llave de antes para conservar los datos ya guardados.
const KEY = "plata-v1";
function migrate(data) {
  const d = Object.assign(fresh(), data);
  d.profile ||= {}; d.currency ||= "COP";
  // Movimientos anteriores: la hora sale del momento en que se registraron, solo si fue ese mismo día.
  d.debts ||= []; d.limit ||= 0;
  d.tx.forEach((t) => {
    if (t.time !== undefined) return;
    const x = new Date(t.at), exact = !x.getMinutes() && !x.getSeconds() && !x.getMilliseconds() && (x.getHours() === 0 || x.getHours() === 12);
    t.time = t.at && t.source !== "Habitual" && iso(x) === t.date && !exact ? hhmm(x) : "";
  });
  d.cats.forEach((c) => { if (!ICONS[c.icon]) c.icon = CATS.find((x) => x.id === c.id)?.icon || "tag"; });
  d.accounts.forEach((a) => { a.bank ||= BANKS.find((b) => b.name.toLowerCase() === a.name.toLowerCase())?.id; delete a.icon; });
  // Las metas antiguas guardaban el total a mano; se conserva como saldo de partida.
  d.goals.forEach((g) => { g.base ??= g.saved || 0; delete g.saved; });
  return d;
}
let S;
try { S = migrate(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = fresh(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); window.onSaved?.(); checkAlerts(); return true; }
  catch { toast("No se pudo guardar en este navegador"); return false; }
}

// Ahorros, deudas y préstamos cuentan como ingreso o gasto cuando mueven dinero de una cuenta.
const flow = (t) => t.account === "none" ? "" : ({ din: "income", unsave: "income", dout: "expense", save: "expense" })[t.type] || t.type;
// Lo prestado cae en tu categoría de gasto "Préstamos" y lo que te pagan en la de ingreso.
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const loanCat = (t) => S.cats.find((c) => !c.hidden && c.type === (t.type === "din" ? "income" : "expense") && plain(c.name).includes("prestamo"))?.id;
const kcat = (t) => t.cat === "mv_prestamo" ? loanCat(t) || t.cat : t.cat || (t.goal ? "mv_ahorro" : t.cat);
const MV = { mv_ahorro: { name: "Ahorros", icon: "piggy", color: "#3b4a7a" }, mv_deuda: { name: "Deudas", icon: "cash", color: "#a0522d" }, mv_prestamo: { name: "Préstamos", icon: "cash", color: "#0a7d8c" } };
const cat = (id) => S.cats.find((c) => c.id === id) || MV[id] || { name: "Sin categoría", icon: "❔", color: "#888888" };
const acc = (id) => S.accounts.find((a) => a.id === id) || { name: "—" };
const balance = (id) => S.tx.reduce((n, t) => {
  if (t.type === "transfer") return n + (t.to === id ? t.amount : 0) - (t.account === id ? t.amount : 0);
  return t.account === id ? n + (["income", "unsave", "din"].includes(t.type) ? t.amount : -t.amount) : n;
}, acc(id).initial || 0);

const ui = { tab: "home", type: "expense", unit: "month", offset: 0, view: "bars", cat: null, from: today(), to: today(), ctype: "all", cunit: "month", ktype: "expense" };

function range(unit, offset, src = ui) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth(), d = n.getDate();
  let a, b, label;
  if (unit === "day") { a = new Date(y, m, d + offset); b = a; label = offset === 0 ? "Hoy" : offset === -1 ? "Ayer" : nice(a); }
  else if (unit === "week") { a = new Date(y, m, d - ((n.getDay() + 6) % 7) + offset * 7); b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6); label = `${nice(a)} – ${nice(b)}`; }
  else if (unit === "month") { a = new Date(y, m + offset, 1); b = new Date(y, m + offset + 1, 0); label = a.toLocaleDateString("es-CO", { month: "long", year: "numeric" }); }
  else if (unit === "year") { a = new Date(y + offset, 0, 1); b = new Date(y + offset, 11, 31); label = String(y + offset); }
  else { a = day(src.from); b = day(src.to); label = `${nice(a)} – ${nice(b)}`; }
  return { from: iso(a), to: iso(b), label };
}
const inRange = (r) => S.tx.filter((t) => t.date >= r.from && t.date <= r.to);
const sum = (list, type) => list.reduce((n, t) => n + (flow(t) === type ? t.amount : 0), 0);
const byCat = (list) => list.reduce((o, t) => ((o[kcat(t)] = (o[kcat(t)] || 0) + t.amount), o), {});
const svg = (n, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24">${ICONS[n] || ICONS.tag}</svg>`;
const seg = (name, opts, cur) => `<div class="seg" data-name="${name}" style="--n:${opts.length};--i:${Math.max(0, opts.findIndex((o) => o[0] === cur))}"><i class="pill"></i>${opts.map(([v, l]) => `<button type="button" data-seg="${name}" data-v="${v}" class="${v === cur ? "on" : ""}">${l}</button>`).join("")}</div>`;
// Sobre colores muy claros el ícono se pinta oscuro para que se vea.
const ink = (hex) => { const n = parseInt(String(hex).slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 175 ? "#14201c" : "#fff"; };
const ico = (c) => `<span class="ico" style="background:${esc(c.color)};color:${ink(c.color)}">${svg(c.icon)}</span>`;
// Varias fuentes para el ícono oficial: si una falla se prueba la siguiente; al final quedan las iniciales.
const logoSources = (d) => [`https://www.google.com/s2/favicons?domain=${d}&sz=128`, `https://icons.duckduckgo.com/ip3/${d}.ico`, `https://${d}/apple-touch-icon.png`];
const bankImg = (b) => `<img src="${logoSources(b.domain)[0]}" data-domain="${b.domain}" data-try="0" alt="" referrerpolicy="no-referrer">`;
const logo = (a) => {
  const b = BANKS.find((x) => x.id === a.bank);
  if (a.logo?.startsWith("data:image/")) return `<span class="logo"><img src="${esc(a.logo)}" alt=""></span>`;
  if (b) return `<span class="logo" style="background:${b.color}">${esc(b.name.slice(0, 2))}${bankImg(b)}</span>`;
  return `<span class="logo" style="background:#1f7a5a">${svg(a.id === "efectivo" ? "cash" : "bank")}</span>`;
};
function nextLogo(img) {
  const n = Number(img.dataset.try) + 1, list = img.dataset.domain ? logoSources(img.dataset.domain) : [];
  if (n < list.length) { img.dataset.try = n; img.src = list[n]; } else img.remove();
}
const isLogo = (el) => el.matches?.(".logo img, .art .mark img");
// Un ícono diminuto significa que el servicio no encontró el logo.
document.addEventListener("load", (e) => { if (isLogo(e.target) && e.target.dataset.domain && e.target.naturalWidth <= 16) nextLogo(e.target); }, true);
document.addEventListener("error", (e) => { if (isLogo(e.target)) nextLogo(e.target); }, true);

// Fondo de cada cuenta: billete para el efectivo, color y logo para las demás.
function acctCard(a) {
  const b = BANKS.find((x) => x.id === a.bank), own = a.logo?.startsWith("data:image/");
  let art;
  if (a.id === "efectivo") art = `<span class="art cash"></span>`;
  else {
    const mark = own ? `<img src="${esc(a.logo)}" alt="">` : b ? `${esc(b.name.slice(0, 2))}${bankImg(b)}` : svg("bank");
    art = `<span class="art" style="--brand:${b ? b.color : "#1f7a5a"}"><span class="mark">${mark}</span></span>`;
  }
  return `<button class="acct" data-act="account" data-id="${a.id}"><em class="cur">${S.currency}</em>${art}<span class="info"><span>${esc(a.name)}</span><b>${fmt(balance(a.id))}</b></span></button>`;
}

/* ---------- Metas de ahorro ---------- */
const saved = (g) => (g.base || 0) + S.tx.reduce((n, t) => n + (t.goal !== g.id ? 0 : t.type === "save" ? t.amount : t.type === "unsave" ? -t.amount : 0), 0);
const pct = (g) => Math.round((saved(g) / g.target) * 100);
const goalCard = (g) => `<div class="goal"><em class="cur">${S.currency}</em>${g.photo?.startsWith("data:image/") ? `<img class="bg" src="${esc(g.photo)}" alt="">` : ""}
  <button class="open" data-act="goal" data-id="${g.id}"><span>${esc(g.name)}</span><b>${fmt(saved(g))}</b><small>de ${fmt(g.target)} (${pct(g)}%)</small></button>
  <button class="move" data-act="goalMove" data-id="${g.id}" aria-label="Añadir o retirar dinero de ${esc(g.name)}">＋/−</button>
  <div class="track"><i style="width:${Math.min(100, Math.max(0, pct(g)))}%"></i></div></div>`;
const accountPicker = () => `<div class="chips" data-chips="from">${S.accounts.map((a) => `<button type="button" data-v="${a.id}">${esc(a.name)}<small>${fmt(balance(a.id))}</small></button>`).join("")}</div>`;
// Devuelve false (y avisa) si el movimiento no se puede hacer.
function moveSavings(g, type, amount, account) {
  if (amount <= 0) return toast("Escribe el valor"), false;
  if (!account) return toast(type === "save" ? "Elige de dónde sale la plata" : "Elige a dónde va la plata"), false;
  if (type === "save" && amount > balance(account)) return toast(`En ${acc(account).name} solo hay ${fmt(balance(account))}`), false;
  if (type === "unsave" && amount > saved(g)) return toast(`En esta meta solo hay ${fmt(saved(g))}`), false;
  S.tx.push({ id: uid(), at: Date.now(), date: today(), time: nowTime(), type, amount, account, goal: g.id, note: g.name });
  return true;
}
// Lee una foto y la reduce para que quepa en la memoria del teléfono.
function readPhoto(file) {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas"), W = (c.width = 720), H = (c.height = 360);
      const k = Math.max(W / img.width, H / img.height);
      c.getContext("2d").drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = fail; img.src = url;
  });
}

function txRow(t) {
  if (t.debt) { const plus = t.type === "din", loan = t.cat === "mv_prestamo";
    return `<button class="row" data-tx="${t.id}">${ico(loan ? cat(kcat(t)) : { icon: "cash", color: "#a0522d" })}<div><p>${loan ? "Préstamos" : "Deudas"} · ${esc(t.note)}</p><p class="mut">${t.time ? hour(t.time) + " · " : ""}${t.account === "none" ? "Sin cuenta" : `${t.pay ? "Abono · " : ""}${plus ? "Entra a" : "Sale de"} ${esc(acc(t.account).name)}`}</p></div><b class="${plus ? "in" : "out"}">${plus ? "+" : "-"}${fmt(t.amount)}</b></button>`; }
  if (t.type === "save" || t.type === "unsave") {
    const out = t.type === "save";
    return `<button class="row" data-tx="${t.id}">${ico({ icon: "piggy", color: "#3b4a7a" })}<div><p>Ahorro · ${esc(t.note)}</p><p class="mut">${t.time ? hour(t.time) + " · " : ""}${out ? "Ahorro desde " : "Retiro hacia "}${esc(acc(t.account).name)}</p></div><b class="${out ? "out" : "in"}">${out ? "-" : "+"}${fmt(t.amount)}</b></button>`;
  }
  if (t.type === "transfer") return `<button class="row" data-tx="${t.id}">${ico({ icon: "transfer", color: "#5a6a8a" })}<div><p>${esc(acc(t.account).name)} → ${esc(acc(t.to).name)}</p><p class="mut">${t.time ? hour(t.time) + " · " : ""}${esc(t.note || "Transferencia")}</p></div><b>${fmt(t.amount)}</b></button>`;
  const c = cat(t.cat), inc = t.type === "income";
  return `<button class="row" data-tx="${t.id}">${ico(c)}<div><p>${esc(t.note || c.name)}</p><p class="mut">${t.time ? hour(t.time) + " · " : ""}${esc(c.name)} · ${esc(acc(t.account).name)}${t.source ? " · " + esc(t.source) : ""}</p></div><b class="${inc ? "in" : "out"}">${inc ? "+" : "-"}${fmt(t.amount)}</b></button>`;
}
function txList(list) {
  if (!list.length) return `<div class="empty">Aquí aparecerán tus movimientos.<br>Toca ＋ o el micrófono.</div>`;
  const days = {};
  [...list].sort(newest).slice(0, 250).forEach((t) => (days[t.date] ||= []).push(t));
  return Object.entries(days).map(([d, l]) => `<div class="day"><span>${d === today() ? "Hoy" : nice(day(d), { weekday: "short", day: "numeric", month: "short" })}</span><span>${fmt(sum(l, "income") - sum(l, "expense"))}</span></div><div class="card">${l.map(txRow).join("")}</div>`).join("");
}

const addBig = (act, title) => `<button class="addbig" data-act="${act}" aria-label="Añadir en ${title}">${svg("plus")}</button>`;
const views = {
  home() {
    const r = range(ui.unit, ui.offset), all = inRange(r), list = all.filter((t) => flow(t) === ui.type);
    const totals = Object.entries(byCat(list)).sort((a, b) => b[1] - a[1]);
    const total = sum(list, ui.type);
    const factor = ui.unit === "month" && ui.type === "expense";
    const max = Math.max(1, ...totals.map(([id, v]) => Math.max(v, factor ? S.budgets[id] || 0 : 0)));
    let graph = `<div class="empty">Sin ${ui.type === "expense" ? "gastos" : "ingresos"} en este período</div>`;
    if (totals.length && ui.view === "bars") {
      // Escala "redonda": 4 o 5 líneas que se ajustan solas al valor más alto.
      const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw));
      const step = [1, 2, 2.5, 5, 10].find((k) => k * mag >= raw) * mag;
      const lines = Math.ceil(max / step), top = step * lines;
      const ticks = Array.from({ length: lines + 1 }, (_, i) => `<span style="bottom:${(i / lines) * 100}%"><small>${axis(step * i)}</small></span>`).join("");
      graph = `<div class="plot"><div class="axis">${ticks}</div><div class="bars">${totals.map(([id, v]) => {
        const c = cat(id), b = factor ? S.budgets[id] : 0;
        return `<button class="bar ${ui.cat === id ? "sel" : ""}" data-cat="${id}" aria-label="${esc(c.name)} ${fmt(v)}"><span class="col"><i style="height:${(v / top) * 100}%;background:${esc(c.color)}"></i>${b ? `<u style="height:${(b / top) * 100}%"></u>` : ""}</span><span class="tag"><em>${svg(c.icon)}</em>${short(v)}<br>${b ? Math.round((v / b) * 100) : Math.round((v / total) * 100)}%</span></button>`;
      }).join("")}</div></div>`;
    }
    else if (totals.length) {
      let acum = 0;
      graph = `<div class="donutw"><svg class="donut" viewBox="0 0 230 230">${totals.map(([id, v]) => {
        const len = (v / total) * 578, o = acum; acum += len;
        return `<circle cx="115" cy="115" r="92" style="stroke:${esc(cat(id).color)};stroke-dasharray:${Math.max(len - 3, 1)} 999;stroke-dashoffset:${-o}" data-cat="${id}" class="${ui.cat === id ? "sel" : ui.cat ? "dim" : ""}"/>`;
      }).join("")}</svg><div>${fmt(ui.cat ? sum(list.filter((t) => kcat(t) === ui.cat), ui.type) : total)}</div></div>`;
    }
    // Préstamos, deudas y ahorros muestran entradas y salidas juntas.
    const shown = ui.cat ? (MV[ui.cat] ? all : list).filter((t) => kcat(t) === ui.cat) : all;
    const total$ = fmt(S.accounts.reduce((n, a) => n + balance(a.id), 0));
    return `<div class="hero"><span class="mut">${S.name ? "Hola, " + esc(S.name) + " · " : ""}Saldo total</span><b style="font-size:${Math.min(44, 620 / total$.length)}px">${total$}</b>
      <div class="pills"><span class="out">↓ ${fmt(sum(all, "expense"))}</span><span class="in">↑ ${fmt(sum(all, "income"))}</span></div></div>
      ${syncLine()}<div class="accts">${S.accounts.map(acctCard).join("")}<button class="acct plus" data-act="newAccount" aria-label="Agregar cuenta">${svg("plus")}</button></div>
      ${openGoals().length ? `<h2>Mis ahorros<button data-act="goal">Nueva meta</button></h2>${openGoals().map(goalCard).join("")}` : ""}${debtList("loan", true)}${debtList("debt", true)}
      <div class="card">${seg("type", [["expense", "Gastos"], ["income", "Ingresos"]], ui.type)}
      ${seg("unit", [["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["year", "Año"], ["custom", "Período"]], ui.unit)}
      ${ui.unit === "custom" ? `<div style="display:flex;gap:8px"><input type="date" class="field" data-date="from" value="${ui.from}"><input type="date" class="field" data-date="to" value="${ui.to}"></div>`
        : `<div class="period"><button data-act="prev">‹</button><span>${r.label}</span><button data-act="next" ${ui.offset >= 0 ? 'style="opacity:.2"' : ""}>›</button></div>`}
      ${graph}${totals.length ? `<button class="viewbtn" data-act="view">Ver como ${ui.view === "bars" ? "dona" : "barras"}</button>` : ""}</div>
      <h2>${ui.cat ? `<span>${esc(cat(ui.cat).name)}: ${fmt(sum(shown, ui.type))}</span>` : "Movimientos"}${ui.cat ? '<button data-act="clear">Ver todo</button>' : '<button data-act="search">Buscar</button>'}</h2>
      ${txList(shown)}`;
  },
  charts() {
    const unit = ui.cunit, t = ui.ctype;
    // Desde el primer movimiento hasta hoy, para poder deslizar hacia atrás.
    const first = S.tx.reduce((m, x) => (x.date < m ? x.date : m), today());
    const [min, cap] = { day: [7, 365], week: [6, 104], month: [6, 60], year: [4, 20] }[unit];
    const data = [];
    for (let i = 0; i < cap; i++) {
      const r = range(unit, -i);
      if (i >= min && r.to < first) break;
      const x = inRange(r), a = day(r.from);
      data.unshift({ r, x, i: sum(x, "income"), e: sum(x, "expense"),
        l: unit === "year" ? r.label : unit === "month" ? `${nice(a, { month: "short" })} ${String(a.getFullYear()).slice(2)}` : nice(a) });
    }
    const sel = data.find((d) => d.r.from === ui.csel) || [...data].reverse().find((d) => (t === "income" ? d.i : t === "expense" ? d.e : d.i + d.e)) || data.at(-1);
    const max = Math.max(1, ...data.map((d) => (t === "income" ? d.i : t === "expense" ? d.e : Math.max(d.i, d.e))));
    const mag = 10 ** Math.floor(Math.log10(max / 4)), step = [1, 2, 2.5, 5, 10].find((k) => k * mag >= max / 4) * mag;
    const n = Math.ceil(max / step), top = n * step;
    const ticks = Array.from({ length: n + 1 }, (_, i) => `<span style="bottom:${(i / n) * 100}%"><small>${axis(step * i)}</small></span>`).join("");
    const bar = (v, c) => `<i style="height:${(v / top) * 100}%;background:${c}"></i>`;
    const cats = (d) => Object.entries(byCat(d.x.filter((x) => flow(x) === t))).sort((a, b) => b[1] - a[1]);
    // Gastos e ingresos: una barra por período, partida en los colores de cada categoría.
    const stack = (d) => `<div class="stack" style="height:${((t === "income" ? d.i : d.e) / top) * 100}%">${cats(d).map(([id, v]) => `<u style="flex:${v} 0 0;background:${esc(cat(id).color)}"></u>`).join("")}</div>`;
    const cols = data.map((d) => `<button class="group ${d === sel ? "sel" : ""}" data-act="csel" data-id="${d.r.from}" aria-label="${d.l}"><span class="col">${t === "all" ? bar(d.i, "var(--in)") + bar(d.e, "#ffc02e") + bar(Math.abs(d.i - d.e), d.i >= d.e ? "#6fb7ff" : "var(--out)") : stack(d)}</span><small>${d.l}</small></button>`).join("");
    const total = t === "income" ? sel.i : sel.e;
    const title = unit === "month" || unit === "year" ? sel.r.label : unit === "week" ? `Semana del ${sel.l}` : sel.l;
    const detail = t === "all"
      ? `<div class="row"><div>Ingresos</div><b class="in">${fmt(sel.i)}</b></div><div class="row"><div>Gastos</div><b class="out">${fmt(sel.e)}</b></div><div class="row"><div>${sel.i >= sel.e ? "Beneficio" : "Pérdida"}</div><b>${fmt(sel.i - sel.e)}</b></div>`
      : `<div class="row"><div>Total</div><b class="${t === "income" ? "in" : "out"}">${fmt(total)}</b></div>` + (cats(sel).map(([id, v]) => `<div class="row">${ico(cat(id))}<div><p>${esc(cat(id).name)} · ${Math.round((v / total) * 100)}%</p><div class="track"><i style="width:${(v / total) * 100}%;background:${esc(cat(id).color)}"></i></div></div><b>${fmt(v)}</b></div>`).join("") || `<div class="empty">Sin datos en este período</div>`);
    return `${seg("ctype", [["all", "General"], ["expense", "Gastos"], ["income", "Ingresos"]], t)}
      ${seg("cunit", [["year", "Por año"], ["month", "Por mes"], ["week", "Por semana"], ["day", "Por día"]], unit)}
      <div class="card"><div class="cwrap"><div class="axis">${ticks}</div><div class="cscroll" data-u="${unit}"><div class="chart">${cols}</div></div></div>
      ${t === "all" ? `<div class="legend">${[["var(--in)", "Ingresos"], ["#ffc02e", "Gastos"], ["#6fb7ff", "Beneficio"], ["var(--out)", "Pérdida"]].map(([c, l]) => `<span><b style="background:${c}"></b>${l}</span>`).join("")}</div>` : ""}</div>
      <h2>${title}</h2><div class="card">${detail}</div>`;
  },
  plan() {
    const spent = byCat(inRange(range("month", 0)).filter((t) => flow(t) === "expense"));
    const budgets = Object.entries(S.budgets).map(([id, b]) => {
      const c = cat(id), v = spent[id] || 0;
      return `<button class="row" data-act="budget" data-id="${id}">${ico(c)}<div><p>${esc(c.name)}</p><p class="mut">${v > b ? "Te pasaste " + fmt(v - b) : "Quedan " + fmt(b - v)}</p><div class="track"><i style="width:${Math.min(100, (v / b) * 100)}%;background:${v > b ? "var(--out)" : esc(c.color)}"></i></div></div><b>${short(b)}</b></button>`;
    }).join("");
    const goals = openGoals().map(goalCard).join("");
    const rec = [...S.recurring].sort((a, b) => a.next.localeCompare(b.next)).map((x) => `<button class="row" data-act="recurring" data-id="${x.id}">${ico(cat(x.cat))}<div><p>${esc(x.note || cat(x.cat).name)}</p><p class="mut">${x.every === "week" ? "Semanal" : "Mensual"} · próximo ${nice(day(x.next), { day: "numeric", month: "short", year: "numeric" })}</p></div><b class="${x.type === "income" ? "in" : ""}">${fmt(x.amount)}</b></button>`).join("");
    const box = (title, act, body, empty) => `<h2>${title}<button data-act="${act}">Añadir</button></h2>${body ? `<div class="card">${body}</div>` : `<div class="card center">${act === "budget" ? addBig(act, title) : ""}<div class="empty">${empty}</div></div>`}`;
    return `${box("Presupuestos del mes", "budget", budgets, "Ponle un tope a cada categoría")}<h2>Ahorros<button data-act="goal">Añadir</button></h2>${goals || `<div class="card center">${addBig("goal", "Ahorros")}</div>`}${debtList("loan")}${debtList("debt")}${box("Pagos habituales", "recurring", rec, "Spotify, plan celular, pensión…<br>se anotan solos en su fecha")}`;
  },
};

// Solo se toca la página cuyo contenido cambió: así no hay parpadeos.
const PAGES = ["home", "charts", "plan"], TITLES = { home: "Finora", charts: "Gráficos", plan: "Planear" };
const shown = {}, pills = {};
function slidePills(root) {
  $$(".seg", root).forEach((el) => {
    const name = el.dataset.name, i = el.style.getPropertyValue("--i"), before = pills[name];
    if (before !== undefined && before !== i) { el.style.setProperty("--i", before); void el.offsetWidth; el.style.setProperty("--i", i); }
    pills[name] = i;
  });
}
// Los cuadros crecen con números largos y el que quede solo en su fila se centra.
function balanceTiles(page) {
  let open = null;
  $$(".acct", page).forEach((el) => {
    const b = $("b", el);
    if (b && b.scrollWidth > b.clientWidth + 1) {
      el.classList.add("wide"); open?.classList.add("solo"); open = null;
    } else open = open ? null : el;
  });
  open?.classList.add("solo");
}
function render(animate) {
  for (const name of PAGES) {
    const page = $("#p-" + name), html = views[name]();
    if (shown[name] === html) continue;
    shown[name] = html;
    const scroll = $(".bars", page)?.scrollLeft || 0;
    const old = $(".cscroll", page), keep = old && [old.dataset.u, old.scrollLeft];
    page.classList.toggle("still", !animate);
    page.innerHTML = html;
    if ($(".bars", page)) $(".bars", page).scrollLeft = scroll;
    const sc = $(".cscroll", page);
    if (sc) sc.scrollLeft = keep && keep[0] === sc.dataset.u ? keep[1] : sc.scrollWidth;
    slidePills(page);
    balanceTiles(page);
  }
}

const pager = () => $("#pager");
function paint(p) { // p va de 0 a 2 según el desplazamiento
  const slot = p <= 1 ? p : 1 + (p - 1) * 2; // el tercer botón salta el "+"
  $("#lens").style.transform = `translate3d(${slot * 100}%,0,0)`;
  const tab = PAGES[Math.round(p)];
  if (tab !== ui.tab || !$("#title").textContent) {
    ui.tab = tab; $("#title").textContent = TITLES[tab];
    $$(".tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  }
}
function go(tab) { pager().scrollTo({ left: PAGES.indexOf(tab) * pager().clientWidth, behavior: "smooth" }); }

let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}
let rec = null;
const closeDrawer = () => document.body.classList.remove("menu");
const topbar = (title) => `<div class="topbar"><button type="button" id="back" aria-label="Volver">${svg("back")}</button><h3>${title}</h3><span></span></div>`;
let swipe = null; // gesto horizontal del formulario de movimientos
function sheet(html, full) {
  stopVoice(); closeDrawer(); swipe = null;
  $("#sheet").classList.toggle("full", !!full);
  $("#sheetBody").innerHTML = html; $("#sheetBody").scrollTop = 0;
  $("#sheet").style.transform = "";
  document.body.classList.add("open");
  slidePills($("#sheetBody"));
}
function close() { stopVoice(); document.activeElement?.blur(); document.body.classList.remove("open"); }

const options = (list, sel) => list.map((x) => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${esc(x.name)}</option>`).join("");
const tile = (c, attrs, on) => `<button type="button" ${attrs} class="tile ${on ? "on" : ""}"><span style="background:${esc(c.color)};color:${ink(c.color)}">${svg(c.icon)}</span><small>${esc(c.name)}</small></button>`;
const catsOf = (type) => S.cats.filter((c) => c.type === type && !c.hidden);
const chips = (name, sel) => `<div class="chips" data-chips="${name}">${S.accounts.map((a) => `<button type="button" data-v="${a.id}" class="${a.id === sel ? "on" : ""}">${esc(a.name)}</button>`).join("")}</div>`;
const decimals = () => cur()[1] > 0;
const moneyInput = (id, v, cls = "field") => `<input id="${id}" class="${cls} money" inputmode="${decimals() ? "decimal" : "numeric"}" placeholder="${fmt(0)}" value="${v ? fmt(v) : ""}" autocomplete="off">`;
const val = (id) => $("#" + id).value.trim();
const num = (id) => Parser.money(val(id)) * (val(id).startsWith("-") ? -1 : 1);
function bindChips(root, onPick) {
  $$("[data-chips]", root).forEach((g) => $$("button", g).forEach((b) => (b.onclick = () => { $$("button", g).forEach((x) => x.classList.toggle("on", x === b)); onPick(g.dataset.chips, b.dataset.v); })));
}

const TYPES = ["expense", "income", "transfer"];
function editTx(t) {
  const isNew = !t.id;
  const d = { type: "expense", amount: 0, account: S.accounts[0].id, date: today(), time: isNew ? nowTime() : "", note: "", ...t };
  const pick = { expense: d.type === "expense" && d.cat || catsOf("expense")[0].id, income: d.type === "income" && d.cat || catsOf("income")[0].id };
  d.to ||= S.accounts.find((a) => a.id !== d.account)?.id;
  const panel = (type) => `<div class="tp"><div class="grid">${catsOf(type).map((c) => tile(c, `data-pick="${type}" data-id="${c.id}"`, c.id === pick[type])).join("")}${tile({ icon: "plus", color: "#3a4a45", name: "Nueva" }, `data-newcat="${type}"`)}</div></div>`;
  sheet(`${seg("x", [["expense", "Gasto"], ["income", "Ingreso"], ["transfer", "Transferir"]], d.type)}
    ${moneyInput("amt", d.amount, "amount")}
    <p class="lbl center" id="fromLbl"></p>${chips("account", d.account)}
    <div id="tpager">${panel("expense")}${panel("income")}<div class="tp"><p class="lbl center">Hacia</p>${chips("to", d.to)}</div></div>
    <input id="note" class="field" placeholder="Nota" value="${esc(d.note)}">
    <div class="two"><div>${lbl("Fecha")}<input id="date" type="date" class="field" value="${d.date}"></div><div>${lbl("Hora")}<input id="time" type="time" class="field" value="${d.time || ""}"></div></div>
    <button class="btn stick" id="ok">Guardar</button>${isNew ? "" : '<button class="btn del" id="rm">Eliminar</button>'}`);
  const sg = $("#sheetBody .seg"), panels = $$(".tp");
  // Solo se ve un panel a la vez: nunca se mezclan categorías de gasto e ingreso.
  const setType = (k, dir) => {
    d.type = TYPES[k];
    sg.style.setProperty("--i", k); pills.x = String(k);
    $$("button", sg).forEach((b, i) => b.classList.toggle("on", i === k));
    panels.forEach((p, i) => { p.className = "tp" + (i === k ? " on" : ""); });
    if (dir) panels[k].classList.add(dir > 0 ? "from-right" : "from-left");
    $("#amt").dataset.type = d.type;
    $("#fromLbl").textContent = d.type === "transfer" ? "Desde" : "";
  };
  const change = (k) => { const now = TYPES.indexOf(d.type); if (k !== now && k >= 0 && k < 3) setType(k, k - now); };
  setType(TYPES.indexOf(d.type), 0);
  $$("button", sg).forEach((b, k) => (b.onclick = (e) => { e.stopPropagation(); change(k); }));
  swipe = { change: (dir) => change(TYPES.indexOf(d.type) + dir) };
  $$("[data-newcat]").forEach((b) => (b.onclick = () => {
    const type = b.dataset.newcat;
    const draft = { ...d, type, amount: num("amt"), note: val("note"), date: val("date"), time: val("time"), cat: pick[type] };
    let made;
    actions.cat("new-" + type, () => editTx({ ...draft, cat: made || draft.cat }), (id) => (made = id));
  }));
  $$("[data-pick]").forEach((b) => (b.onclick = () => { pick[b.dataset.pick] = b.dataset.id; $$(`[data-pick="${b.dataset.pick}"]`).forEach((x) => x.classList.toggle("on", x === b)); }));
  bindChips($("#sheetBody"), (name, v) => (d[name] = v));
  $("#ok").onclick = () => {
    Object.assign(d, { amount: num("amt"), note: val("note"), date: val("date") || today(), time: val("time") });
    if (d.amount <= 0) return toast("Escribe el valor");
    if (d.type === "transfer") { if (!d.to || d.to === d.account) return toast("Elige dos cuentas distintas"); delete d.cat; }
    else d.cat = pick[d.type];
    if (isNew) S.tx.push({ ...d, id: uid(), at: Date.now() });
    else Object.assign(S.tx.find((x) => x.id === d.id), d);
    save(); close(); render(true); toast("Guardado ✓");
  };
  if (!isNew) $("#rm").onclick = () => { if (confirm("¿Eliminar este movimiento?")) { S.tx = S.tx.filter((x) => x.id !== d.id); save(); close(); render(); } };
}

/* ---------- Voz ---------- */
function stopVoice() { if (rec) { const r = rec; rec = null; r.onresult = r.onend = r.onerror = null; try { r.abort(); } catch {} } }
function voice() {
  sheet(`<h3>Dime qué pasó</h3><button class="orb mic" id="orb">${svg("mic")}</button>
    <textarea id="said" class="field" rows="2" placeholder="Ej: gasté 20 mil en gasolina con Nequi"></textarea>
    <p class="mut" id="hint" style="text-align:center">Toca el círculo y habla</p><div id="found"></div>`);
  const said = $("#said"), orb = $("#orb"), hint = $("#hint");
  let items = [];
  const preview = () => {
    items = Parser.parse(said.value, S.cats.filter((c) => !c.hidden), S.accounts);
    $("#found").innerHTML = items.length ? `<div class="card" style="margin-top:12px">${items.map((t) => `<div class="row">${ico(cat(t.cat))}<div><p>${esc(cat(t.cat).name)}</p><p class="mut">${t.type === "income" ? "Ingreso" : "Gasto"} · ${esc(acc(t.account).name)}</p></div><b class="${t.type === "income" ? "in" : "out"}">${fmt(t.amount)}</b></div>`).join("")}</div><button class="btn" id="ok">Guardar</button>${items.length === 1 ? '<button class="btn alt" id="fix">Corregir</button>' : ""}` : "";
    if (!items.length) return;
    $("#ok").onclick = () => { items.forEach((t) => S.tx.push({ ...t, id: uid(), at: Date.now(), date: today(), time: nowTime(), source: "Voz" })); save(); close(); render(true); toast("Guardado ✓"); };
    if ($("#fix")) $("#fix").onclick = () => editTx({ ...items[0] });
  };
  said.oninput = preview;
  const keyboard = () => { orb.classList.remove("live"); hint.textContent = "Toca el 🎙️ del teclado del iPhone y dicta"; said.focus(); };
  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    // En apps de la pantalla de inicio el dictado web de iOS falla; el del teclado sí funciona.
    if (!SR || navigator.standalone) return keyboard();
    stopVoice();
    rec = new SR(); rec.lang = "es-CO"; rec.interimResults = true;
    rec.onresult = (e) => { said.value = [...e.results].map((r) => r[0].transcript).join(" "); preview(); };
    rec.onerror = keyboard;
    rec.onend = () => { orb.classList.remove("live"); hint.textContent = "Toca el círculo para repetir"; };
    try { rec.start(); orb.classList.add("live"); hint.textContent = "Escuchando…"; } catch { keyboard(); }
  };
  orb.onclick = listen;
  listen();
}

function following(date, every, dom) {
  const d = day(date);
  if (every === "week") d.setDate(d.getDate() + 7);
  else { d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(dom, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  return iso(d);
}
function runRecurring() {
  let n = 0;
  for (const r of S.recurring) {
    while (r.next <= today() && n < 200) {
      S.tx.push({ id: `h-${r.id}-${r.next}`, at: Date.now(), date: r.next, time: r.next === today() ? nowTime() : "", type: r.type, amount: r.amount, cat: r.cat, account: r.account, note: r.note, source: "Habitual" });
      r.next = following(r.next, r.every, r.dom); n++;
    }
  }
  if (n) save();
  return n;
}

/* ---------- Pantallas de ajustes ---------- */
const copy = (text) => navigator.clipboard.writeText(text).then(() => toast("Copiado ✓"), () => toast("Mantén presionado para copiar"));
function download(name, text, type) {
  const file = new File([text], name, { type });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
}
// Con "back" el formulario ocupa toda la pantalla y regresa a donde estabas.
function form(title, html, onSave, onDelete, back) {
  sheet(`${back ? topbar(title) : `<h3>${title}</h3>`}${html}<button class="btn" id="ok">Guardar</button>${onDelete ? '<button class="btn del" id="rm">Eliminar</button>' : ""}`, !!back);
  const done = () => { save(); render(true); if (back) back(true); else close(); };
  $("#ok").onclick = () => { if (onSave() !== false) done(); };
  if (onDelete) $("#rm").onclick = () => { if (confirm("¿Eliminar?")) { if (onDelete() !== false) done(); } };
  if (back) $("#back").onclick = () => back(false);
}
const bankGrid = (list) => list.map((b) => `<button type="button" class="bank" data-bank="${b.id}">${logo({ bank: b.id })}<small>${esc(b.name)}</small></button>`).join("");
// Reduce la imagen elegida para guardarla como logo
function readLogo(file) {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const m = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 128, 128);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/png"));
    };
    img.onerror = fail; img.src = url;
  });
}
function accountForm(id, preset) {
  const a = id ? acc(id) : { name: preset?.name || "", bank: preset?.id };
  let custom = a.logo;
  form(id ? "Cuenta" : "Nueva cuenta", `<div class="center" id="lg">${logo(a)}</div>${lbl("Nombre")}<input id="n" class="field" value="${esc(a.name)}">${lbl("Saldo actual")}${moneyInput("s", id ? balance(id) : 0)}
    <label class="btn alt">Cambiar logo<input type="file" id="lf" accept="image/*" hidden></label>`,
    () => {
      if (!val("n")) return toast("Escribe el nombre"), false;
      const o = { name: val("n"), bank: a.bank, logo: custom };
      if (id) Object.assign(a, o, { initial: a.initial + num("s") - balance(id) });
      else S.accounts.push({ id: preset && !S.accounts.some((x) => x.id === preset.id) ? preset.id : uid(), ...o, initial: num("s") });
    },
    id && (() => {
      if (S.accounts.length < 2 || S.tx.some((t) => t.account === id || t.to === id) || S.recurring.some((r) => r.account === id)) return toast("Tiene movimientos o es la única cuenta"), false;
      S.accounts = S.accounts.filter((x) => x.id !== id);
    }));
  $("#lf").onchange = async (e) => { try { custom = await readLogo(e.target.files[0]); $("#lg").innerHTML = logo({ logo: custom }); } catch { toast("No pude leer esa imagen"); } };
}
function catsSheet() {
  sheet(`${topbar("Categorías")}${seg("ktype", [["expense", "Gastos"], ["income", "Ingresos"]], ui.ktype)}
    <div class="grid">${catsOf(ui.ktype).map((c) => tile(c, `data-act="cat" data-id="${c.id}"`)).join("")}${tile({ icon: "plus", color: "#3a4a45", name: "Nueva" }, `data-act="cat" data-id="new-${ui.ktype}"`)}</div>`, true);
  $("#back").onclick = close;
}
const COLORS = ["#ef4444","#f97316","#f2a81e","#d9a906","#4fa83a","#14903c","#2faa97","#0a66b3","#2f78d0","#6366f1","#8b6fe8","#c044f5","#ec4899","#b35410","#7d8294","#3f4659"];
const lbl = (t) => `<label class="lbl">${t}</label>`;

/* ---------- Color libre (rueda) e íconos por categoría ---------- */
function hsv2hex(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0"); };
  return "#" + f(5) + f(3) + f(1);
}
function hex2hsv(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max];
}
const colorPicker = (color) => `<div class="swatches">${COLORS.map((k) => `<button type="button" data-color="${k}" aria-label="Color ${k}" class="${k === color ? "on" : ""}" style="background:${k}"></button>`).join("")}<button type="button" id="wbtn" class="rainbow ${COLORS.includes(color) ? "" : "on"}" aria-label="Rueda de color"></button></div>
  <div id="wbox" ${COLORS.includes(color) ? "hidden" : ""}><div id="wheel"><i></i><b></b></div><input id="wv" type="range" min="25" max="100" aria-label="Brillo"><div id="wout"></div></div>`;
function bindColor(start, onChange) {
  let [h, s, v] = hex2hsv(start);
  const wheel = $("#wheel"), bright = $("#wv");
  const paintWheel = (hex) => {
    const a = (h * Math.PI) / 180, dot = $("b", wheel);
    dot.style.left = 50 + Math.sin(a) * s * 50 + "%"; dot.style.top = 50 - Math.cos(a) * s * 50 + "%"; dot.style.background = hex;
    $("i", wheel).style.opacity = 1 - v; bright.style.setProperty("--full", hsv2hex(h, s, 1));
    $("#wout").textContent = hex.toUpperCase(); $("#wout").style.background = hex; $("#wout").style.color = ink(hex);
  };
  const pick = (hex) => { $$("[data-color]").forEach((x) => x.classList.toggle("on", x.dataset.color === hex)); $("#wbtn").classList.toggle("on", !COLORS.includes(hex)); paintWheel(hex); onChange(hex); };
  const touch = (e) => {
    const r = wheel.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    h = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360; s = Math.min(1, Math.hypot(x, y) / (r.width / 2));
    pick(hsv2hex(h, s, v));
  };
  wheel.onpointerdown = (e) => { wheel.setPointerCapture(e.pointerId); touch(e); };
  wheel.onpointermove = (e) => { if (wheel.hasPointerCapture(e.pointerId)) touch(e); };
  bright.value = Math.round(v * 100);
  bright.oninput = () => { v = bright.value / 100; pick(hsv2hex(h, s, v)); };
  $("#wbtn").onclick = () => { $("#wbox").hidden = !$("#wbox").hidden; if (!$("#wbox").hidden) $("#wbox").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  $$("[data-color]").forEach((x) => (x.onclick = () => { [h, s, v] = hex2hsv(x.dataset.color); bright.value = Math.round(v * 100); pick(x.dataset.color); }));
  paintWheel(start);
}
const iconPicker = (icon, color) => `<div class="icons" style="--c:${esc(color)};--k:${ink(color)}">${ICON_GROUPS.map(([title, keys]) => `<h4>${title}</h4>${keys.split(" ").filter((k) => ICONS[k]).map((k) => `<button type="button" data-icon="${k}" aria-label="${k}" class="${k === icon ? "on" : ""}">${svg(k)}</button>`).join("")}`).join("")}</div>`;
const actions = {
  prev() { ui.offset--; ui.cat = null; render(true); },
  next() { if (ui.offset < 0) { ui.offset++; ui.cat = null; render(true); } },
  csel(id) { ui.csel = id; render(); },
  view() { ui.view = ui.view === "bars" ? "donut" : "bars"; render(true); },
  clear() { ui.cat = null; render(); },
  search() {
    sheet(`<h3>Buscar</h3><input id="q" class="field" placeholder="Comercio, nota o categoría"><div id="res"></div>`);
    $("#q").oninput = () => {
      const q = val("q").toLowerCase();
      $("#res").innerHTML = q ? txList(S.tx.filter((t) => `${t.note} ${cat(t.cat).name} ${acc(t.account).name}`.toLowerCase().includes(q))) : "";
    };
  },
  account(id) { accountForm(id); },
  newAccount() {
    sheet(`<h3>Agregar cuenta</h3><input id="bq" class="field" placeholder="Buscar banco o billetera"><div class="banks" id="bl"></div><button class="btn alt" id="other">Otra cuenta</button>`);
    const draw = () => {
      const q = val("bq").toLowerCase();
      $("#bl").innerHTML = bankGrid(BANKS.filter((b) => b.name.toLowerCase().includes(q) && !S.accounts.some((a) => a.bank === b.id)));
      $$("#bl [data-bank]").forEach((el) => (el.onclick = () => accountForm(null, BANKS.find((b) => b.id === el.dataset.bank))));
    };
    $("#bq").oninput = draw; draw();
    $("#other").onclick = () => accountForm();
  },
  accounts() {
    sheet(`<h3>Cuentas</h3>${S.accounts.map((a) => `<button class="row" data-act="account" data-id="${a.id}">${logo(a)}<div>${esc(a.name)}</div><b>${fmt(balance(a.id))}</b></button>`).join("")}<button class="btn" data-act="newAccount">Agregar cuenta</button>`);
  },
  cats() { catsSheet(); },
  report() { rep.offset = 0; rep.from ||= today().slice(0, 8) + "01"; rep.to ||= today(); reportSheet(); },
  cat(id, back = catsSheet, onNew) {
    const isNew = id.startsWith("new-");
    const c = isNew ? { type: id.slice(4), name: "", icon: "tag", color: "#2faa97" } : cat(id);
    let icon = c.icon, color = c.color;
    form(isNew ? "Nueva categoría" : "Categoría", `${lbl("Nombre")}<input id="n" class="field" value="${esc(c.name)}">
      ${lbl("Color")}${colorPicker(color)}
      ${lbl("Ícono")}${iconPicker(icon, color)}`,
      () => {
        if (!val("n")) return toast("Escribe el nombre"), false;
        const o = { name: val("n"), icon, color };
        if (isNew) { const n = { id: uid(), type: c.type, ...o }; S.cats.push(n); onNew?.(n.id); } else Object.assign(c, o);
      },
      !isNew && !/otros$/.test(id) && (() => { c.hidden = true; delete S.budgets[id]; }), back);
    const mark = (v) => $$("[data-icon]").forEach((x) => x.classList.toggle("on", x.dataset.icon === v));
    $$("[data-icon]").forEach((x) => (x.onclick = () => mark((icon = x.dataset.icon))));
    bindColor(color, (v) => { color = v; const box = $(".icons"); box.style.setProperty("--c", v); box.style.setProperty("--k", ink(v)); });
  },
  budget(id) {
    const list = S.cats.filter((c) => c.type === "expense" && !c.hidden);
    let pick = id || "";
    sheet(`${topbar("Presupuesto del mes")}<div class="grid">${list.map((c) => tile(c, `type="button" data-pick="${c.id}"`, c.id === pick)).join("")}</div>
      ${lbl("Tope")}${moneyInput("v", S.budgets[id])}<button class="btn" id="ok">Guardar</button>${id ? `<button class="btn del" id="rm">Quitar presupuesto</button>` : ""}`, true);
    $("#back").onclick = close;
    $$("#sheetBody [data-pick]").forEach((b) => (b.onclick = () => {
      pick = b.dataset.pick; $("#v").value = "";
      if (S.budgets[pick]) $("#v").value = S.budgets[pick];
      $$("#sheetBody [data-pick]").forEach((y) => y.classList.toggle("on", y === b));
      $("#v").scrollIntoView({ block: "center", behavior: "smooth" });
    }));
    const done = () => { save(); close(); render(true); };
    $("#ok").onclick = () => { if (!pick) return toast("Elige una categoría"); if (num("v") <= 0) return toast("Escribe el tope"); S.budgets[pick] = num("v"); done(); };
    if ($("#rm")) $("#rm").onclick = () => { delete S.budgets[id]; done(); };
  },
  goal(id) {
    const g = S.goals.find((x) => x.id === id) || { name: "", target: 0 };
    let photo = g.photo || "", from = "";
    const preview = () => (photo.startsWith("data:image/") ? `<img class="preview" src="${esc(photo)}" alt="">` : "");
    form(id ? "Meta de ahorro" : "Nueva meta", `${lbl("Nombre")}<input id="n" class="field" value="${esc(g.name)}">${lbl("Cuánto quieres juntar")}${moneyInput("t", g.target)}
      <div id="pv">${preview()}</div><label class="btn alt">${g.photo ? "Cambiar foto" : "Subir foto de fondo"}<input type="file" id="pf" accept="image/*" hidden></label><br>
      ${id ? "" : `${lbl("Cuánto vas a guardar ahora (opcional)")}${moneyInput("s", 0)}${lbl("¿De dónde sale la plata?")}${accountPicker()}`}`,
      () => {
        if (!val("n") || num("t") <= 0) return toast("Escribe el nombre y cuánto quieres juntar"), false;
        const o = { name: val("n"), target: num("t"), photo };
        if (id) return void Object.assign(g, o);
        const goal = { id: uid(), base: 0, ...o };
        if (num("s") > 0 && !moveSavings(goal, "save", num("s"), from)) return false;
        S.goals.push(goal);
      },
      id && (() => {
        if (saved(g) > (g.base || 0)) return toast("Primero retira la plata de esta meta"), false;
        S.goals = S.goals.filter((x) => x.id !== id);
      }));
    bindChips($("#sheetBody"), (_, v) => (from = v));
    $("#pf").onchange = async (e) => { try { photo = await readPhoto(e.target.files[0]); $("#pv").innerHTML = preview(); } catch { toast("No pude leer esa imagen"); } };
  },
  goalMove(id) {
    const g = S.goals.find((x) => x.id === id);
    let type = "save", account = "";
    sheet(`<h3>${esc(g.name)}</h3><p class="mut center">Llevas ${fmt(saved(g))} de ${fmt(g.target)}</p>
      <div class="chips" data-chips="type"><button type="button" data-v="save" class="on">Añadir</button><button type="button" data-v="unsave">Retirar</button></div>
      ${moneyInput("v", 0, "amount")}<label class="lbl" id="q">¿De dónde sale la plata?</label>${accountPicker()}<button class="btn" id="ok">Añadir al ahorro</button>`);
    bindChips($("#sheetBody"), (name, v) => {
      if (name === "from") return (account = v);
      type = v;
      $("#q").textContent = v === "save" ? "¿De dónde sale la plata?" : "¿A dónde va la plata?";
      $("#ok").textContent = v === "save" ? "Añadir al ahorro" : "Retirar del ahorro";
    });
    $("#ok").onclick = () => { if (moveSavings(g, type, num("v"), account)) { save(); close(); render(true); toast("Guardado ✓"); } };
  },
  savingTx(id) {
    const t = S.tx.find((x) => x.id === id), g = S.goals.find((x) => x.id === t.goal);
    sheet(`<h3>${esc(t.note)}</h3><div class="card">${txRow(t).replace(`data-tx="${t.id}"`, "disabled")}</div><button class="btn del" id="rm">Eliminar movimiento</button>`);
    $("#rm").onclick = () => {
      if (g && t.type === "save" && saved(g) < t.amount) return toast("Ya retiraste esa plata de la meta");
      if (!confirm("¿Eliminar este movimiento?")) return;
      S.tx = S.tx.filter((x) => x.id !== id); save(); close(); render(true);
    };
  },
  recurring(id) {
    const r = S.recurring.find((x) => x.id === id) || { type: "expense", amount: 0, cat: catsOf("expense")[0]?.id, account: S.accounts[0].id, note: "", every: "month", next: "" };
    form("Pago habitual", `${lbl("Categoría")}<select id="c" class="field">${options(S.cats.filter((c) => !c.hidden).map((c) => ({ ...c, name: c.name + (c.type === "income" ? " (ingreso)" : "") })), r.cat)}</select>${lbl("Valor")}${moneyInput("v", r.amount)}${lbl("Nota")}<input id="n" class="field" value="${esc(r.note)}">${lbl("Cuenta")}<select id="a" class="field">${options(S.accounts, r.account)}</select>${lbl("Se repite")}<select id="e" class="field"><option value="month" ${r.every === "month" ? "selected" : ""}>Cada mes</option><option value="week" ${r.every === "week" ? "selected" : ""}>Cada semana</option></select>${lbl("Fecha del próximo cobro")}<input id="d" type="date" class="field" value="${r.next}">`,
      () => {
        if (num("v") <= 0) return toast("Escribe el valor"), false;
        let next = val("d");
        if (!next) return toast("Elige la fecha del próximo cobro"), false;
        const dom = next === r.next && r.dom ? r.dom : day(next).getDate();
        // Una fecha pasada no crea gastos: se salta hasta el siguiente cobro.
        if (next < today()) while (next <= today()) next = following(next, val("e"), dom);
        else if (next === today() && !confirm("La fecha es hoy. ¿Anotar el cobro de hoy?")) next = following(next, val("e"), dom);
        const o = { cat: val("c"), type: cat(val("c")).type, amount: num("v"), note: val("n"), account: val("a"), every: val("e"), next, dom };
        if (id) Object.assign(r, o); else S.recurring.push({ id: uid(), ...o });
        runRecurring();
        toast(next > today() ? `Próximo cobro: ${nice(day(next), { day: "numeric", month: "long", year: "numeric" })}` : "Anotado hoy ✓");
      },
      id && (() => { S.recurring = S.recurring.filter((x) => x.id !== id); }));
  },
  me() {
    form("Mi perfil", `${lbl("Nombre")}<input id="n" class="field" value="${esc(S.name)}">${lbl("Edad")}<input id="ag" class="field" inputmode="numeric" maxlength="3" value="${esc(S.profile.age || "")}">
      ${lbl("Sexo")}<select id="sx" class="field">${["", "Mujer", "Hombre", "Prefiero no decir"].map((x) => `<option value="${x}" ${x === (S.profile.sex || "") ? "selected" : ""}>${x || "Sin elegir"}</option>`).join("")}</select>
      ${lbl("Moneda")}<select id="mn" class="field">${Object.entries(CURRENCIES).map(([k, v]) => `<option value="${k}" ${k === S.currency ? "selected" : ""}>${k} · ${v[2]}</option>`).join("")}</select><p class="mut">Cambiar la moneda no convierte los valores.</p>`,
      () => { S.name = val("n"); S.profile = { age: val("ag"), sex: val("sx") }; S.currency = val("mn"); });
  },
  reset() {
    if (!confirm("Se borrarán tus movimientos y cuentas, en este teléfono y en tu cuenta. Guarda antes una copia. ¿Continuar?")) return;
    const key = S.key; S = fresh(); S.key = key; save(); closeDrawer(); render(true); welcome();
  },
  export() { download(`finora-copia-${today()}.json`, JSON.stringify(S), "application/json"); },
  import() {
    const f = $("#file");
    f.onchange = async () => {
      try {
        const d = JSON.parse(await f.files[0].text());
        if (!Array.isArray(d.tx) || !Array.isArray(d.accounts) || !d.accounts.length || !Array.isArray(d.cats)) throw 0;
        if (!confirm("Esto reemplaza los datos actuales. ¿Continuar?")) return;
        S = migrate(d); save(); closeDrawer(); close(); $("#onb").hidden = true; render(true); toast("Copia restaurada ✓");
      } catch { toast("Ese archivo no es una copia válida"); }
    };
    f.click();
  },
  logout() { window.Nube.logout(); },
  csv() {
    const q = (v) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [["Fecha", "Hora", "Tipo", "Valor", "Categoría", "Cuenta", "Nota"], ...S.tx.map((t) => [t.date, t.time || "", { expense: "Gasto", income: "Ingreso", transfer: "Transferencia", save: "Ahorro", unsave: "Retiro de ahorro", din: "Ingreso", dout: "Gasto" }[t.type], t.amount, kcat(t) ? cat(kcat(t)).name : "", acc(t.account).name, t.note])];
    download("finora.csv", "\ufeff" + rows.map((r) => r.map(q).join(";")).join("\n"), "text/csv");
  },
};

const MENU = [["accounts", "wallet", "Cuentas"], ["cats", "grid", "Categorías"], ["report", "chart", "Informe financiero"], ["me", "user", "Mi perfil y moneda"],
  ["export", "download", "Guardar copia"], ["import", "upload", "Restaurar copia"], ["csv", "sheet", "Exportar a Excel (CSV)"], ["reset", "reset", "Empezar de nuevo"]];
function openDrawer() {
  $("#drawerBody").innerHTML = `<div class="who"><img src="finora-180.png" alt=""><div><b>${esc(S.name || "Finora")}</b><p class="mut">${fmt(S.accounts.reduce((n, a) => n + balance(a.id), 0))}</p></div></div>
    ${MENU.map(([act, icon, t]) => `<button class="item" data-act="${act}">${svg(icon)}<span>${t}</span></button>`).join("")}
    ${window.Nube?.label() ? `<button class="item" data-act="logout">${svg("back")}<span>Cerrar sesión</span></button><p class="mut account">${esc(Nube.label().email)}<br>${esc(Nube.label().state)}</p>` : ""}`;
  document.body.classList.add("menu");
}

/* ---------- Primera vez ---------- */
function welcome() {
  const o = { name: "", age: "", sex: "", currency: "COP", cash: 0, banks: [], amounts: {} };
  const box = $("#onb");
  box.hidden = false;
  box.innerHTML = `<button id="obBack" aria-label="Atrás">${svg("back")}</button><div id="obBar"><i></i></div><div id="obTrack">${"<section></section>".repeat(6)}</div>`;
  const pages = $$("section", box);
  let step = 0;
  const show = (i) => {
    step = i; document.activeElement?.blur();
    $("#obTrack").style.transform = `translate3d(${-i * 100}%,0,0)`;
    $("#obBar i").style.transform = `scaleX(${i / 5})`;
    $("#obBack").style.visibility = i ? "visible" : "hidden";
    pages.forEach((p, k) => (p.inert = k !== i));
  };
  const page = (i, title, sub, body, button, next) => {
    pages[i].innerHTML = `<div class="ob"><h1>${title}</h1><p class="mut">${sub}</p>${body}</div><button type="button" class="btn">${button}</button>`;
    $(".btn", pages[i]).onclick = next;
  };
  page(0, "Finora", "App personal de cuentas. No es un banco ni está afiliada a ninguno, y nunca te pedirá claves.", `<img class="hero-logo" src="finora-512.png" alt="Finora">
    ${navigator.standalone === false ? '<p class="card">Antes de seguir, añádela a tu inicio: <b>Compartir → Añadir a pantalla de inicio</b> y ábrela desde el ícono.</p>' : ""}
    <button type="button" class="link" id="obRestore">Ya tengo una copia de seguridad</button>`, "Comenzar", () => show(1));
  page(1, "Cuéntanos de ti", window.Nube?.label() ? "Se guarda en tu cuenta." : "Solo se guarda en tu iPhone.", `${lbl("Nombre")}<input id="obName" class="field" autocomplete="given-name">${lbl("Edad")}<input id="obAge" class="field" inputmode="numeric" maxlength="3">
    ${lbl("Sexo")}<div class="chips three" data-chips="sex">${["Mujer", "Hombre", "Prefiero no decir"].map((x) => `<button type="button" data-v="${x}">${x}</button>`).join("")}</div>`, "Continuar",
    () => { o.name = val("obName"); o.age = val("obAge"); if (!o.name) return toast("Escribe tu nombre"); if (!(+o.age > 0 && +o.age < 120)) return toast("Escribe tu edad"); if (!o.sex) return toast("Elige una opción de sexo"); show(2); });
  page(2, "Tu moneda", "Con ella verás todos tus valores.", `<div class="list">${Object.entries(CURRENCIES).map(([k, v]) => `<button type="button" data-cur="${k}" class="${k === o.currency ? "on" : ""}"><b>${k}</b><span>${v[2]}</span></button>`).join("")}</div>`, "Continuar", () => { cashPage(); show(3); });
  const cashPage = () => {
    S.currency = o.currency;
    page(3, "¿Cuánto tienes en efectivo?", "El dinero que tienes a la mano hoy.", moneyInput("obCash", o.cash, "amount"), "Continuar", () => { o.cash = num("obCash"); show(4); });
  };
  page(4, "¿Dónde tienes tu plata?", "Elige tus billeteras y bancos. Puedes agregar más después.", `<input id="obSearch" class="field" placeholder="Buscar"><div class="banks">${bankGrid(BANKS)}</div>`, "Continuar", () => { amountsPage(); show(5); });
  const amountsPage = () => {
    const list = o.banks.map((id) => BANKS.find((b) => b.id === id));
    page(5, "Saldo de tus cuentas", list.length ? "Escribe cuánto tienes hoy en cada una." : "No elegiste cuentas. Empezarás solo con efectivo.",
      list.map((b) => `<div class="amt-row">${logo({ bank: b.id })}<span>${esc(b.name)}</span>${moneyInput("ob_" + b.id, o.amounts[b.id])}</div>`).join(""), "Entrar a Finora", () => {
        list.forEach((b) => (o.amounts[b.id] = num("ob_" + b.id)));
        S.name = o.name; S.profile = { age: o.age, sex: o.sex }; S.ready = true;
        S.accounts = [{ ...CASH, initial: o.cash }, ...list.map((b) => ({ id: b.id, name: b.name, bank: b.id, initial: o.amounts[b.id] }))];
        save(); box.hidden = true; box.innerHTML = ""; render(true);
      });
  };
  bindChips(pages[1], (k, v) => (o[k] = v));
  $$("[data-cur]", pages[2]).forEach((b) => (b.onclick = () => { o.currency = b.dataset.cur; o.cash = 0; o.amounts = {}; $$("[data-cur]", pages[2]).forEach((x) => x.classList.toggle("on", x === b)); }));
  $$("[data-bank]", pages[4]).forEach((b) => (b.onclick = () => {
    const id = b.dataset.bank, has = o.banks.includes(id);
    o.banks = has ? o.banks.filter((x) => x !== id) : [...o.banks, id];
    b.classList.toggle("on", !has);
  }));
  $("#obSearch").oninput = () => { const q = val("obSearch").toLowerCase(); $$("[data-bank]", pages[4]).forEach((b) => (b.hidden = !b.textContent.toLowerCase().includes(q))); };
  $("#obRestore").onclick = () => actions.import();
  $("#obBack").onclick = () => show(step - 1);
  show(0);
}

/* ---------- Eventos ---------- */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-tab],[data-seg],[data-act],[data-tx],[data-cat]");
  if (!el) return;
  const d = el.dataset;
  if (d.tab) {
    // Tocar la pestaña en la que ya estás sube hasta el principio.
    if (d.tab === ui.tab) $("#p-" + d.tab).scrollTo({ top: 0, behavior: "smooth" });
    else go(d.tab);
  }
  else if (d.seg) {
    ui[d.seg] = d.v;
    if (d.seg === "ktype") return catsSheet();
    if (d.seg === "runit") { rep.kind = d.v; rep.offset = 0; return reportSheet(); }
    if (d.seg === "unit") ui.offset = 0;
    ui.cat = null; render(true);
  }
  else if (d.act) actions[d.act](d.id);
  else if (d.tx) {
    const t = S.tx.find((x) => x.id === d.tx);
    if (t.debt) actions.debtTx(t.id); else if (t.goal) actions.savingTx(t.id); else editTx({ ...t });
  }
  else if (d.cat) { ui.cat = ui.cat === d.cat ? null : d.cat; render(); }
});
document.addEventListener("change", (e) => { if (e.target.dataset.date && e.target.value) { ui[e.target.dataset.date] = e.target.value; render(true); } });
document.addEventListener("input", (e) => {
  if (!e.target.classList.contains("money")) return;
  const raw = e.target.value, neg = raw.startsWith("-");
  const [int, ...rest] = raw.replace(/[^\d,]/g, "").split(",");
  if (!int && !rest.length) return (e.target.value = "");
  const tail = decimals() && rest.length ? "," + rest.join("").slice(0, 2) : "";
  e.target.value = (neg ? "-" : "") + cur()[0] + Number(int || 0).toLocaleString("es-CO") + tail;
});
$("#add").onclick = () => editTx({});
$("#mic").onclick = voice;
$("#menu").onclick = openDrawer;
$("#veil").onclick = closeDrawer;
$("#scrim").onclick = close;
pager().addEventListener("scroll", () => paint(pager().scrollLeft / pager().clientWidth), { passive: true });
addEventListener("resize", () => paint(PAGES.indexOf(ui.tab)));
// Deslizar el menú hacia la izquierda para cerrarlo
let x0 = null;
$("#drawer").addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
$("#drawer").addEventListener("touchend", (e) => { if (x0 !== null && x0 - e.changedTouches[0].clientX > 60) closeDrawer(); x0 = null; }, { passive: true });
// Deslizar hacia la derecha: en Inicio (o desde el borde izquierdo) abre el menú.
let g0 = null;
pager().addEventListener("touchstart", (e) => {
  const t = e.touches[0], bars = e.target.closest(".bars, .cscroll");
  g0 = e.touches.length === 1 && (pager().scrollLeft < 4 || t.clientX < 28) && !(bars && bars.scrollLeft > 0) ? [t.clientX, t.clientY] : null;
}, { passive: true });
pager().addEventListener("touchmove", (e) => {
  if (!g0) return;
  const dx = e.touches[0].clientX - g0[0], dy = Math.abs(e.touches[0].clientY - g0[1]);
  if (dy > 40 || dx < -20) g0 = null;
  else if (dx > 60 && dx > dy * 1.6) { g0 = null; openDrawer(); }
}, { passive: true });
// Deslizar entre Gasto, Ingreso y Transferir
let s0 = null;
$("#sheetBody").addEventListener("touchstart", (e) => (s0 = swipe && !e.target.closest("input") ? [e.touches[0].clientX, e.touches[0].clientY] : null), { passive: true });
$("#sheetBody").addEventListener("touchend", (e) => {
  if (!s0 || !swipe) return;
  const dx = e.changedTouches[0].clientX - s0[0], dy = e.changedTouches[0].clientY - s0[1];
  s0 = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) swipe.change(dx < 0 ? 1 : -1);
}, { passive: true });
// Arrastrar la hoja hacia abajo para cerrarla
let y0 = null, dy = 0;
const grab = $(".grab"), sh = $("#sheet");
grab.onpointerdown = (e) => { y0 = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); sh.style.transition = "none"; };
grab.onpointermove = (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translate3d(0,${dy}px,0)`; };
grab.onpointerup = grab.onpointercancel = () => { if (y0 === null) return; y0 = null; sh.style.transition = ""; sh.style.transform = ""; if (dy > 100) close(); };

function wake() { if (runRecurring() && !document.body.classList.contains("open")) render(); }
document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
addEventListener("online", wake);

runRecurring(); render(true); paint(0);
save();
navigator.storage?.persist?.();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");

/* ---------- Deudas, préstamos, avisos y privacidad ---------- */
function openGoals() { return S.goals.filter((g) => saved(g) < g.target); }
// Si quedaron movimientos cuyo préstamo o deuda se perdió, se arma la tarjeta a partir de ellos.
// Solo se guarda cuando la persona la toca, para no pisar lo que aún esté bajando de la nube.
function allDebts() {
  const lost = new Map();
  S.tx.forEach((t) => { if (t.debt && !S.debts.some((d) => d.id === t.debt)) (lost.get(t.debt) || lost.set(t.debt, []).get(t.debt)).push(t); });
  return [...S.debts, ...[...lost].map(([id, list]) => {
    const start = list.filter((t) => !t.pay), first = start[0] || list[0], d = day(first.date);
    d.setMonth(d.getMonth() + 1);
    return { id, kind: first.cat === "mv_prestamo" ? "loan" : "debt", name: first.note || "Sin nombre", amount: (start.length ? start : list).reduce((n, t) => n + t.amount, 0), rate: 0, n: 1, months: 1, due: iso(d), account: first.account, photo: "" };
  })];
}
function debtRec(id) {
  let x = S.debts.find((d) => d.id === id);
  if (!x && (x = allDebts().find((d) => d.id === id))) S.debts.push(x);
  return x;
}
// mode: "flat" = % sobre el valor (una vez), "ea" = efectiva anual, "month" = mensual simple (deudas de versiones anteriores).
function debtTotal(amount, rate, mode = "month", n = 1, months = 1) {
  if (!rate) return Math.round(amount);
  if (mode === "flat") return Math.round(amount * (1 + rate / 100));
  if (mode === "ea") {
    // Cuota fija sobre saldo, con la tasa EA convertida al período de cada cuota.
    const i = Math.pow(1 + rate / 100, months / n / 12) - 1;
    return Math.round(((amount * i) / (1 - Math.pow(1 + i, -n))) * n);
  }
  return Math.round(amount * (1 + (rate * months) / 100));
}
const rateNum = () => Math.max(0, parseFloat(val("r").replace(",", ".")) || 0);
const rateFields = (mode, rate, n, months) => `${lbl("Tipo de interés")}<select id="im" class="field">${[["flat", "% sobre el valor (una sola vez)"], ["ea", "% EA (efectivo anual)"], ["month", "% mensual"]].map(([v, t]) => `<option value="${v}" ${v === mode ? "selected" : ""}>${t}</option>`).join("")}</select>
  ${lbl("Porcentaje de interés")}<input id="r" class="field" inputmode="decimal" value="${String(rate).replace(".", ",")}">${lbl("Número de cuotas")}<input id="c" class="field" inputmode="numeric" value="${n}">${lbl("Plazo en meses")}<input id="m" class="field" inputmode="numeric" value="${months}">
  <div class="card center" id="calc" aria-live="polite"></div>`;
const rateValues = () => ({ mode: val("im"), rate: rateNum(), n: Math.max(1, parseInt(val("c")) || 1), months: Math.max(1, parseInt(val("m")) || 1) });
function bindCalc(loan, amount) {
  const paint = () => {
    const a = amount(), r = rateValues(), total = debtTotal(a, r.rate, r.mode, r.n, r.months);
    $("#calc").innerHTML = a > 0 ? `<p class="mut">${loan ? "Te devolverán" : "Vas a pagar"}</p><p style="font-size:26px;font-weight:800">${fmt(total)}</p><p class="mut">Interés ${fmt(total - a)} · ${r.n} ${r.n > 1 ? "cuotas" : "cuota"} de ${fmt(Math.ceil(total / r.n))}</p>` : `<p class="mut">Escribe el valor para ver el total</p>`;
  };
  ["v", "r", "c", "m", "im"].forEach((id) => $("#" + id) && ["input", "change"].forEach((e) => $("#" + id).addEventListener(e, paint)));
  paint();
}
function debtInfo(x) {
  const total = debtTotal(x.amount, x.rate, x.mode, x.n, x.months);
  const paid = S.tx.reduce((n, t) => n + (t.debt === x.id && t.pay ? t.amount : 0), 0);
  const fee = Math.ceil(total / x.n), d = day(x.due);
  d.setMonth(d.getMonth() + Math.round((Math.floor(paid / fee) * x.months) / x.n));
  return { total, paid, left: Math.max(0, total - paid), fee, next: iso(d) };
}
function debtCard(x) {
  const i = debtInfo(x), p = Math.min(100, Math.round((i.paid / i.total) * 100));
  return `<div class="goal"><em class="cur">${S.currency}</em>${x.photo?.startsWith("data:image/") ? `<img class="bg" src="${esc(x.photo)}" alt="">` : ""}
  <button class="open" data-act="debtView" data-id="${x.id}"><span>${esc(x.name)}</span><b>${fmt(i.left)}</b><small>de ${fmt(i.total)} (${p}% abonado)${i.left ? ` · vence ${nice(day(i.next))}` : ""}</small></button>
  <button class="move" data-act="debtMove" data-id="${x.id}" aria-label="Abonar o sumar a ${esc(x.name)}">＋/−</button>
  <div class="track"><i style="width:${p}%"></i></div></div>`;
}
function debtList(kind, home) {
  const all = allDebts().filter((x) => x.kind === kind && debtInfo(x).left > 0);
  if (home && !all.length) return "";
  const act = kind === "loan" ? "newLoan" : "newDebt", title = kind === "loan" ? "Préstamos" : "Deudas";
  return `<h2>${title}<button data-act="${act}">Añadir</button></h2>${all.map(debtCard).join("") || `<div class="card center"><button class="addbig" data-act="${act}" aria-label="Añadir en ${title}">${svg("plus")}</button></div>`}`;
}
const photoField = (old) => `<div id="pv">${old?.startsWith("data:image/") ? `<img class="preview" src="${esc(old)}" alt="">` : ""}</div><label class="btn alt">${old ? "Cambiar foto" : "Subir foto de fondo"}<input type="file" id="pf" accept="image/*" hidden></label><br>`;
const bindPhoto = (set) => ($("#pf").onchange = async (e) => { try { const p = await readPhoto(e.target.files[0]); set(p); $("#pv").innerHTML = `<img class="preview" src="${p}" alt="">`; } catch { toast("No pude leer esa imagen"); } });
const splitPicker = () => `${S.accounts.map((a) => `${lbl(`${esc(a.name)} · tienes ${fmt(balance(a.id))}`)}${moneyInput("p_" + a.id, 0)}`).join("")}`;
const parts = () => S.accounts.map((a) => [a.id, num("p_" + a.id)]).filter(([, v]) => v > 0);
const partsSum = () => parts().reduce((n, [, v]) => n + v, 0);
const short$ = () => parts().some(([id, v]) => v > balance(id));
// El valor total se llena solo con lo que pongas en cada cuenta.
const bindSplit = () => S.accounts.forEach((a) => $("#p_" + a.id).addEventListener("input", () => setTimeout(() => {
  $("#v").value = partsSum() ? fmt(partsSum()) : "";
  $("#v").dispatchEvent(new Event("change"));
})));
function debtForm(kind) {
  let from = "none", photo = "";
  const loan = kind === "loan";
  form(loan ? "Nuevo préstamo" : "Nueva deuda", `${lbl(loan ? "¿A quién le prestaste?" : "¿Quién te prestó?")}<input id="n" class="field">${lbl("Valor")}${moneyInput("v", 0)}${photoField("")}
    ${lbl(loan ? "¿De dónde salió la plata? Pon cuánto de cada cuenta (opcional)" : "¿A dónde entró la plata? (opcional)")}${loan ? splitPicker() : accountPicker()}<p class="mut">Si no eliges cuenta, tus saldos no cambian.</p>
    ${rateFields(loan ? "flat" : "ea", 0, 1, 1)}${lbl("Fecha de la primera cuota (opcional)")}<input id="d" type="date" class="field">`,
    () => {
      const n = new Date(), due = val("d") || iso(new Date(n.getFullYear(), n.getMonth() + 1, n.getDate()));
      const x = { id: uid(), kind, name: val("n"), amount: num("v"), ...rateValues(), due, account: from, photo };
      if (!x.name || x.amount <= 0) return toast("Escribe el nombre y el valor"), false;
      const split = loan ? parts() : [];
      if (split.length && Math.abs(partsSum() - x.amount) > 0.01) return toast("Las cuentas deben sumar el valor"), false;
      if (loan && short$()) return toast("No hay saldo suficiente"), false;
      S.debts.push(x);
      if (split.length) split.forEach(([id, v]) => debtTxAdd(x, v, id, false));
      else debtTxAdd(x, x.amount, from, false);
    });
  // Tocar otra vez la cuenta elegida la quita.
  $$("#sheetBody [data-v]").forEach((b) => (b.onclick = (e) => {
    e.stopPropagation(); from = from === b.dataset.v ? "none" : b.dataset.v;
    $$("#sheetBody [data-v]").forEach((y) => y.classList.toggle("on", y.dataset.v === from));
  }));
  bindPhoto((p) => (photo = p));
  bindCalc(loan, () => num("v"));
  if (loan) bindSplit();
}
function debtTxAdd(x, amount, account, pay) {
  const loan = x.kind === "loan";
  S.tx.push({ id: uid(), at: Date.now(), date: today(), time: nowTime(), type: loan === pay ? "din" : "dout", amount, account, debt: x.id, pay, cat: loan ? "mv_prestamo" : "mv_deuda", note: x.name });
}
function syncLine() {
  const c = window.Nube?.label(), n = window.Nube?.pending?.() || 0;
  const text = !c ? "📱 Guardado solo en este teléfono" : !navigator.onLine || n || /Pendiente|permiso|Conectando/.test(c.state) ? "⏳ Pendiente de sincronizar" : "☁️ Guardado en la nube";
  return `<p class="sync">${text}</p>`;
}
function alerts() {
  const out = [], now = today(), month = now.slice(0, 7), soon = (d) => (day(d) - day(now)) / 864e5 <= 3;
  for (const [id, max] of Object.entries(S.budgets)) {
    const spent = S.tx.reduce((n, t) => n + (t.type === "expense" && t.cat === id && t.date.startsWith(month) ? t.amount : 0), 0);
    if (max && spent >= max * 0.8) out.push([`b${id}${month}`, `${cat(id).name}: llevas ${Math.round((spent / max) * 100)}% del presupuesto`]);
  }
  S.recurring.forEach((r) => soon(r.next) && out.push([`r${r.id}${r.next}`, `Pago próximo: ${r.note || cat(r.cat).name}, ${fmt(r.amount)} (${nice(day(r.next))})`]));
  S.debts.forEach((x) => { const i = debtInfo(x); if (i.left && soon(i.next)) out.push([`d${x.id}${i.next}`, `${x.kind === "loan" ? "Cobrar a" : "Pagar a"} ${x.name}: ${fmt(Math.min(i.fee, i.left))} (${nice(day(i.next))})`]); });
  openGoals().forEach((g) => saved(g) >= g.target * 0.9 && out.push([`g${g.id}`, `Te falta poco para la meta ${g.name}`]));
  const exp = S.tx.filter((t) => t.type === "expense" && t.date === now);
  exp.forEach((t) => S.limit && t.amount > S.limit && out.push([`l${t.id}`, `Gasto de ${fmt(t.amount)} supera tu límite`]));
  exp.forEach((t, i) => exp.slice(i + 1).some((u) => u.amount === t.amount && u.cat === t.cat && u.account === t.account && Math.abs(u.at - t.at) < 12e4) && out.push([`x${t.id}`, `Posible movimiento duplicado de ${fmt(t.amount)}`]));
  if (/permiso/.test(window.Nube?.label()?.state || "")) out.push([`s${now}`, "Problema de sincronización: revisa Privacidad y seguridad"]);
  return out;
}
function notify(body) {
  toast(body);
  if (window.Notification?.permission === "granted") navigator.serviceWorker?.ready.then((r) => r.showNotification("Finora", { body, icon: "finora-180.png" }));
}
function backup() {
  if (!S.ready) return;
  try {
    const list = JSON.parse(localStorage.getItem("finora-copias") || "[]").filter((c) => c.d !== today());
    list.unshift({ d: today(), data: JSON.stringify({ ...S, goals: S.goals.map((g) => ({ ...g, photo: "" })), debts: S.debts.map((x) => ({ ...x, photo: "" })) }) });
    localStorage.setItem("finora-copias", JSON.stringify(list.slice(0, 5)));
  } catch {}
}
function checkAlerts() {
  backup();
  const seen = JSON.parse(localStorage.getItem("finora-avisados") || "[]");
  const fresh = alerts().filter(([k]) => !seen.includes(k));
  if (S.ready && new Date().getHours() >= 18 && !seen.includes("h" + today())) fresh.push(["h" + today(), "Anota tus movimientos de hoy"]);
  if (!fresh.length) return;
  localStorage.setItem("finora-avisados", JSON.stringify([...seen, ...fresh.map((a) => a[0])].slice(-200)));
  setTimeout(() => fresh.forEach(([, text], i) => setTimeout(() => notify(text), i * 2500)), 300);
}
async function calendarReminder() {
  const stamp = today().replaceAll("-", "");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Finora//ES", "BEGIN:VEVENT", "UID:finora-6pm", `DTSTAMP:${stamp}T000000Z`, `DTSTART:${stamp}T180000`, "DURATION:PT10M", "RRULE:FREQ=DAILY", "SUMMARY:Anota tus movimientos en Finora", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Finora", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const file = new File([ics], "recordatorio-finora.ics", { type: "text/calendar" });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
}
Object.assign(actions, {
  newLoan: () => debtForm("loan"),
  newDebt: () => debtForm("debt"),
  debtView(id) {
    const x = debtRec(id), loan = x.kind === "loan";
    let photo = x.photo || "";
    const start = S.tx.filter((t) => t.debt === id && !t.pay), was = start[0]?.account || "none", multi = new Set(start.map((t) => t.account)).size > 1;
    form(loan ? "Préstamo" : "Deuda", `${lbl("Nombre")}<input id="n" class="field" value="${esc(x.name)}">${photoField(photo)}
      ${multi ? "" : `${lbl(loan ? "Cuenta de donde salió" : "Cuenta a donde entró")}<select id="a" class="field"><option value="none">Ninguna (no mover saldos)</option>${options(S.accounts, was)}</select>`}
      ${rateFields(x.mode || (x.rate ? "month" : loan ? "flat" : "ea"), x.rate, x.n, x.months)}
      ${lbl("Historial")}<div class="card">${S.tx.filter((t) => t.debt === id).reverse().map((t) => `<p class="mut">${t.date} · ${t.pay ? "Abono" : "Préstamo"} · ${fmt(t.amount)}${t.account === "none" ? "" : " · " + esc(acc(t.account).name)}</p>`).join("")}</div>`,
      () => {
        if (!val("n")) return toast("Escribe el nombre"), false;
        x.name = val("n"); x.photo = photo; Object.assign(x, rateValues());
        S.tx.forEach((t) => { if (t.debt !== id) return; t.note = x.name; if (!t.pay && !multi && val("a") !== was) t.account = val("a"); });
      },
      () => { S.debts = S.debts.filter((d) => d.id !== id); S.tx = S.tx.filter((t) => t.debt !== id); });
    bindPhoto((p) => (photo = p));
    bindCalc(loan, () => x.amount);
  },
  debtMove(id) {
    const x = debtRec(id), i = debtInfo(x), loan = x.kind === "loan";
    let type = i.left ? "pay" : "more", from = "";
    const q = () => type === "pay" ? (loan ? "¿A dónde entra la plata?" : "¿De dónde sale la plata?") : (loan ? "¿De dónde sale? (opcional)" : "¿A dónde entra? (opcional)");
    sheet(`<h3>${esc(x.name)}</h3><p class="mut center">Abonado ${fmt(i.paid)} de ${fmt(i.total)}</p>
      <div class="chips" data-chips="type">${i.left ? `<button type="button" data-v="pay" class="on">Abono</button>` : ""}<button type="button" data-v="more" class="${i.left ? "" : "on"}">${loan ? "Prestar más" : "Me prestó más"}</button></div>
      ${moneyInput("v", 0, "amount")}<div id="one"><label class="lbl" id="q">${q()}</label>${accountPicker()}</div>${loan ? `<div id="many">${lbl("¿Cuánto sale de cada cuenta? (opcional)")}${splitPicker()}</div>` : ""}<button class="btn" id="ok">Guardar</button>`);
    const mode = () => { if (!loan) return; $("#one").hidden = type === "more"; $("#many").hidden = type !== "more"; };
    mode();
    if (loan) bindSplit();
    bindChips($("#sheetBody"), (name, v) => { if (name === "from") return (from = v); type = v; $("#q").textContent = q(); mode(); });
    $("#ok").onclick = () => {
      const amount = num("v"), pay = type === "pay";
      if (amount <= 0 || (pay && amount > i.left)) return toast("Revisa el valor");
      if (pay && !from) return toast("Elige la cuenta");
      if (!(loan && !pay) && from && loan !== pay && amount > balance(from)) return toast("No hay saldo suficiente");
      const split = loan && !pay ? parts() : [];
      if (split.length && (Math.abs(partsSum() - amount) > 0.01 || short$())) return toast(short$() ? "No hay saldo suficiente" : "Las cuentas deben sumar el valor");
      if (!pay) x.amount += amount;
      if (split.length) split.forEach(([a, v]) => debtTxAdd(x, v, a, false));
      else debtTxAdd(x, amount, loan && !pay ? "none" : from || "none", pay);
      save(); close(); render(true); toast("Guardado ✓");
    };
  },
  debtTx(id) {
    const t = S.tx.find((x) => x.id === id), loan = t.cat === "mv_prestamo", word = loan ? "préstamo" : "deuda";
    // El movimiento que dio origen: borrarlo borra todo el registro.
    const whole = !t.pay && !S.tx.some((x) => x.id !== id && x.debt === t.debt && !x.pay);
    sheet(`<h3>${esc(t.note)}</h3><div class="card">${txRow(t).replace(`data-tx="${t.id}"`, "disabled")}</div><button class="btn" id="open">Ver ${word}</button><button class="btn del" id="rm">Eliminar movimiento</button>`);
    $("#open").onclick = () => actions.debtView(t.debt);
    $("#rm").onclick = () => {
      if (!confirm(whole ? `Es el movimiento inicial: se borrará ${loan ? "todo el préstamo" : "toda la deuda"} con sus abonos. ¿Continuar?` : "¿Eliminar este movimiento?")) return;
      if (whole) { S.debts = S.debts.filter((d) => d.id !== t.debt); S.tx = S.tx.filter((x) => x.debt !== t.debt); }
      else { if (!t.pay) debtRec(t.debt).amount -= t.amount; S.tx = S.tx.filter((x) => x.id !== id); }
      save(); close(); render(true); toast("Eliminado ✓");
    };
  },
  completed() {
    const goals = S.goals.filter((g) => saved(g) >= g.target), done = allDebts().filter((x) => !debtInfo(x).left);
    const part = (t, html) => `<h2>${t}</h2>${html || `<div class="card"><div class="empty">Ninguno aún</div></div>`}`;
    sheet(`${topbar("Metas completas")}${part("Ahorros", goals.map(goalCard).join(""))}${part("Préstamos", done.filter((x) => x.kind === "loan").map(debtCard).join(""))}${part("Deudas", done.filter((x) => x.kind === "debt").map(debtCard).join(""))}`, true);
    $("#back").onclick = close;
  },
  notices() {
    sheet(`<h3>Notificaciones</h3><div class="card">${alerts().map((a) => `<p>${esc(a[1])}</p>`).join("") || "<p class='mut'>Sin avisos</p>"}</div>${lbl("Avisar si un gasto supera")}${moneyInput("lim", S.limit)}<button class="btn" id="ok">Guardar límite</button><button class="btn alt" id="perm">Activar notificaciones</button><button class="btn alt" id="cal">Recordatorio 6 p. m. en mi calendario</button>`);
    $("#ok").onclick = () => { S.limit = num("lim"); save(); toast("Límite guardado"); };
    $("#perm").onclick = async () => toast((await window.Notification?.requestPermission()) === "granted" ? "Activadas" : "Tu navegador no las permitió");
    $("#cal").onclick = calendarReminder;
  },
  privacy() {
    const list = JSON.parse(localStorage.getItem("finora-copias") || "[]"), at = Number(localStorage.getItem("finora-sync")), c = JSON.parse(localStorage.getItem("finora-conflictos") || "null"), cloud = window.Nube?.label(), when = (n) => new Date(n).toLocaleString("es-CO");
    sheet(`<h3>Privacidad y seguridad</h3><div class="card">${syncLine()}<p class="mut">Última sincronización: ${cloud && at ? when(at) : "nunca"}<br>Cambios pendientes: ${window.Nube?.pending?.() || 0}<br>Conflictos: ${c ? `${c.n} el ${when(c.at)} (se conservó lo de este teléfono)` : "ninguno"}</p></div>
      ${lbl("Copias automáticas en este teléfono (sin fotos)")}${list.map((b, i) => `<button class="btn alt" data-copy="${i}">Restaurar ${b.d}</button>`).join("") || "<p class='mut'>Aún no hay</p>"}<button class="btn" data-act="export">Guardar copia en un archivo</button><button class="btn alt" data-act="import">Restaurar desde archivo</button>${cloud ? "" : `<button class="btn alt" id="in">Iniciar sesión o registrarme</button>`}`);
    $$("#sheetBody [data-copy]").forEach((b) => (b.onclick = () => {
      const copy = list[b.dataset.copy];
      if (!confirm(`¿Volver a la copia del ${copy.d}? Se reemplazan los datos actuales, también en la nube.`)) return;
      const photos = Object.fromEntries(S.goals.map((g) => [g.id, g.photo]));
      S.debts.forEach((x) => (photos[x.id] = x.photo)); S = migrate(JSON.parse(copy.data)); S.debts.forEach((x) => (x.photo = photos[x.id] || "")); S.goals.forEach((g) => (g.photo = photos[g.id] || "")); save(); close(); render(true);
    }));
    if ($("#in")) $("#in").onclick = () => { localStorage.removeItem("finora-invitado"); location.reload(); };
  },
});
MENU.unshift(["completed", "piggy", "Metas completas"], ["notices", "cash", "Notificaciones"], ["privacy", "user", "Privacidad y seguridad"]);
checkAlerts(); render(true);
