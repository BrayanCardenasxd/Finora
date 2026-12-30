"use strict";
/* ================= Informe financiero =================
   Todo se calcula y se dibuja en el teléfono. Este módulo solo LEE los datos. */
const rep = { kind: "month", offset: 0, from: "", to: "" };
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const SPAN = { month: 1, quarter: 3, semester: 6, year: 12 };
const SECTIONS = ["Resumen ejecutivo", "Análisis de ingresos", "Análisis de egresos", "Comportamiento financiero", "Ahorro y objetivos",
  "Presupuestos", "Distribución del dinero", "Indicadores financieros", "Hallazgos y recomendaciones", "Anexo estadístico"];
const NA = "No disponible";
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const longDate = (s) => nice(day(s), { day: "numeric", month: "short", year: "numeric" });
const amt = (t) => Number(t.amount) || 0;
const total = (list, type) => list.reduce((n, t) => n + (t.type === type ? amt(t) : 0), 0);
const flowTotal = (list, type) => list.reduce((n, t) => n + (flow(t) === type ? amt(t) : 0), 0);
const pc = (v) => (v === null ? NA : `${v.toLocaleString("es-CO", { maximumFractionDigits: 1 })}%`);
const ratio = (a, b) => (b ? (a / b) * 100 : null);
const variation = (now, before) => (before ? ((now - before) / Math.abs(before)) * 100 : null);
const signedPc = (v) => (v === null ? NA : (v > 0 ? "+" : "") + pc(v));

function periodBounds(kind, offset, todayStr) {
  if (kind === "custom") {
    const [from, to] = [rep.from, rep.to].sort();
    const len = daysBetween(from, to) + 1;
    return { from, to, prevFrom: iso(addDays(day(from), -len)), prevTo: iso(addDays(day(from), -1)),
      label: `${longDate(from)} - ${longDate(to)}`, file: `${from}_a_${to}` };
  }
  const n = day(todayStr), span = SPAN[kind], first = Math.floor(n.getMonth() / span) * span + offset * span;
  const a = new Date(n.getFullYear(), first, 1), b = new Date(n.getFullYear(), first + span, 0);
  const y = a.getFullYear(), k = Math.floor(a.getMonth() / span) + 1;
  const label = kind === "month" ? `${MONTHS[a.getMonth()]} ${y}` : kind === "quarter" ? `Trimestre ${k} de ${y}` : kind === "semester" ? `Semestre ${k} de ${y}` : `Año ${y}`;
  const file = kind === "month" ? `${MONTHS[a.getMonth()]}_${y}` : kind === "quarter" ? `Trimestre_${k}_${y}` : kind === "semester" ? `Semestre_${k}_${y}` : String(y);
  return { from: iso(a), to: iso(b), label, file, prevFrom: iso(new Date(y, a.getMonth() - span, 1)), prevTo: iso(new Date(y, a.getMonth(), 0)) };
}

// Saldo de una cuenta al final de una fecha.
const balanceAt = (a, date) => S.tx.reduce((n, t) => {
  if (t.date > date) return n;
  if (t.type === "transfer") return n + (t.to === a.id ? amt(t) : 0) - (t.account === a.id ? amt(t) : 0);
  return t.account !== a.id ? n : n + (["income", "unsave", "din"].includes(t.type) ? amt(t) : -amt(t));
}, Number(a.initial) || 0);

function makeBuckets(from, to) {
  if (from > to) return [];
  const len = daysBetween(from, to) + 1, out = [];
  const push = (a, b, label) => out.push({ from: a, to: b > to ? to : b, label, full: b <= to });
  if (len <= 14) for (let d = day(from); iso(d) <= to; d = addDays(d, 1)) push(iso(d), iso(d), nice(d));
  else if (len <= 45) for (let d = day(from); iso(d) <= to; d = addDays(d, 7)) push(iso(d), iso(addDays(d, 6)), nice(d));
  else {
    const months = (day(to).getFullYear() - day(from).getFullYear()) * 12 + day(to).getMonth() - day(from).getMonth() + 1;
    const step = months > 36 ? 12 : 1;
    for (let d = day(from); iso(d) <= to; ) {
      const next = step === 12 ? new Date(d.getFullYear() + 1, 0, 1) : new Date(d.getFullYear(), d.getMonth() + 1, 1);
      push(iso(d), iso(addDays(next, -1)), step === 12 ? String(d.getFullYear()) : `${MONTHS[d.getMonth()].slice(0, 3)} ${String(d.getFullYear()).slice(2)}`);
      d = next;
    }
  }
  return out;
}

