// Entiende frases como "gasté veinte mil en gasolina con nequi".
(function (root) {
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // "COP 25.000,00", "$ 25,000.00", "25000" -> 25000
  function money(v) {
    let s = String(v).replace(/[^\d.,]/g, "").replace(/^[.,]+|[.,]+$/g, "");
    if (!s) return 0;
    const m = s.match(/[.,](\d{1,2})$/);
    let dec = 0;
    if (m) { dec = Number("0." + m[1]); s = s.slice(0, m.index); }
    return Math.round((Number(s.replace(/[.,]/g, "")) + dec) * 100) / 100;
  }

  const N = { un:1, uno:1, una:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10,
    once:11, doce:12, trece:13, catorce:14, quince:15, dieciseis:16, diecisiete:17, dieciocho:18, diecinueve:19,
    veinte:20, veintiun:21, veintiuno:21, veintidos:22, veintitres:23, veinticuatro:24, veinticinco:25, veintiseis:26,
    veintisiete:27, veintiocho:28, veintinueve:29, treinta:30, cuarenta:40, cincuenta:50, sesenta:60, setenta:70,
    ochenta:80, noventa:90, cien:100, ciento:100, doscientos:200, trescientos:300, cuatrocientos:400, quinientos:500,
    seiscientos:600, setecientos:700, ochocientos:800, novecientos:900 };
  const MULT = { mil:1e3, k:1e3, luca:1e3, lucas:1e3, millon:1e6, millones:1e6, palo:1e6, palos:1e6 };

  // Devuelve las cantidades de la frase (las palabras "un/una" solas no cuentan).
  function amounts(text) {
    const t = norm(text).replace(/(\d)(k)\b/g, "$1 $2").match(/\d+(?:[.,]\d+)*|[a-zñ]+/g) || [];
    const out = [];
    let total = 0, cur = 0, on = false, strong = false, last = 0;
    const flush = () => {
      const v = Math.round((total + cur) * 100) / 100;
      if (on && strong && v > 0) out.push(v);
      total = cur = last = 0; on = strong = false;
    };
    for (let i = 0; i < t.length; i++) {
      const w = t[i], next = t[i + 1];
      if (/^\d/.test(w)) {
        if (on && cur % 1000) flush();
        const decimal = /^\d+[.,]\d{1,2}$/.test(w) && MULT[next];
        cur += decimal ? Number(w.replace(",", ".")) : money(w);
        on = strong = true; last = 0;
      } else if (w in N) {
        cur += N[w]; on = true;
        if (!["un", "uno", "una"].includes(w)) strong = true;
      } else if (w in MULT) {
        const m = MULT[w];
        if (m === 1e6) { total += (cur || 1) * m; cur = 0; }
        else { total += (cur || 1) * m; cur = 0; }
        on = strong = true; last = m;
      } else if (w === "medio" && last === 1e6) { total += 5e5; }
      else if (w === "y" && on && (cur >= 20 && cur % 10 === 0 && next in N || next === "medio")) { continue; }
      else flush();
    }
    flush();
    return out;
  }

  const KEYS = {
    comidas: "comida|almuerzo|almorce|desayun|cena|cene|hamburguesa|perro|pizza|restaurante|mercado|empanada|corrientazo",
    gasolina: "gasolina|tanque|tanquee|terpel|primax|texaco",
    mantenimiento: "mantenimiento|taller|repuesto|llanta|aceite|mecanico|moto",
    amor: "novia|novio|amor|cita|regalo|flores",
    celular: "plan|celular|claro|tigo|movistar|recarga|datos",
    hielo: "hielo",
    gym: "gym|gimnasio|proteina|creatina",
    mercado: "mercado|supermercado|viveres",
    transporte: "bus|taxi|uber|didi|pasaje|transporte|metro",
    hogar: "arriendo|hogar|administracion",
    servicios: "luz|agua|gas|internet|energia|servicios",
    salud: "medic|droga|farmacia|salud|consulta",
    educacion: "universidad|colegio|curso|matricula",
    ropa: "ropa|zapatos|tenis",
    suscripciones: "spotify|netflix|suscripcion",
    negocio: "negocio",
    ventas: "vendi|venta",
    inversiones: "inversion|interes|rendimiento",
    regalos: "regalo|me dieron",
    ocio: "cine|fiesta|cerveza|trago|rumba|ocio|juego",
    spotify: "spotify",
    prestamos: "prest",
    ahorro: "ahorr",
    inversion: "inversion|inverti|surtido",
    yo: "ropa|zapatos|tenis|barber|peluqu|corte|para mi",
    salario: "salario|sueldo|nomina|quincena",
    santoperro: "santo perro",
    gaseosas: "gaseosa",
    pension: "pension",
    reventa: "reventa|revendi",
    parchedog: "parche",
    comanda: "comanda",
  };
  const INCOME = /(recibi|me pagaron|me pago|ingres|me entr|gane|vendi|me consignaron|me transfirieron|me dieron|me devolvieron|salario|sueldo|pension|venta)/;

  function guessCat(text, type, cats) {
    const s = norm(text);
    const mine = cats.filter((c) => c.type === type);
    const byName = mine.find((c) => c.id !== "otros" && c.name.length > 2 && s.includes(norm(c.name)));
    if (byName) return byName.id;
    const hit = mine.find((c) => {
      const k = KEYS[c.id.replace(/^in_/, "")];
      return k && new RegExp("\\b(" + k + ")").test(s);
    });
    return hit ? hit.id : (mine.find((c) => /otros$/.test(c.id)) || mine[0]).id;
  }

  function parse(text, cats, accounts) {
    // Separa "20 mil en gasolina y 15 mil en comida" en dos movimientos.
    const bits = String(text).split(/(?:[;\n]|, | y | tambien | también | luego | además )+/i);
    const parts = [];
    let pending = "";
    for (const b of bits) {
      const joined = pending ? pending + " y " + b : b;
      if (!amounts(b).length) {
        if (parts.length) parts[parts.length - 1] += " y " + b; else pending = joined;
      } else { parts.push(joined); pending = ""; }
    }
    // Si al separar se rompe un número ("treinta y cinco mil"), se analiza entero.
    const whole = amounts(text);
    const sum = parts.reduce((n, p) => n + amounts(p).length, 0);
    const list = sum === whole.length && parts.length === whole.length ? parts : whole.length ? [String(text)] : [];
    const globalIncome = INCOME.test(norm(text));
    return list.map((p) => {
      const s = norm(p);
      const spent = /(gaste|pague|compre|gasto|me costo|preste)/.test(s);
      const type = spent ? "expense" : INCOME.test(s) || (globalIncome && !/(gaste|pague|compre)/.test(norm(text))) ? "income" : "expense";
      const acc = accounts.find((a) => s.includes(norm(a.name)));
      return { type, amount: amounts(p)[0], cat: guessCat(p, type, cats), account: (acc || accounts[0]).id, note: p.trim() };
    });
  }

  const api = { money, amounts, parse, guessCat };
  if (typeof module !== "undefined") module.exports = api; else root.Parser = api;
})(this);
