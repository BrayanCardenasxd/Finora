"use strict";
/* ---------- Informe financiero (pantalla + PDF hecho en el propio teléfono) ---------- */
const rep = { offset: 0, from: "", to: "" };
const UNITS = { day: "diario", week: "semanal", month: "mensual", year: "anual", custom: "por período" };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const longDate = (s) => nice(day(s), { day: "numeric", month: "short", year: "numeric" });

// Patrimonio = saldo de todas las cuentas + lo guardado en metas, al final de cada fecha.
function netWorth(date) {
  const start = S.accounts.reduce((n, a) => n + (a.initial || 0), 0) + S.goals.reduce((n, g) => n + (g.base || 0), 0);
  return S.tx.reduce((n, t) => (t.date > date ? n : t.type === "income" ? n + t.amount : t.type === "expense" ? n - t.amount : n), start);
}

function buildReport() {
  const unit = ui.runit;
  if (unit === "custom" && rep.from > rep.to) [rep.from, rep.to] = [rep.to, rep.from];
  const r = range(unit, rep.offset, rep);
  const a = day(r.from), b = day(r.to), len = Math.round((b - a) / 864e5) + 1;
  const p = unit === "custom" ? { from: iso(addDays(a, -len)), to: iso(addDays(a, -1)) } : range(unit, rep.offset - 1);
  const list = inRange(r), old = inRange(p);
  const totals = (l) => { const i = sum(l, "income"), e = sum(l, "expense"); return { i, e, n: i - e, s: sum(l, "save") - sum(l, "unsave") }; };
  const top = (type) => {
    const now = byCat(list.filter((t) => t.type === type)), before = byCat(old.filter((t) => t.type === type));
    const all = Object.values(now).reduce((x, y) => x + y, 0);
    return Object.entries(now).sort((x, y) => y[1] - x[1]).map(([id, v]) => ({ name: cat(id).name, color: cat(id).color, v, share: (v / all) * 100, prev: before[id] || 0 }));
  };
  // Evolución: un punto por día (o por mes en períodos largos), sin pasar de hoy.
  const end = r.to > today() ? (r.from > today() ? r.from : today()) : r.to;
  const points = [];
  if (unit === "day") for (let i = 6; i >= 0; i--) points.push(iso(addDays(a, -i)));
  else if (len <= 62) for (let d = a; iso(d) <= end; d = addDays(d, 1)) points.push(iso(d));
  else {
    for (let d = new Date(a.getFullYear(), a.getMonth() + 1, 0); iso(d) < end; d = new Date(d.getFullYear(), d.getMonth() + 2, 0)) points.push(iso(d));
    points.push(end);
  }
  if (points.length < 2) points.unshift(iso(addDays(day(points[0] || end), -1)));
  return { unit, from: r.from, to: r.to, prevFrom: p.from, prevTo: p.to, partial: r.to > today(),
    title: unit === "day" ? longDate(r.from) : unit === "month" || unit === "year" ? r.label : `${longDate(r.from)} – ${longDate(r.to)}`,
    now: totals(list), before: totals(old), expenses: top("expense"), incomes: top("income"),
    worthStart: netWorth(iso(addDays(a, -1))), worthEnd: netWorth(end),
    evolution: points.map((d) => ({ d, v: netWorth(d) })), moves: [...list].sort(newest).reverse() };
}

const change = (now, before) => (!before ? (now ? "sin dato anterior" : "sin cambios") : `${now >= before ? "+" : "-"}${Math.abs(((now - before) / Math.abs(before)) * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })}%`);
const describe = (t) => t.type === "transfer" ? `${acc(t.account).name} → ${acc(t.to).name}` : t.type === "save" ? `Ahorro: ${t.note}` : t.type === "unsave" ? `Retiro de ahorro: ${t.note}` : t.note ? `${cat(t.cat).name}: ${t.note}` : cat(t.cat).name;
const signed = (t) => (t.type === "income" || t.type === "unsave" ? "+" : t.type === "transfer" ? "" : "-") + fmt(t.amount);

function chartScale(values) {
  let min = Math.min(...values), max = Math.max(...values);
  if (min === max) { min -= Math.abs(min) * 0.1 || 1; max += Math.abs(max) * 0.1 || 1; }
  return [min, max];
}
const axisSigned = (n) => (n < 0 ? "-" : "") + axis(Math.abs(n));