function buildReport(todayStr = today()) {
  const P = periodBounds(rep.kind, rep.offset, todayStr);
  const list = S.tx.filter((t) => t.date >= P.from && t.date <= P.to);
  const partial = P.to > todayStr;
  // Último día con información posible dentro del período.
  let cut = P.to;
  if (partial) cut = list.reduce((m, t) => (t.date > m ? t.date : m), todayStr < P.from ? P.from : todayStr);
  // Un período en curso se compara con los mismos días del anterior.
  let prevTo = P.prevTo;
  if (partial) { const x = iso(addDays(day(P.prevFrom), daysBetween(P.from, cut))); if (x < prevTo) prevTo = x; }
  const prev = S.tx.filter((t) => t.date >= P.prevFrom && t.date <= prevTo);
  const firstDate = S.tx.reduce((m, t) => (!m || t.date < m ? t.date : m), "");
  const flows = (l) => { const i = flowTotal(l, "income"), e = flowTotal(l, "expense"); return { i, e, n: i - e }; };
  const now = flows(list), before = flows(prev);
  const hasPrev = prev.some((t) => flow(t) === "income" || flow(t) === "expense");

  const groups = (type) => {
    const sumBy = (l) => l.filter((t) => flow(t) === type).reduce((o, t) => { const k = kcat(t) || ""; (o[k] ||= { v: 0, n: 0, rec: 0 }); o[k].v += amt(t); o[k].n++; if (t.source === "Habitual") o[k].rec += amt(t); return o; }, {});
    const a = sumBy(list), b = sumBy(prev), all = Object.values(a).reduce((n, x) => n + x.v, 0);
    const rows = Object.entries(a).sort((x, y) => y[1].v - x[1].v).map(([id, x]) => ({ id, name: cat(id).name, v: x.v, n: x.n, share: ratio(x.v, all), prev: b[id]?.v || 0 }));
    const gone = Object.entries(b).filter(([id]) => !a[id]).map(([id, x]) => ({ id, name: cat(id).name, v: 0, prev: x.v }));
    return { rows, gone, recurring: rows.reduce((n, r) => n + (a[r.id].rec), 0) };
  };
  const inc = groups("income"), exp = groups("expense");

  const buckets = makeBuckets(P.from, cut);
  let run = 0;
  buckets.forEach((b) => { const f = flows(list.filter((t) => t.date >= b.from && t.date <= b.to)); Object.assign(b, f); run += f.n; b.acc = run; b.count = list.filter((t) => t.date >= b.from && t.date <= b.to).length; });

  // Ahorro hacia metas (no es ingreso ni gasto).
  const saves = total(list, "save"), unsaves = total(list, "unsave");
  const goals = S.goals.map((g) => {
    const mine = (l) => l.filter((t) => t.goal === g.id);
    const upTo = mine(S.tx.filter((t) => t.date <= cut));
    const have = (Number(g.base) || 0) + total(upTo, "save") - total(upTo, "unsave");
    return { name: g.name, target: Number(g.target) || 0, have, in: total(mine(list), "save"), out: total(mine(list), "unsave"), pct: ratio(have, Number(g.target) || 0) };
  });

  // Presupuestos: son mensuales, así que solo se evalúan períodos de meses completos.
  const wholeMonths = day(P.from).getDate() === 1 && iso(addDays(day(P.to), 1)).endsWith("-01");
  const nMonths = (day(P.to).getFullYear() - day(P.from).getFullYear()) * 12 + day(P.to).getMonth() - day(P.from).getMonth() + 1;
  const budgets = !wholeMonths || !list.length ? [] : Object.entries(S.budgets).filter(([, v]) => v > 0).map(([id, v]) => {
    const limit = v * nMonths, used = exp.rows.find((r) => r.id === id)?.v || 0;
    return { name: cat(id).name, limit, used, left: limit - used, pct: ratio(used, limit) };
  }).sort((a, b) => b.pct - a.pct);
  const budgetTotal = budgets.reduce((n, b) => n + b.limit, 0), budgetUsed = budgets.reduce((n, b) => n + b.used, 0);

  const accounts = S.accounts.map((a) => ({ name: a.name, cash: a.id === "efectivo", v: balanceAt(a, cut) }));
  const positive = accounts.reduce((n, a) => n + Math.max(0, a.v), 0);
  accounts.forEach((a) => (a.share = a.v >= 0 ? ratio(a.v, positive) : null));
  const transfers = list.filter((t) => t.type === "transfer");

  const R = { ...P, kind: rep.kind, partial, cut, prevTo, today: todayStr, holder: S.name || "No registrado", currency: S.currency,
    now, before, hasPrev, prevIncomplete: hasPrev && firstDate > P.prevFrom, count: list.length, inc, exp, buckets, saves, unsaves, goals,
    wholeMonths, nMonths, budgets, budgetTotal, budgetUsed, accounts, transfers,
    savingRate: ratio(now.n, now.i), expenseRatio: ratio(now.e, now.i), budgetRate: ratio(budgetUsed, budgetTotal),
    varI: hasPrev ? variation(now.i, before.i) : null, varE: hasPrev ? variation(now.e, before.e) : null,
    moves: [...list].sort(newest).reverse() };
  R.summary = interpret(R);
  Object.assign(R, findings(R));
  return R;
}

function interpret(R) {
  const { i, e, n } = R.now;
  if (!i && !e) return R.count ? "No hay ingresos ni egresos en el período; solo movimientos internos (transferencias o ahorro)." : "No se registran movimientos en el período, por lo que no hay resultados que interpretar.";
  let s = !i ? `Se registran egresos por ${fmt(e)} y ningún ingreso.` : n >= 0
    ? `Los ingresos (${fmt(i)}) cubrieron los egresos (${fmt(e)}), con un balance de ${fmt(n)}, equivalente al ${pc(R.savingRate)} de los ingresos.`
    : `Los egresos (${fmt(e)}) superaron a los ingresos (${fmt(i)}) en ${fmt(-n)}.`;
  if (R.varE !== null) s += ` Frente al período anterior, los egresos ${R.varE > 0 ? "aumentaron" : R.varE < 0 ? "disminuyeron" : "no variaron"}${R.varE ? " " + pc(Math.abs(R.varE)) : ""}.`;
  return s;
}