function reportSheet() {
  const unit = ui.runit, R = buildReport();
  const [min, max] = chartScale(R.evolution.map((x) => x.v));
  const X = (i) => 52 + (i / (R.evolution.length - 1)) * 262, Y = (v) => 100 - ((v - min) / (max - min)) * 88;
  const line = R.evolution.map((x, i) => `${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(" ");
  const kpi = (label, v, before, cls) => `<div><small>${label}</small><b class="${cls}">${fmt(v)}</b><small>${change(v, before)} vs. anterior</small></div>`;
  const y = $("#sheetBody").scrollTop, open = document.body.classList.contains("open") && $("#repSvg");
  sheet(`<h3>Informe financiero</h3>
    ${seg("runit", [["day", "Diario"], ["week", "Semanal"], ["month", "Mensual"], ["year", "Anual"], ["custom", "Período"]], unit)}
    ${unit === "custom" ? `<div class="two"><div>${lbl("Desde")}<input type="date" class="field" data-rdate="from" value="${rep.from}"></div><div>${lbl("Hasta")}<input type="date" class="field" data-rdate="to" value="${rep.to}"></div></div>`
      : `<div class="period"><button type="button" id="rprev" aria-label="Anterior">‹</button><span>${R.title}</span><button type="button" id="rnext" aria-label="Siguiente" ${rep.offset >= 0 ? 'style="opacity:.2"' : ""}>›</button></div>`}
    <div class="kpis">${kpi("Ingresos", R.now.i, R.before.i, "in")}${kpi("Gastos", R.now.e, R.before.e, "out")}${kpi("Ahorro neto", R.now.n, R.before.n, "")}<div><small>Patrimonio</small><b>${fmt(R.worthEnd)}</b><small>${fmt(R.worthEnd - R.worthStart)} en el período</small></div></div>
    <p class="lbl">Categorías principales de gasto</p>
    ${R.expenses.slice(0, 5).map((c) => `<div class="row"><div><p>${esc(c.name)} · ${Math.round(c.share)}%</p><div class="track"><i style="width:${c.share}%;background:${esc(c.color)}"></i></div></div><b>${fmt(c.v)}</b></div>`).join("") || `<div class="empty">Sin gastos en este período</div>`}
    <p class="lbl" style="margin-top:12px">Evolución del patrimonio</p>
    <svg id="repSvg" viewBox="0 0 320 120" style="width:100%;height:auto;stroke-width:1">${[min, (min + max) / 2, max].map((v) => `<line x1="52" x2="314" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--edge)"/><text x="0" y="${Y(v) + 3}" style="stroke:none">${axisSigned(v)}</text>`).join("")}
      <polyline points="${line}" style="fill:none;stroke:var(--in);stroke-width:2.5"/><text x="52" y="116" style="stroke:none">${nice(day(R.evolution[0].d))}</text><text x="314" y="116" text-anchor="end" style="stroke:none">${nice(day(R.evolution.at(-1).d))}</text></svg>
    <button type="button" class="btn stick" id="rpdf">Descargar PDF</button>`);
  if (open) $("#sheetBody").scrollTop = y;
  if (unit !== "custom") {
    $("#rprev").onclick = () => { rep.offset--; reportSheet(); };
    $("#rnext").onclick = () => { if (rep.offset < 0) { rep.offset++; reportSheet(); } };
  }
  $$("[data-rdate]").forEach((el) => (el.onchange = () => { if (el.value) { rep[el.dataset.rdate] = el.value; reportSheet(); } }));
  $("#rpdf").onclick = () => download(`Informe-Finora-${R.from}${R.to === R.from ? "" : "-a-" + R.to}.pdf`, reportPdf(R), "application/pdf");
}

/* ---------- Generador de PDF (A4, fuente Helvetica) ---------- */
const WIDTHS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function pdfDoc() {
  const pages = [];
  let out;
  // WinAnsi: cubre tildes y eñes; lo que no exista (emojis, etc.) se omite.
  const clean = (s) => String(s).replace(/[\u00a0\u202f]/g, " ").replace(/→/g, ">").replace(/[–—]/g, "-").replace(/−/g, "-").replace(/[^\x20-\x7e\xa1-\xff]/g, "");
  const width = (s, size, bold) => [...clean(s)].reduce((n, ch) => n + (WIDTHS[ch.normalize("NFD").charCodeAt(0) - 32] || 556), 0) * (size / 1000) * (bold ? 1.05 : 1);
  const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  const d = {
    page() { out = []; pages.push(out); },
    text(x, y, s, { size = 10, bold = false, color = "#16201c", right = false, max = 0 } = {}) {
      let t = clean(s);
      if (max && width(t, size, bold) > max) { while (t && width(t + "...", size, bold) > max) t = t.slice(0, -1); t += "..."; }
      if (right) x -= width(t, size, bold);
      out.push(`BT /${bold ? "B" : "R"} ${size} Tf ${rgb(color)} rg ${x.toFixed(1)} ${(842 - y).toFixed(1)} Td (${t.replace(/[\\()]/g, "\\$&")}) Tj ET`);
    },
    rect(x, y, w, h, color) { out.push(`${rgb(color)} rg ${x.toFixed(1)} ${(842 - y - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`); },
    line(points, color, w = 0.6) { out.push(`${rgb(color)} RG ${w} w 1 J 1 j ` + points.map(([x, y], i) => `${x.toFixed(1)} ${(842 - y).toFixed(1)} ${i ? "l" : "m"}`).join(" ") + " S"); },
    build() {
      const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
      const kids = pages.map((p, i) => {
        out = p;
        d.text(40, 815, `Finora · generado el ${longDate(today())} a las ${hour(nowTime())}`, { size: 8, color: "#7b8883" });
        d.text(555, 815, `Página ${i + 1} de ${pages.length}`, { size: 8, color: "#7b8883", right: true });
        const body = p.join("\n"), n = objs.length + 1;
        objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${n + 1} 0 R >>`,
          `<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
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

function reportPdf(R) {
  const d = pdfDoc(), MUT = "#66756f", GREEN = "#0f7a55", RED = "#c23b3b", LINE = "#dde5e1";
  let y = 0;
  d.page();
  d.rect(0, 0, 595, 92, "#0b2b20");
  d.text(40, 42, `Informe ${UNITS[R.unit]}`, { size: 22, bold: true, color: "#ffffff" });
  d.text(40, 64, R.title + (R.partial ? " (en curso)" : ""), { size: 12, color: "#bfe6d6" });
  if (S.name) d.text(555, 42, S.name, { size: 11, color: "#ffffff", right: true, max: 180 });
  y = 112;
  const need = (h) => { if (y + h > 795) { d.page(); y = 48; } };
  const heading = (t) => { need(60); y += 16; d.text(40, y, t, { size: 13, bold: true }); y += 8; d.line([[40, y], [555, y]], LINE); y += 16; };
  // Resumen
  [["Ingresos", R.now.i, GREEN], ["Gastos", R.now.e, RED], ["Ahorro neto", R.now.n, R.now.n < 0 ? RED : "#16201c"], ["Patrimonio", R.worthEnd, "#16201c"]].forEach(([l, v, c], i) => {
    const x = 40 + i * 130.5;
    d.rect(x, y, 123.5, 54, "#eef4f1"); d.text(x + 10, y + 19, l, { size: 9, color: MUT }); d.text(x + 10, y + 40, fmt(v), { size: fmt(v).length > 13 ? 11 : 14, bold: true, color: c });
  });
  y += 66;
  d.text(40, y, "Ahorro neto = ingresos menos gastos.", { size: 8, color: MUT });
  if (R.now.s) d.text(555, y, `Movido a metas de ahorro: ${fmt(R.now.s)}`, { size: 8, color: MUT, right: true });
  y += 6;
  // Comparación
  heading(R.unit === "month" ? "Comparación con el mes anterior" : "Comparación con el período anterior");
  d.text(40, y, `Anterior: ${longDate(R.prevFrom)} - ${longDate(R.prevTo)}${R.partial ? " (completo; el actual aún no termina)" : ""}`, { size: 8, color: MUT }); y += 18;
  const cols = (cells, o = {}) => { d.text(40, y, cells[0], o); [300, 430, 555].forEach((x, i) => d.text(x, y, cells[i + 1], { ...o, right: true })); y += 17; };
  cols(["", "Actual", "Anterior", "Variación"], { size: 9, color: MUT });
  cols(["Ingresos", fmt(R.now.i), fmt(R.before.i), change(R.now.i, R.before.i)]);
  cols(["Gastos", fmt(R.now.e), fmt(R.before.e), change(R.now.e, R.before.e)]);
  cols(["Ahorro neto", fmt(R.now.n), fmt(R.before.n), change(R.now.n, R.before.n)], { bold: true });
  // Categorías
  const catTable = (title, list, empty) => {
    heading(title);
    if (!list.length) { d.text(40, y, empty, { color: MUT }); y += 14; return; }
    list.slice(0, 8).forEach((c) => {
      need(30);
      d.rect(40, y - 8, 8, 8, c.color); d.text(54, y, c.name, { max: 150 });
      d.rect(215, y - 7, 140, 6, "#eef4f1"); d.rect(215, y - 7, Math.max(1, 1.4 * c.share), 6, c.color);
      d.text(390, y, `${c.share.toFixed(0)}%`, { right: true, color: MUT });
      d.text(480, y, fmt(c.v), { right: true, bold: true });
      d.text(555, y, c.prev ? change(c.v, c.prev) : "nuevo", { right: true, size: 9, color: MUT });
      y += 18;
    });
    if (list.length > 8) { need(18); d.text(54, y, `Otras ${list.length - 8} categorías`, { color: MUT }); d.text(480, y, fmt(list.slice(8).reduce((n, c) => n + c.v, 0)), { right: true }); y += 18; }
  };
  catTable("Principales categorías de gasto", R.expenses, "Sin gastos en este período.");
  catTable("Principales fuentes de ingreso", R.incomes, "Sin ingresos en este período.");
  // Patrimonio
  need(230); heading("Evolución del patrimonio");
  d.text(40, y, `Al iniciar: ${fmt(R.worthStart)}     Al cierre: ${fmt(R.worthEnd)}     Cambio: ${fmt(R.worthEnd - R.worthStart)}`, { size: 9 }); y += 14;
  const [min, max] = chartScale(R.evolution.map((x) => x.v)), top = y, H = 120;
  const Y = (v) => top + H - ((v - min) / (max - min)) * H, X = (i) => 92 + (i / (R.evolution.length - 1)) * 455;
  [min, (min + max) / 2, max].forEach((v) => { d.line([[92, Y(v)], [547, Y(v)]], LINE); d.text(84, Y(v) + 3, axisSigned(v), { size: 8, color: MUT, right: true }); });
  d.line(R.evolution.map((x, i) => [X(i), Y(x.v)]), GREEN, 2);
  y = top + H + 14;
  d.text(92, y, longDate(R.evolution[0].d), { size: 8, color: MUT }); d.text(547, y, longDate(R.evolution.at(-1).d), { size: 8, color: MUT, right: true }); y += 12;
  d.text(40, y, "Patrimonio = cuentas + metas de ahorro. Se calcula con los saldos iniciales y los movimientos registrados.", { size: 8, color: MUT }); y += 8;
  // Detalle
  heading(`Movimientos del período (${R.moves.length})`);
  const head = () => { [["Fecha", 40], ["Hora", 100], ["Detalle", 162], ["Cuenta", 370]].forEach(([t, x]) => d.text(x, y, t, { size: 8, color: MUT })); d.text(555, y, "Valor", { size: 8, color: MUT, right: true }); y += 15; };
  head();
  R.moves.forEach((t) => {
    if (y > 795) { d.page(); y = 48; head(); }
    d.text(40, y, nice(day(t.date), { day: "2-digit", month: "short" }), { size: 9 });
    d.text(100, y, t.time ? hour(t.time) : "-", { size: 9, color: MUT });
    d.text(162, y, describe(t), { size: 9, max: 200 });
    d.text(370, y, t.type === "transfer" ? "" : acc(t.account).name, { size: 9, max: 100 });
    d.text(555, y, signed(t), { size: 9, right: true, color: t.type === "income" ? GREEN : t.type === "expense" ? RED : "#16201c" });
    y += 15;
  });
  if (!R.moves.length) d.text(40, y, "Sin movimientos en este período.", { color: MUT });
  return d.build();
}