function findings(R) {
  const found = [], advice = [], top = R.exp.rows[0];
  if (top) {
    found.push(`La categoría con mayor participación en los egresos fue ${top.name}: ${fmt(top.v)} (${pc(top.share)}).`);
    if (top.share >= 30 && R.exp.rows.length > 1) advice.push(`Revisar ${top.name}: concentra ${pc(top.share)} de los egresos. Reducirla 10% equivaldría a ${fmt(top.v * 0.1)}.`);
  }
  if (R.varE !== null && R.varE !== 0) found.push(`Los egresos ${R.varE > 0 ? "aumentaron" : "disminuyeron"} ${pc(Math.abs(R.varE))} frente al período anterior (${fmt(R.before.e)} a ${fmt(R.now.e)}).`);
  const jumps = R.hasPrev ? R.exp.rows.filter((r) => r.prev && r.share >= 5 && variation(r.v, r.prev) >= 25).slice(0, 3) : [];
  jumps.forEach((r) => found.push(`Variación destacada: ${r.name} subió ${pc(variation(r.v, r.prev))} (${fmt(r.prev)} a ${fmt(r.v)}).`));
  if (jumps.length) advice.push(`Verificar si el aumento en ${jumps[0].name} (${fmt(jumps[0].v - jumps[0].prev)}) fue puntual o se está repitiendo.`);
  if (R.now.i && R.now.n < 0) advice.push(`El período cerró con un faltante de ${fmt(-R.now.n)}. Priorizar los gastos indispensables hasta equilibrar ingresos y egresos.`);
  if (R.budgets.length) {
    const over = R.budgets.filter((b) => b.used > b.limit);
    found.push(over.length ? `${over.length} de ${R.budgets.length} presupuestos fueron superados.` : `Los ${R.budgets.length} presupuestos se mantienen dentro del límite.`);
    over.slice(0, 2).forEach((b) => advice.push(`Ajustar ${b.name}: superó su presupuesto en ${fmt(b.used - b.limit)} (${pc(b.pct)} ejecutado).`));
  } else if (R.wholeMonths && top && !Object.keys(S.budgets).length) advice.push(`No hay presupuestos definidos. Fijar uno para ${top.name} permitiría controlar ${pc(top.share)} de los egresos.`);
  if (R.goals.length) {
    const done = R.goals.filter((g) => g.target && g.have >= g.target).length;
    found.push(`Metas de ahorro: ${done} cumplidas y ${R.goals.length - done} en progreso. Aporte neto del período: ${fmt(R.saves - R.unsaves)}.`);
    if (!R.saves && R.now.n > 0 && done < R.goals.length) advice.push(`No hubo aportes a metas y el balance fue positivo (${fmt(R.now.n)}). Podría destinarse una parte a una meta activa.`);
  } else if (R.now.n > 0) advice.push(`Con un balance positivo de ${fmt(R.now.n)}, crear una meta de ahorro ayudaría a separar ese dinero.`);
  const done = R.buckets.filter((b) => b.full && b.to <= R.today);
  if (done.length >= 3) {
    const half = Math.floor(done.length / 2), avg = (l) => l.reduce((n, b) => n + b.e, 0) / l.length;
    const v = variation(avg(done.slice(-half)), avg(done.slice(0, half)));
    if (v !== null) found.push(Math.abs(v) < 10 ? "Tendencia: el nivel de egresos se mantuvo estable a lo largo del período." : `Tendencia: el promedio de egresos ${v > 0 ? "creció" : "bajó"} ${pc(Math.abs(v))} entre el inicio y el final del período.`);
  }
  if (!found.length) found.push("No hay datos suficientes para generar hallazgos en este período.");
  if (!advice.length) advice.push("Con los datos disponibles no se identifican acciones específicas. Mantener el registro constante de los movimientos.");
  return { found, advice };
}

/* ---------- Pantalla de vista previa ---------- */
let pdfReady = null;
function reportSheet() {
  pdfReady = null;
  const custom = rep.kind === "custom", R = buildReport();
  const open = document.body.classList.contains("open") && $("#rpdf"), y = $("#sheetBody").scrollTop;
  const kpi = (label, value, cls, note) => `<div><small>${label}</small><b class="${cls}">${value}</b>${note ? `<small>${note}</small>` : ""}</div>`;
  const vs = (v) => (v === null ? "Sin comparación" : `${signedPc(v)} vs. anterior`);
  sheet(`${topbar("Informe financiero")}
    ${seg("runit", [["month", "Mensual"], ["quarter", "Trim."], ["semester", "Semes."], ["year", "Anual"], ["custom", "Período"]], rep.kind)}
    ${custom ? `<div class="two"><div>${lbl("Desde")}<input type="date" class="field" data-rdate="from" value="${rep.from}"></div><div>${lbl("Hasta")}<input type="date" class="field" data-rdate="to" value="${rep.to}"></div></div>`
      : `<div class="period"><button type="button" id="rprev" aria-label="Anterior">‹</button><span>${R.label}</span><button type="button" id="rnext" aria-label="Siguiente" ${rep.offset >= 0 ? 'style="opacity:.2"' : ""}>›</button></div>`}
    <div class="kpis">${kpi("Ingresos", fmt(R.now.i), "in", vs(R.varI))}${kpi("Egresos", fmt(R.now.e), "out", vs(R.varE))}${kpi("Balance neto", fmt(R.now.n), "", "")}${kpi("Tasa de ahorro", pc(R.savingRate), "", "")}${kpi("Movimientos", R.count, "", "")}${kpi("Ahorro a metas", fmt(R.saves - R.unsaves), "", "")}</div>
    <p class="card mut">${esc(R.summary)}</p>
    <p class="lbl">El PDF incluye portada y:</p><ol class="secs">${SECTIONS.map((s) => `<li>${s}</li>`).join("")}</ol>
    <div id="ractions" class="stickbox"><button type="button" class="btn" id="rpdf">Generar informe PDF</button></div>`, true);
  if (open) $("#sheetBody").scrollTop = y;
  $("#back").onclick = close;
  if (!custom) {
    $("#rprev").onclick = () => { rep.offset--; reportSheet(); };
    $("#rnext").onclick = () => { if (rep.offset < 0) { rep.offset++; reportSheet(); } };
  }
  $$("[data-rdate]").forEach((el) => (el.onchange = () => { if (el.value) { rep[el.dataset.rdate] = el.value; reportSheet(); } }));
  $("#rpdf").onclick = () => generate(R);
}

function generate(R) {
  const box = $("#ractions");
  box.innerHTML = `<button type="button" class="btn busy" disabled><span class="spin"></span>Generando…</button>`;
  // Un instante para que se vea el estado de carga antes de calcular.
  setTimeout(() => {
    if (!box.isConnected) return;
    try {
      pdfReady = new File([reportPdf(R)], `FINORA_Informe_Financiero_${R.file}.pdf`, { type: "application/pdf" });
    } catch (err) {
      console.error(err);
      box.innerHTML = `<p class="out center">No se pudo generar el informe.</p><button type="button" class="btn" id="rpdf">Intentar de nuevo</button>`;
      $("#rpdf").onclick = () => generate(R);
      return;
    }
    const share = navigator.canShare?.({ files: [pdfReady] });
    box.innerHTML = `<p class="center mut">Informe listo: ${esc(pdfReady.name)}</p><button type="button" class="btn" id="rsave">Descargar</button>${share ? '<button type="button" class="btn alt" id="rshare">Compartir</button>' : ""}`;
    $("#rsave").onclick = () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(pdfReady); a.download = pdfReady.name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    if (share) $("#rshare").onclick = () => navigator.share({ files: [pdfReady] }).catch((e) => { if (e.name !== "AbortError") toast("No se pudo compartir. Usa Descargar."); });
  }, 60);
}

/* ---------- Motor de PDF (A4, Helvetica, todo vectorial) ---------- */
const WIDTHS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const INK = "#1f2a27", GREY = "#6b7773", EM = "#0f7a55", SOFT = "#e7f2ec", RED = "#a8433c", RULE = "#dbe2df", ZEBRA = "#f5f7f6";
const SHADES = ["#0b4f39", "#0f7a55", "#3a9c78", "#73bda0", "#aad8c5", "#3c4a46", "#7a8782", "#c3ccc8"];
function pdfDoc() {
  const pages = [];
  let out;
  // WinAnsi: tildes, eñes y símbolos de moneda (incluido el euro).
  const clean = (s) => String(s ?? "").replace(/[\u00a0\u202f]/g, " ").replace(/→/g, ">").replace(/[–—]/g, "-").replace(/−/g, "-").replace(/€/g, "\x01").replace(/[^\x01\x20-\x7e\xa1-\xff]/g, "").replace(/\x01/g, "\x80");
  const width = (s, size, bold) => [...clean(s)].reduce((n, ch) => n + (WIDTHS[ch.normalize("NFD").charCodeAt(0) - 32] || 556), 0) * (size / 1000) * (bold ? 1.06 : 1);
  const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  const f = (n) => n.toFixed(2), Y = (y) => f(842 - y);
  const d = {
    width,
    page() { out = []; pages.push(out); },
    use(i) { out = pages[i]; },
    get count() { return pages.length; },
    text(x, y, s, { size = 10, bold = false, color = INK, align = "left", max = 0 } = {}) {
      let t = clean(s);
      if (max && width(t, size, bold) > max) { while (t && width(t + "...", size, bold) > max) t = t.slice(0, -1); t += "..."; }
      if (align === "right") x -= width(t, size, bold); else if (align === "center") x -= width(t, size, bold) / 2;
      out.push(`BT /${bold ? "B" : "R"} ${size} Tf ${rgb(color)} rg ${f(x)} ${Y(y)} Td (${t.replace(/[\\()]/g, "\\$&")}) Tj ET`);
    },
    wrap(s, max, size) {
      const lines = [""];
      clean(s).split(" ").forEach((w) => { const t = lines.at(-1) ? lines.at(-1) + " " + w : w; if (width(t, size) > max && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
      return lines;
    },
    rect(x, y, w, h, color) { if (w > 0 && h > 0) out.push(`${rgb(color)} rg ${f(x)} ${f(842 - y - h)} ${f(w)} ${f(h)} re f`); },
    round(x, y, w, h, r, color) {
      r = Math.min(r, w / 2, h / 2);
      const k = r * 0.4477, x2 = x + w, y2 = y + h;
      out.push(`${rgb(color)} rg ${f(x + r)} ${Y(y)} m ${f(x2 - r)} ${Y(y)} l ${f(x2 - k)} ${Y(y)} ${f(x2)} ${Y(y + k)} ${f(x2)} ${Y(y + r)} c ${f(x2)} ${Y(y2 - r)} l ${f(x2)} ${Y(y2 - k)} ${f(x2 - k)} ${Y(y2)} ${f(x2 - r)} ${Y(y2)} c ${f(x + r)} ${Y(y2)} l ${f(x + k)} ${Y(y2)} ${f(x)} ${Y(y2 - k)} ${f(x)} ${Y(y2 - r)} c ${f(x)} ${Y(y + r)} l ${f(x)} ${Y(y + k)} ${f(x + k)} ${Y(y)} ${f(x + r)} ${Y(y)} c f`);
    },
    poly(points, color) { out.push(`${rgb(color)} rg ` + points.map(([x, y], i) => `${f(x)} ${Y(y)} ${i ? "l" : "m"}`).join(" ") + " h f"); },
    line(points, color, w = 0.6) { out.push(`${rgb(color)} RG ${w} w 1 J 1 j ` + points.map(([x, y], i) => `${f(x)} ${Y(y)} ${i ? "l" : "m"}`).join(" ") + " S"); },
    logo(x, y, s) { // cartera de Finora
      const k = s / 100;
      d.round(x, y, s, s, 22 * k, "#073a2c");
      d.poly([[x + 21 * k, y + 40 * k], [x + 66 * k, y + 21 * k], [x + 73 * k, y + 40 * k]], "#4fd39c");
      d.poly([[x + 31 * k, y + 40 * k], [x + 76 * k, y + 29 * k], [x + 80 * k, y + 40 * k]], "#2a9e73");
      d.round(x + 20 * k, y + 37 * k, 62 * k, 41 * k, 10 * k, "#f8f4ee");
      d.round(x + 61 * k, y + 50 * k, 26 * k, 15 * k, 7 * k, "#073a2c");
      d.round(x + 64 * k, y + 52.5 * k, 22 * k, 10 * k, 5 * k, "#f8f4ee");
      d.round(x + 67 * k, y + 55.5 * k, 4 * k, 4 * k, 2 * k, "#073a2c");
    },
    build() {
      const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
      const kids = pages.map((p) => {
        const body = p.join("\n"), n = objs.length + 1;
        objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${n + 1} 0 R >>`, `<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
        return `${n} 0 R`;
      });
      objs[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`;
      let pdf = "%PDF-1.4\n";
      const at = objs.map((o, i) => { const pos = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos; });
      const xref = pdf.length;
      pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
      return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
    },
  };
  return d;
}

/* ---------- Composición del documento ---------- */
function reportPdf(R) {
  const d = pdfDoc(), L = 48, Rt = 547, W = Rt - L, BOTTOM = 778;
  let y = 0;
  const newPage = () => { d.page(); y = 78; };
  const need = (h) => { if (y + h > BOTTOM) { newPage(); return true; } return false; };
  // El título reserva espacio para su primer bloque, así nunca queda solo.
  const section = (n, title, first = 90) => {
    y += 14; need(46 + first);
    d.text(L, y + 10, n, { size: 11, bold: true, color: EM });
    d.text(L + 24, y + 10, title.toUpperCase(), { size: 13, bold: true });
    d.line([[L, y + 20], [Rt, y + 20]], EM, 1);
    y += 40;
  };
  const sub = (t, first = 62) => { y += 5; need(24 + first); d.text(L, y + 4, t, { size: 10.5, bold: true }); y += 18; };
  const para = (t, { size = 9.5, color = INK, gap = 8, x = L, w = W } = {}) => {
    const lines = d.wrap(t, w, size);
    need(lines.length * size * 1.45);
    lines.forEach((s) => { d.text(x, y + size * 0.7, s, { size, color }); y += size * 1.45; });
    y += gap;
  };
  const bullets = (items) => items.forEach((t) => { need(d.wrap(t, W - 14, 9.5).length * 14); d.round(L + 1, y + 2, 4, 4, 2, EM); para(t, { x: L + 14, w: W - 14, gap: 5 }); });
  // cols: [título, ancho, alineación]
  const table = (cols, rows, { colors = [], boldLast = false } = {}) => {
    const rowH = 17;
    const head = () => {
      d.rect(L, y, W, rowH + 1, SOFT);
      let x = L;
      cols.forEach(([t, w, a]) => { d.text(a === "right" ? x + w - 6 : x + 6, y + 12, t, { size: 8, bold: true, color: EM, align: a }); x += w; });
      y += rowH + 1;
    };
    need(rowH * Math.min(rows.length + 1, 3) + 4);
    head();
    rows.forEach((row, r) => {
      if (need(rowH)) head();
      if (r % 2) d.rect(L, y, W, rowH, ZEBRA);
      let x = L;
      cols.forEach(([, w, a], c) => {
        d.text(a === "right" ? x + w - 6 : x + 6, y + 11.5, row[c], { size: 8.5, align: a, max: w - 10, color: colors[r]?.[c] || INK, bold: boldLast && r === rows.length - 1 });
        x += w;
      });
      y += rowH;
      d.line([[L, y], [Rt, y]], RULE, 0.4);
    });
    y += 12;
  };
  const stats = (items) => {
    need(56);
    const w = (W - (items.length - 1) * 6) / items.length;
    items.forEach(([label, value, color = INK], i) => {
      const x = L + i * (w + 6);
      d.rect(x, y, w, 48, ZEBRA); d.rect(x, y, 2, 48, EM);
      d.text(x + 10, y + 17, label, { size: 8, color: GREY, max: w - 14 });
      let size = 14;
      while (size > 7 && d.width(value, size, true) > w - 16) size -= 0.5;
      d.text(x + 10, y + 37, value, { size, bold: true, color });
    });
    y += 60;
  };

  /* Gráficos */
  const figure = (title, h) => { need(h + 30); d.text(L, y + 8, title, { size: 10.5, bold: true }); y += 24; };
  const legend = (items) => { let x = Rt; [...items].reverse().forEach(([t, c]) => { x -= d.width(t, 8); d.text(x, y - 15, t, { size: 8, color: GREY }); d.rect(x - 10, y - 21, 6, 6, c); x -= 22; }); };
  const scale = (min, max) => {
    if (max === min) max = min + 1;
    const raw = (max - min) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((k) => k * mag >= raw) * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    return { lo, hi, ticks: Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step) };
  };
  const axisNum = (v) => (v < 0 ? "-" : "") + axis(Math.abs(v));
  const xLabels = (labels, x0, step, base) => {
    const every = Math.ceil(labels.length / 12);
    labels.forEach((t, i) => { if (i % every === 0) d.text(x0 + step * i + step / 2, base + 13, t, { size: 7.5, color: GREY, align: "center" }); });
  };
  const columns = (title, labels, series) => {
    figure(title, 160);
    legend(series.map((s) => [s.name, s.color]));
    const x0 = L + 52, w = Rt - x0, H = 130, top = y, S_ = scale(0, Math.max(...series.flatMap((s) => s.values)));
    const py = (v) => top + H - ((v - S_.lo) / (S_.hi - S_.lo)) * H;
    S_.ticks.forEach((v) => { d.line([[x0, py(v)], [Rt, py(v)]], RULE, 0.5); d.text(x0 - 6, py(v) + 3, axisNum(v), { size: 7.5, color: GREY, align: "right" }); });
    const step = w / labels.length, bw = Math.min(22, (step * 0.7) / series.length);
    labels.forEach((_, i) => series.forEach((s, k) => d.rect(x0 + step * i + (step - bw * series.length) / 2 + bw * k + 0.5, py(s.values[i]), bw - 1, top + H - py(s.values[i]), s.color)));
    xLabels(labels, x0, step, top + H);
    y = top + H + 30;
  };
  const lineChart = (title, labels, values) => {
    figure(title, 150);
    const x0 = L + 52, H = 120, top = y, S_ = scale(Math.min(0, ...values), Math.max(0, ...values));
    const py = (v) => top + H - ((v - S_.lo) / (S_.hi - S_.lo)) * H;
    const step = (Rt - x0) / values.length, px = (i) => x0 + step * i + step / 2;
    S_.ticks.forEach((v) => { d.line([[x0, py(v)], [Rt, py(v)]], v === 0 ? GREY : RULE, 0.5); d.text(x0 - 6, py(v) + 3, axisNum(v), { size: 7.5, color: GREY, align: "right" }); });
    d.line(values.map((v, i) => [px(i), py(v)]), EM, 1.8);
    values.forEach((v, i) => d.round(px(i) - 2.5, py(v) - 2.5, 5, 5, 2.5, v < 0 ? RED : EM));
    xLabels(labels, x0, step, top + H);
    y = top + H + 30;
  };
  const top7 = (rows) => (rows.length <= 8 ? rows : [...rows.slice(0, 7), { name: `Otras (${rows.length - 7})`, v: rows.slice(7).reduce((n, r) => n + r.v, 0), share: rows.slice(7).reduce((n, r) => n + r.share, 0) }]);
  const donut = (title, rows, sum) => {
    const items = top7(rows);
    figure(title, 150);
    const cx = L + 80, cy = y + 70, r1 = 68, r0 = 42;
    let a = -Math.PI / 2;
    items.forEach((r, i) => {
      const b = a + (r.v / sum) * Math.PI * 2, n = Math.max(2, Math.ceil((b - a) / 0.04));
      const arc = (rad, from, to) => Array.from({ length: n + 1 }, (_, k) => { const t = from + ((to - from) * k) / n; return [cx + rad * Math.cos(t), cy + rad * Math.sin(t)]; });
      d.poly([...arc(r1, a, b), ...arc(r0, b, a)], SHADES[i]);
      if (items.length > 1) d.line([[cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]], "#ffffff", 1.2);
      a = b;
    });
    d.text(cx, cy - 2, "Egresos", { size: 8, color: GREY, align: "center" });
    d.text(cx, cy + 11, short(sum), { size: 12, bold: true, align: "center" });
    items.forEach((r, i) => {
      const ly = y + 14 + i * 17;
      d.rect(L + 180, ly - 7, 8, 8, SHADES[i]);
      d.text(L + 195, ly, r.name, { size: 9, max: 150 });
      d.text(Rt - 80, ly, pc(r.share), { size: 9, align: "right", color: GREY });
      d.text(Rt, ly, fmt(r.v), { size: 9, align: "right", bold: true });
    });
    y += 160;
  };
  const hbars = (title, rows) => {
    const items = rows.slice(0, 6);
    figure(title, items.length * 20);
    const max = items[0].v;
    items.forEach((r) => {
      d.text(L, y + 9, r.name, { size: 9, max: 125 });
      d.rect(L + 135, y + 1, Math.max(1, (r.v / max) * 270), 11, EM);
      d.text(Rt, y + 9, fmt(r.v), { size: 9, align: "right" });
      y += 20;
    });
    y += 10;
  };
  const progress = (title, goals) => {
    need(34 + 32); d.text(L, y + 8, title, { size: 10.5, bold: true }); y += 24;
    goals.forEach((g) => {
      need(32);
      d.text(L, y + 7, g.name, { size: 9, bold: true, max: 230 });
      d.text(Rt, y + 7, `${fmt(g.have)} de ${fmt(g.target)}  |  ${pc(g.pct)}`, { size: 9, align: "right", color: GREY });
      d.round(L, y + 13, W, 9, 4.5, "#e3e9e6");
      if (g.have > 0 && g.target) d.round(L, y + 13, Math.max(9, W * Math.min(1, g.have / g.target)), 9, 4.5, EM);
      y += 32;
    });
    y += 6;
  };
  const budgetChart = (title, rows) => {
    need(34 + 30); d.text(L, y + 8, title, { size: 10.5, bold: true }); y += 24;
    legend([["Presupuestado", "#c9d3cf"], ["Ejecutado", EM], ["Excedido", RED]]);
    const max = Math.max(...rows.map((b) => Math.max(b.limit, b.used)));
    rows.forEach((b) => {
      need(30);
      d.text(L, y + 14, b.name, { size: 9, max: 125 });
      d.rect(L + 135, y + 2, (b.limit / max) * 270, 9, "#c9d3cf");
      d.rect(L + 135, y + 13, (b.used / max) * 270, 9, b.used > b.limit ? RED : EM);
      d.text(Rt, y + 14, pc(b.pct), { size: 9, align: "right", color: b.used > b.limit ? RED : INK });
      y += 30;
    });
    y += 6;
  };

  const flowColor = (v) => (v < 0 ? RED : EM);
  const catRows = (g) => [...g.rows, ...g.gone].map((r) => [r.name, fmt(r.v), r.v ? pc(r.share) : "-", R.hasPrev ? fmt(r.prev) : "-", R.hasPrev ? signedPc(variation(r.v, r.prev)) : NA]);
  const catCols = [["Categoría", 165, "left"], ["Valor", 95, "right"], ["Participación", 70, "right"], ["Anterior", 95, "right"], ["Variación", 74, "right"]];
  const bucketName = R.buckets.length && R.buckets[0].from === R.buckets[0].to ? "Día" : /^\d{4}$/.test(R.buckets[0]?.label) ? "Año" : daysBetween(R.from, R.cut) < 45 ? "Semana" : "Mes";
  const anyFlow = R.now.i || R.now.e;

  /* PORTADA */
  d.page();
  d.rect(0, 0, 595, 842, "#fbfcfb");
  d.rect(0, 0, 595, 12, EM);
  d.logo(L, 80, 58);
  d.text(L + 74, 118, "FINORA", { size: 26, bold: true });
  d.text(L, 300, "Informe de gestión", { size: 36, bold: true });
  d.text(L, 342, "financiera", { size: 36, bold: true });
  d.rect(L, 368, 60, 4, EM);
  d.text(L, 402, R.label, { size: 16, color: EM });
  [["Titular", R.holder], ["Período analizado", `${longDate(R.from)} al ${longDate(R.to)}${R.partial ? " (en curso)" : ""}`], ["Fecha de generación", `${longDate(R.today)}, ${hour(nowTime())}`], ["Moneda", `${R.currency} - ${CURRENCIES[R.currency]?.[2] || ""}`]].forEach(([k, v], i) => {
    const cy = 540 + i * 36;
    d.line([[L, cy - 18], [Rt, cy - 18]], RULE, 0.6);
    d.text(L, cy, k, { size: 9, color: GREY }); d.text(L + 140, cy, v, { size: 11, max: 355 });
  });
  d.rect(L, 750, W, 40, SOFT);
  d.text(L + 14, 767, "DOCUMENTO CONFIDENCIAL", { size: 9, bold: true, color: EM });
  d.text(L + 14, 781, "Contiene información financiera personal. Compártelo solo con quien corresponda.", { size: 8.5, color: GREY });

  /* 01 */
  newPage();
  section("01", "Resumen ejecutivo", 130);
  stats([["Ingresos totales", fmt(R.now.i), EM], ["Egresos totales", fmt(R.now.e)], ["Balance neto", fmt(R.now.n), flowColor(R.now.n)]]);
  stats([["Tasa de ahorro", pc(R.savingRate)], ["Movimientos", String(R.count)], ["Ahorro neto a metas", fmt(R.saves - R.unsaves)]]);
  para(R.summary);
  if (R.hasPrev) {
    sub("Comparación con el período anterior", 70);
    para(`Período anterior considerado: ${longDate(R.prevFrom)} al ${longDate(R.prevTo)}.${R.partial ? " Como el período actual no ha terminado, se comparan los mismos días." : ""}${R.prevIncomplete ? " Los registros comienzan después del inicio de ese período, así que puede estar incompleto." : ""}`, { size: 8.5, color: GREY });
    table([["Indicador", 165, "left"], ["Actual", 120, "right"], ["Anterior", 120, "right"], ["Variación", 94, "right"]],
      [["Ingresos", fmt(R.now.i), fmt(R.before.i), signedPc(R.varI)], ["Egresos", fmt(R.now.e), fmt(R.before.e), signedPc(R.varE)], ["Balance neto", fmt(R.now.n), fmt(R.before.n), signedPc(variation(R.now.n, R.before.n))]]);
  } else para("Comparación con el período anterior: no disponible (sin registros suficientes).", { color: GREY });

  /* 02 */
  section("02", "Análisis de ingresos");
  if (R.inc.rows.length) {
    para(`Ingresos totales: ${fmt(R.now.i)}. Variación frente al período anterior: ${signedPc(R.varI)}.`);
    table(catCols, catRows(R.inc));
    para(`Recurrentes (registrados como pago habitual): ${fmt(R.inc.recurring)}. Sin marca de recurrencia: ${fmt(R.now.i - R.inc.recurring)}. Los datos no permiten determinar cuáles de estos últimos son extraordinarios.`, { size: 8.5, color: GREY });
    if (R.buckets.length > 1) columns(`Evolución de los ingresos por ${bucketName.toLowerCase()}`, R.buckets.map((b) => b.label), [{ name: "Ingresos", color: EM, values: R.buckets.map((b) => b.i) }]);
  } else para("No se registran ingresos en el período.", { color: GREY });

  /* 03 */
  section("03", "Análisis de egresos", 200);
  if (R.exp.rows.length) {
    para(`Egresos totales: ${fmt(R.now.e)}. Variación frente al período anterior: ${signedPc(R.varE)}. Principales categorías: ${R.exp.rows.slice(0, 3).map((r) => `${r.name} (${pc(r.share)})`).join(", ")}.`);
    donut("Distribución de egresos por categoría", R.exp.rows, R.now.e);
    table(catCols, catRows(R.exp));
    para(`Gastos recurrentes (pagos habituales): ${fmt(R.exp.recurring)}. Gastos variables o sin marca de recurrencia: ${fmt(R.now.e - R.exp.recurring)}.`, { size: 8.5, color: GREY });
    hbars("Principales categorías de gasto", R.exp.rows);
  } else para("No se registran egresos en el período.", { color: GREY });

  /* 04 */
  section("04", "Comportamiento financiero", 190);
  if (anyFlow) {
    columns("Ingresos frente a egresos", R.buckets.map((b) => b.label), [{ name: "Ingresos", color: EM, values: R.buckets.map((b) => b.i) }, { name: "Egresos", color: "#7a8782", values: R.buckets.map((b) => b.e) }]);
    if (R.buckets.length > 1) lineChart("Evolución del balance acumulado del período", R.buckets.map((b) => b.label), R.buckets.map((b) => b.acc));
    sub(`Balance neto por ${bucketName.toLowerCase()}`);
    table([[bucketName === "Semana" ? "Semana desde" : bucketName, 139, "left"], ["Ingresos", 90, "right"], ["Egresos", 90, "right"], ["Balance", 90, "right"], ["Acumulado", 90, "right"]],
      R.buckets.filter((b) => b.count).map((b) => [b.label, fmt(b.i), fmt(b.e), fmt(b.n), fmt(b.acc)]), { colors: R.buckets.filter((b) => b.count).map((b) => ({ 3: flowColor(b.n) })) });
    const worst = [...R.buckets].sort((a, b) => b.e - a.e)[0];
    if (worst.e) para(`Mayor nivel de egresos: ${bucketName === "Semana" ? "semana del " : ""}${worst.label}, con ${fmt(worst.e)} (${pc(ratio(worst.e, R.now.e))} del total).`);
    const trend = R.found.find((t) => t.startsWith("Tendencia"));
    para(trend || "Tendencia: no hay suficientes intervalos completos para determinarla.", { color: trend ? INK : GREY });
  } else para("No hay ingresos ni egresos para representar en el período.", { color: GREY });

  /* 05 */
  section("05", "Ahorro y objetivos");
  stats([["Aportes a metas", fmt(R.saves), EM], ["Retiros de metas", fmt(R.unsaves)], ["Ahorro neto del período", fmt(R.saves - R.unsaves), flowColor(R.saves - R.unsaves)]]);
  if (R.goals.length) {
    progress(`Progreso de las metas al ${longDate(R.cut)}`, R.goals);
    table([["Meta", 135, "left"], ["Aportes", 85, "right"], ["Retiros", 85, "right"], ["Acumulado", 90, "right"], ["Estado", 104, "right"]],
      R.goals.map((g) => [g.name, fmt(g.in), fmt(g.out), fmt(g.have), g.target && g.have >= g.target ? "Cumplida" : "Activa"]));
  } else para("No hay metas de ahorro registradas.", { color: GREY });
  para("Los aportes a metas cuentan como egresos y los retiros como ingresos.", { size: 8.5, color: GREY });

  /* 06 */
  section("06", "Presupuestos");
  if (R.budgets.length) {
    para(`Presupuesto mensual vigente${R.nMonths > 1 ? ` multiplicado por ${R.nMonths} meses` : ""}.${R.partial ? " El período está en curso: la ejecución es parcial." : ""}`, { size: 8.5, color: GREY });
    budgetChart("Presupuestado frente a ejecutado", R.budgets);
    table([["Categoría", 129, "left"], ["Asignado", 85, "right"], ["Ejecutado", 85, "right"], ["Disponible", 85, "right"], ["Ejecución", 55, "right"], ["Estado", 60, "right"]],
      R.budgets.map((b) => [b.name, fmt(b.limit), fmt(b.used), fmt(b.left), pc(b.pct), b.used > b.limit ? "Superado" : "Dentro"]), { colors: R.budgets.map((b) => (b.used > b.limit ? { 3: RED, 5: RED } : { 5: EM })) });
  } else para(!R.wholeMonths ? "No disponible: los presupuestos son mensuales y el período elegido no cubre meses completos." : !R.count ? "No disponible: no hay movimientos en el período." : "No hay presupuestos definidos.", { color: GREY });

  /* 07 */
  section("07", "Distribución del dinero");
  para(`Saldos al ${longDate(R.cut)}. Un saldo es el dinero disponible en cada cuenta; no equivale a los ingresos del período.`, { size: 8.5, color: GREY });
  const bal = R.accounts.reduce((n, a) => n + a.v, 0), cash = R.accounts.filter((a) => a.cash).reduce((n, a) => n + a.v, 0);
  stats([["Saldo total en cuentas", fmt(bal)], ["Efectivo", fmt(cash)], ["Bancos y billeteras", fmt(bal - cash)]]);
  table([["Cuenta", 260, "left"], ["Saldo", 140, "right"], ["Participación", 99, "right"]], R.accounts.map((a) => [a.name, fmt(a.v), pc(a.share)]), { colors: R.accounts.map((a) => (a.v < 0 ? { 1: RED } : {})) });
  sub("Transferencias internas");
  if (R.transfers.length) table([["Fecha", 80, "left"], ["Origen", 150, "left"], ["Destino", 150, "left"], ["Valor", 119, "right"]], R.transfers.map((t) => [longDate(t.date), acc(t.account).name, acc(t.to).name, fmt(amt(t))]));
  else para("No hay transferencias en el período.", { color: GREY });

  /* 08 */
  section("08", "Indicadores financieros", 110);
  table([["Indicador", 140, "left"], ["Resultado", 80, "right"], ["Cómo se calcula", 279, "left"]], [
    ["Tasa de ahorro", pc(R.savingRate), "(Ingresos - egresos) / ingresos x 100"],
    ["Relación egresos/ingresos", pc(R.expenseRatio), "Egresos / ingresos x 100"],
    ["Ejecución presupuestaria", pc(R.budgetRate), "Gasto en categorías con presupuesto / presupuesto total x 100"],
    ["Variación de ingresos", signedPc(R.varI), "(Actual - anterior) / anterior x 100"],
    ["Variación de egresos", signedPc(R.varE), "(Actual - anterior) / anterior x 100"]]);
  para(`"${NA}" indica que el denominador es cero o que no hay datos suficientes.`, { size: 8.5, color: GREY });

  /* 09 */
  section("09", "Hallazgos y recomendaciones");
  sub("Hallazgos"); bullets(R.found); y += 6;
  sub("Recomendaciones"); bullets(R.advice);

  /* 10 */
  section("10", "Anexo estadístico");
  sub(`Movimientos del período (${R.count})`);
  const kindName = { income: "Ingreso", expense: "Egreso", transfer: "Transferencia", save: "Ahorro", unsave: "Retiro ahorro", din: "Ingreso", dout: "Egreso" };
  if (R.count) table([["Fecha", 62, "left"], ["Descripción", 122, "left"], ["Categoría", 90, "left"], ["Cuenta", 80, "left"], ["Tipo", 66, "left"], ["Valor", 79, "right"]],
    R.moves.map((t) => [`${t.date.slice(8)}/${t.date.slice(5, 7)}/${t.date.slice(2, 4)}`, t.note || (t.type === "transfer" ? `A ${acc(t.to).name}` : t.cat ? cat(t.cat).name : "-"),
      kcat(t) ? cat(kcat(t)).name : "-", acc(t.account).name, kindName[t.type] || t.type, fmt(amt(t))]),
    { colors: R.moves.map((t) => ({ 5: flow(t) === "income" ? EM : INK })) });
  else para("No hay movimientos en el período.", { color: GREY });
  if (anyFlow) {
    sub("Resumen por categorías");
    table([["Categoría", 220, "left"], ["Tipo", 90, "left"], ["Movimientos", 80, "right"], ["Total", 109, "right"]],
      [...R.inc.rows.map((r) => [r.name, "Ingreso", String(r.n), fmt(r.v)]), ...R.exp.rows.map((r) => [r.name, "Egreso", String(r.n), fmt(r.v)])]);
  }
  sub("Notas metodológicas");
  bullets(["Fuente: los movimientos, cuentas, metas y presupuestos registrados en Finora. No se estiman ni completan datos.",
    "Ingresos y egresos excluyen transferencias entre cuentas y movimientos de ahorro hacia o desde metas.",
    "Un movimiento registrado como gasto en una categoría, aunque se llame Ahorro, se cuenta como egreso.",
    "Los saldos parten del saldo inicial de cada cuenta. Si ese saldo se corrige en la app, cambian también los saldos históricos.",
    "Las metas y los presupuestos reflejan su configuración actual; la app no guarda versiones anteriores.",
    `Valores expresados en ${R.currency}. Cambiar la moneda en la app no convierte los montos.`]);

  /* Encabezados y pies */
  for (let i = 1; i < d.count; i++) {
    d.use(i);
    d.logo(L, 26, 18);
    d.text(L + 25, 39, "FINORA", { size: 9, bold: true });
    d.text(L + 70, 39, "Informe de gestión financiera", { size: 8.5, color: GREY });
    d.text(Rt, 39, R.label, { size: 8.5, color: GREY, align: "right" });
    d.line([[L, 52], [Rt, 52]], RULE, 0.8);
    d.line([[L, 800], [Rt, 800]], RULE, 0.8);
    d.text(L, 815, "Documento confidencial", { size: 8, color: GREY });
    d.text(Rt, 815, `Página ${i + 1} de ${d.count}`, { size: 8, color: GREY, align: "right" });
  }
  return d.build();
}
