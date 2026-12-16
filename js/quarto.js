/*
 * quarto.js — Quarto do bebê em vista isométrica, montado conforme o enxoval é comprado.
 *
 * Cada objeto do desenho ("parte") está ligado a um ou mais itens do enxoval (ids de data.js).
 * Item pendente → a parte aparece apagada (cinza, translúcida). Item comprado → ganha cor.
 * Partes são agrupadas em "peças" (ex.: Trocador = cômoda + pomada + algodão + lenços...);
 * ao tocar em uma peça, o app mostra a porcentagem comprada daquele conjunto.
 *
 * Coordenadas: x ao longo da parede da direita (0–10), y ao longo da parede da esquerda (0–8),
 * z para cima (0–7). Unidade ≈ 40 cm. A projeção isométrica é feita em P().
 */
const Quarto = (() => {
  "use strict";

  const U = 24;                          // tamanho da unidade na tela
  const CS = Math.cos(Math.PI / 6);
  const W = 10, D = 8, H = 7;            // dimensões do quarto

  const P = (x, y, z) => [(x - y) * CS * U, (x + y) * 0.5 * U - z * U];
  const f = n => Math.round(n * 10) / 10;
  const pts = a => a.map(q => { const [sx, sy] = P(q[0], q[1], q[2]); return f(sx) + "," + f(sy); }).join(" ");

  function shade(hex, a) {
    if (!hex || hex[0] !== "#") return hex;
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(a >= 0 ? v + (255 - v) * a : v * (1 + a)));
    return "#" + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
  }

  /* ---------- Primitivas ---------- */
  function poly(p3, fill, o = {}) {
    const stroke = o.stroke ?? (fill.startsWith("#") ? shade(fill, -0.2) : "none");
    return `<polygon points="${pts(p3)}" fill="${fill}" stroke="${stroke}" stroke-width="${o.sw ?? 0.7}" stroke-linejoin="round"${o.op != null ? ` opacity="${o.op}"` : ""}/>`;
  }
  const planeX = (x, p2, fill, o) => poly(p2.map(([y, z]) => [x, y, z]), fill, o);
  const planeY = (y, p2, fill, o) => poly(p2.map(([x, z]) => [x, y, z]), fill, o);
  const planeZ = (z, p2, fill, o) => poly(p2.map(([x, y]) => [x, y, z]), fill, o);
  const rectX = (x, y0, y1, z0, z1, fill, o) => planeX(x, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]], fill, o);
  const rectY = (y, x0, x1, z0, z1, fill, o) => planeY(y, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], fill, o);

  function box(x, y, z, w, d, h, c, o = {}) {
    let s = "";
    s += poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], shade(c, -0.1), o);
    s += poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], c, o);
    if (!o.semTopo) s += poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], shade(c, 0.14), o);
    return s;
  }
  function line(a, b, cor, w = 1.5, extra = "") {
    const [x1, y1] = P(...a), [x2, y2] = P(...b);
    return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${cor}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  }
  const pline = (arr, cor, w = 1.5) => `<polyline points="${pts(arr)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function ring(cx, cy, z, rx, ry, n = 24) {
    const r = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; r.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a), z]); }
    return r;
  }
  function ringX(x, cy, cz, r, n = 18) {
    const a = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a.push([x, cy + r * Math.cos(t), cz + r * Math.sin(t)]); }
    return a;
  }
  function ringY(y, cx, cz, r, n = 14) {
    const a = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a.push([cx + r * Math.cos(t), y, cz + r * Math.sin(t)]); }
    return a;
  }
  /* Cilindro/cone por empilhamento de elipses (ry/rx mantém proporção; kTopo afina no topo) */
  function cil(cx, cy, z0, z1, rx, ry, cor, kTopo = 1) {
    let s = poly(ring(cx, cy, z0, rx, ry), shade(cor, -0.12));
    const passos = Math.max(2, Math.ceil((z1 - z0) / 0.07));
    for (let i = 1; i < passos; i++) {
      const t = i / passos, k = 1 + (kTopo - 1) * t;
      s += poly(ring(cx, cy, z0 + (z1 - z0) * t, rx * k, ry * k), shade(cor, -0.06), { stroke: "none" });
    }
    s += poly(ring(cx, cy, z1, rx * kTopo, ry * kTopo), shade(cor, 0.12));
    return s;
  }
  const sombra = (cx, cy, rx, ry) => poly(ring(cx, cy, 0.01, rx, ry), "rgba(90,70,60,0.13)", { stroke: "none" });
  /* Extrusão de um perfil (y,z) ao longo de x */
  function extrudeX(x0, x1, perfil, cor) {
    let s = planeX(x0, perfil, shade(cor, -0.15));
    for (let i = 0; i < perfil.length; i++) {
      const [ya, za] = perfil[i], [yb, zb] = perfil[(i + 1) % perfil.length];
      s += poly([[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], shade(cor, (za + zb) / 2 > 0.6 ? 0.1 : -0.05));
    }
    return s + planeX(x1, perfil, cor);
  }

  /* ---------- Paleta neutra ---------- */
  const COR = {
    parede: "#e1e8e1", parede2: "#e8ede6", boiserie: "#f4f0e9", boiserie2: "#f7f3ed", frisos: "#e2dace",
    piso: "#e8d8c1", tabua: "#dcc8ab", contorno: "#4b4452",
    madeira: "#d6bc96", madeiraEsc: "#b99a72", offwhite: "#f5efe6", linho: "#ece3d5",
    salvia: "#b7cfc1", salviaEsc: "#8fb09e", mostarda: "#ecd29a", terracota: "#e6bfa6",
    greige: "#d8cec1", cinza: "#cdd3d4", branco: "#fbf9f5", agua: "#cfe4ea", vidro: "#d9e9ec", metal: "#8c8783"
  };

  /* ---------- Peças do quarto ---------- */
  const PECAS = {
    roupas:   { nome: "Guarda-roupa e roupinhas", emoji: "👕" },
    berco:    { nome: "Berço", emoji: "🛏️" },
    trocador: { nome: "Trocador e higiene", emoji: "🧴" },
    fraldas:  { nome: "Pilha de fraldas", emoji: "🧷" },
    banho:    { nome: "Banho", emoji: "🛁" },
    poltrona: { nome: "Cantinho da amamentação", emoji: "🛋️" },
    luz:      { nome: "Luz noturna", emoji: "💡" },
    passeio:  { nome: "Passeio", emoji: "🚼" },
    carro:    { nome: "Bebê-conforto", emoji: "🚗" },
    cestos:   { nome: "Cestos organizadores", emoji: "🧺" },
    lixeira:  { nome: "Lixeira de fraldas", emoji: "🗑️" },
    mala:     { nome: "Mala da maternidade", emoji: "🧳" }
  };

  let ctx = null;   // { feito: fn(id)->bool, chegou: Set, itensPorPeca: Map }
  function parte(peca, ids, svg) {
    ids.forEach(id => ctx.itensPorPeca.get(peca).add(id));
    const p = ids.filter(ctx.feito).length / ids.length;
    const chegou = ids.some(id => ctx.chegou.has(id)) && p > 0;
    const ref = "qp" + (ctx.n++);
    // A cópia cinza reutiliza o desenho colorido via <use>, para não duplicar o SVG.
    return `<g class="parte${chegou ? " chegou" : ""}" data-peca="${peca}" style="--p:${p}"><g class="cinza" filter="url(#q-desat)"><use href="#${ref}"/></g><g class="cor"><g id="${ref}">${svg}</g></g></g>`;
  }

  /* ---------- Cenário fixo ---------- */
  function cenario() {
    let s = "";
    // Paredes (parte de cima)
    s += planeX(0, [[0, 0], [D, 0], [D, H], [0, H]], COR.parede, { stroke: "none" });
    s += planeY(0, [[0, 0], [W, 0], [W, H], [0, H]], COR.parede2, { stroke: "none" });
    // Boiserie (meia-parede clara com frisos)
    s += rectX(0.01, 0, D, 0, 2.7, COR.boiserie, { stroke: "none" });
    s += rectY(0.01, 0, W, 0, 2.7, COR.boiserie2, { stroke: "none" });
    for (let y = 3.3; y < D - 0.5; y += 1.55) s += rectX(0.02, y, y + 1.3, 0.45, 2.3, "none", { stroke: COR.frisos, sw: 1.2 });
    for (let x = 3.5; x < W - 0.5; x += 1.6) s += rectY(0.02, x, x + 1.35, 0.45, 2.3, "none", { stroke: COR.frisos, sw: 1.2 });
    s += pline([[0, D, 2.7], [0, 0, 2.7], [W, 0, 2.7]], "#e6dfd3", 3);
    // Piso de madeira clara
    s += planeZ(0, [[0, 0], [W, 0], [W, D], [0, D]], COR.piso, { stroke: "none" });
    for (let y = 0.8; y < D; y += 0.8) s += line([0, y, 0], [W, y, 0], COR.tabua, 0.8);
    for (let y = 0; y < D; y += 0.8) for (let x = (y / 0.8) % 2 ? 1.5 : 3.2; x < W; x += 3.4) s += line([x, y, 0], [x, y + 0.8, 0], COR.tabua, 0.6);
    // Rodapé
    s += pline([[0, D, 0.15], [0, 0, 0.15], [W, 0, 0.15]], "#ffffff", 2);
    // Porta (parede da esquerda)
    s += rectX(0.02, 1.4, 3.05, 0, 5.5, "#eae2d6", { stroke: "#d4c8b8", sw: 1 });
    s += rectX(0.03, 1.52, 2.93, 0, 5.35, "#f3ede4", { stroke: "#ddd2c3", sw: 0.8 });
    s += rectX(0.04, 1.75, 2.7, 3.0, 4.9, "none", { stroke: "#e2d8ca", sw: 0.9 });
    s += rectX(0.04, 1.75, 2.7, 0.4, 2.6, "none", { stroke: "#e2d8ca", sw: 0.9 });
    s += poly(ringX(0.06, 1.7, 2.75, 0.09), COR.metal);
    // Janela com luz
    s += rectY(0.02, 3.6, 5.1, 3.0, 5.8, COR.branco, { stroke: "#ddd5c9", sw: 1 });
    s += rectY(0.03, 3.72, 4.98, 3.12, 5.68, COR.vidro, { stroke: "none" });
    s += rectY(0.04, 3.72, 4.98, 4.45, 5.68, "#e7f1f2", { stroke: "none" });
    s += line([4.35, 0.05, 3.12], [4.35, 0.05, 5.68], COR.branco, 2.2) + line([3.72, 0.05, 4.4], [4.98, 0.05, 4.4], COR.branco, 2.2);
    s += rectY(0.05, 3.5, 5.2, 2.92, 3.05, COR.branco, { stroke: "#ddd5c9" });
    s += planeZ(0.01, [[3.7, 0.4], [5.0, 0.4], [5.9, 3.2], [4.6, 3.2]], "rgba(255,251,240,0.55)", { stroke: "none" });
    // Quadros acima da cômoda
    s += rectY(0.03, 5.35, 6.45, 4.1, 5.5, COR.branco, { stroke: COR.madeira, sw: 2 });
    s += planeY(0.04, [[5.5, 4.3], [5.85, 5.0], [6.05, 4.65], [6.3, 4.3]], COR.salvia, { stroke: "none" });
    s += poly(ringY(0.05, 5.75, 5.15, 0.13), COR.mostarda, { stroke: "none" });
    s += rectY(0.03, 6.75, 7.55, 4.4, 5.4, COR.branco, { stroke: COR.madeira, sw: 2 });
    s += planeY(0.04, [[6.9, 4.55], [7.4, 4.55], [7.4, 4.75], [6.9, 4.75]], COR.terracota, { stroke: "none" });
    s += poly(ringY(0.05, 7.15, 5.05, 0.17), COR.salviaEsc, { stroke: "none" });
    // Nuvens pintadas na parede do berço (decoração plana, segura)
    [[4.2, 5.6], [5.6, 6.1], [6.9, 5.5]].forEach(([y, z]) => {
      s += poly(ringX(0.03, y, z, 0.28), "#f6f8f5", { stroke: "none" }) + poly(ringX(0.03, y + 0.32, z + 0.08, 0.36), "#f6f8f5", { stroke: "none" }) + poly(ringX(0.03, y + 0.66, z, 0.26), "#f6f8f5", { stroke: "none" });
    });
    // Tapete redondo
    s += poly(ring(5.4, 4.8, 0.02, 2.2, 2.2, 36), "#f3ebe0", { stroke: "#e6d9c7", sw: 1 });
    s += poly(ring(5.4, 4.8, 0.03, 1.7, 1.7, 36), "none", { stroke: "#e9ddcc", sw: 1.4 });
    return s;
  }

  /* ---------- Guarda-roupa (aberto, de frente, com roupinhas) ---------- */
  const FORMAS = {
    bodyCurto: [[-0.18, -0.08], [-0.5, -0.25], [-0.42, -0.5], [-0.28, -0.43], [-0.28, -1.05], [-0.1, -1.2], [0.1, -1.2], [0.28, -1.05], [0.28, -0.43], [0.42, -0.5], [0.5, -0.25], [0.18, -0.08], [0, -0.16]],
    bodyLongo: [[-0.18, -0.08], [-0.5, -0.25], [-0.55, -0.95], [-0.4, -0.97], [-0.28, -0.45], [-0.28, -1.05], [-0.1, -1.2], [0.1, -1.2], [0.28, -1.05], [0.28, -0.45], [0.4, -0.97], [0.55, -0.95], [0.5, -0.25], [0.18, -0.08], [0, -0.16]],
    macacao: [[-0.18, -0.08], [-0.5, -0.25], [-0.42, -0.55], [-0.3, -0.48], [-0.32, -1.75], [-0.05, -1.75], [0, -1.15], [0.05, -1.75], [0.32, -1.75], [0.3, -0.48], [0.42, -0.55], [0.5, -0.25], [0.18, -0.08], [0, -0.16]],
    calca: [[-0.3, -0.1], [0.3, -0.1], [0.34, -1.3], [0.06, -1.3], [0, -0.55], [-0.06, -1.3], [-0.34, -1.3]],
    casaco: [[-0.2, -0.08], [-0.52, -0.25], [-0.58, -1.0], [-0.42, -1.02], [-0.3, -0.48], [-0.3, -1.15], [0.3, -1.15], [0.3, -0.48], [0.42, -1.02], [0.58, -1.0], [0.52, -0.25], [0.2, -0.08], [0, -0.3]]
  };
  function roupa(xc, yp, ztop, forma, cor) {
    const kx = 0.34, kz = 1.05;
    let s = pline([[xc - 0.14, yp, ztop - 0.08], [xc, yp, ztop + 0.08], [xc + 0.14, yp, ztop - 0.08]], COR.metal, 1);
    s += planeY(yp, FORMAS[forma].map(([dx, dz]) => [xc + dx * kx, ztop + dz * kz]), cor);
    if (forma === "casaco") s += line([xc, yp, ztop - 0.3], [xc, yp, ztop - 1.2], shade(cor, -0.25), 0.8);
    return s;
  }
  function pilhaDobrada(x0, x1, z, cores, h = 0.17) {
    let s = "";
    cores.forEach((c, i) => { s += box(x0 + (i % 2) * 0.04, 0.3, z + i * h, x1 - x0 - 0.04, 0.75, h - 0.02, c); });
    return s;
  }
  function guardaRoupa() {
    let s = "";
    const casco = "#f1eadf";
    const X0 = 0.15, X1 = 2.65, Y1 = 1.3;
    let m = sombra(1.45, 0.9, 1.6, 0.8);
    m += box(X0, 0, 0, 0.12, Y1, 5.05, casco);
    m += rectY(0.1, X0 + 0.12, X1 - 0.12, 0.3, 4.8, "#e6ddd0", { stroke: "none" });
    m += rectX(X0 + 0.13, 0.1, Y1, 0.3, 4.8, "#ded3c4", { stroke: "none" });
    m += box(X0 + 0.12, 0.1, 0, X1 - X0 - 0.24, Y1 - 0.1, 0.3, casco);
    m += box(X0 + 0.12, 0.1, 1.45, X1 - X0 - 0.24, Y1 - 0.1, 0.08, casco);
    m += box(X0 + 0.12, 0.1, 2.6, X1 - X0 - 0.24, Y1 - 0.1, 0.08, casco);
    m += line([X0 + 0.15, 0.65, 4.45], [X1 - 0.15, 0.65, 4.45], COR.metal, 1.8);
    s += parte("roupas", ["s18-guarda-roupa"], m);
    // Prateleira de baixo
    s += parte("roupas", ["s22-meias"], pilhaDobrada(0.35, 0.95, 0.3, [COR.branco, COR.mostarda, COR.salvia], 0.13));
    s += parte("roupas", ["s22-touca"], pilhaDobrada(1.05, 1.65, 0.3, [COR.greige, COR.branco], 0.16));
    s += parte("roupas", ["s22-luvas"], pilhaDobrada(1.75, 2.45, 0.3, [COR.branco], 0.12));
    // Prateleira do meio
    s += parte("roupas", ["s22-babeiro"], pilhaDobrada(0.35, 0.95, 1.53, [COR.branco, COR.branco, COR.branco, COR.branco, COR.branco], 0.11));
    s += parte("roupas", ["s23-saco"], pilhaDobrada(1.05, 1.75, 1.53, [COR.salvia, COR.greige], 0.22));
    s += parte("roupas", ["s23-cueiro"], pilhaDobrada(1.85, 2.45, 1.53, [COR.terracota, COR.branco, COR.terracota], 0.12));
    // Cabides
    const cab = [
      ["s20-body-rn", 0.5, "bodyCurto", COR.branco],
      ["s20-body-p-curta", 0.86, "bodyCurto", COR.salvia],
      ["s20-body-p-longa", 1.22, "bodyLongo", COR.mostarda],
      ["s21-macacao", 1.58, "macacao", COR.greige],
      ["s21-calca", 1.94, "calca", COR.terracota],
      ["s21-casaco", 2.3, "casaco", COR.cinza]
    ];
    cab.forEach(([id, x, forma, cor]) => { s += parte("roupas", [id], roupa(x, 0.65, 4.42, forma, cor)); });
    // Topo e lateral direita (armário aberto, sem portas, para ver as roupinhas)
    let t = box(X0, 0, 4.8, X1 - X0, Y1 + 0.02, 0.25, casco);
    t += box(X1 - 0.12, 0, 0, 0.12, Y1, 5.05, casco);
    s += parte("roupas", ["s18-guarda-roupa"], t);
    return s;
  }

  /* ---------- Mala da maternidade ---------- */
  function mala() {
    let m = sombra(3.1, 0.75, 0.5, 0.35);
    m += poly(ringX(3.42, 0.5, 0.1, 0.08), "#555");
    m += poly(ringX(3.42, 0.8, 0.1, 0.08), "#555");
    m += box(2.8, 0.4, 0.12, 0.62, 0.48, 1.35, COR.salviaEsc);
    m += line([2.8, 0.88, 0.4], [3.42, 0.88, 0.4], shade(COR.salviaEsc, -0.2), 0.8) + line([2.8, 0.88, 1.2], [3.42, 0.88, 1.2], shade(COR.salviaEsc, -0.2), 0.8);
    m += pline([[2.95, 0.64, 1.47], [2.95, 0.64, 1.9], [3.27, 0.64, 1.9], [3.27, 0.64, 1.47]], COR.metal, 1.6);
    m += rectX(3.43, 0.5, 0.7, 0.75, 1.0, COR.mostarda, { stroke: "none" });
    return parte("mala", ["s32-mala-bebe", "s33-mala-mae"], m);
  }

  /* ---------- Cestos e lixeira ---------- */
  function cestos() {
    let m = sombra(4.0, 1.1, 0.9, 0.7);
    m += cil(3.75, 0.8, 0, 0.85, 0.45, 0.45, COR.madeira);
    for (let z = 0.2; z < 0.85; z += 0.2) m += poly(ring(3.75, 0.8, z, 0.455, 0.455), "none", { stroke: COR.madeiraEsc, sw: 0.5 });
    m += poly(ring(3.75, 0.8, 0.85, 0.36, 0.36), shade(COR.madeira, -0.25));
    m += cil(4.35, 1.6, 0, 0.6, 0.38, 0.38, COR.greige);
    m += poly(ring(4.35, 1.6, 0.6, 0.3, 0.3), shade(COR.greige, -0.2));
    m += planeZ(0.62, [[4.2, 1.45], [4.55, 1.5], [4.5, 1.75], [4.15, 1.7]], COR.salvia);
    return parte("cestos", ["s18-organizadores"], m);
  }
  function lixeira() {
    let m = sombra(4.85, 0.7, 0.4, 0.4);
    m += cil(4.85, 0.65, 0, 1.0, 0.3, 0.3, "#e9e4dc");
    m += cil(4.85, 0.65, 1.0, 1.1, 0.33, 0.33, COR.salvia);
    m += line([4.75, 0.65, 1.12], [4.95, 0.65, 1.12], COR.metal, 1.5);
    return parte("lixeira", ["s28-lixeira"], m);
  }

  /* ---------- Cômoda com trocador e itens de higiene ---------- */
  function trocador() {
    let s = "";
    let m = sombra(6.9, 1.2, 2.3, 1.1);
    [[5.1, 0.25], [8.6, 0.25], [5.1, 1.75], [8.6, 1.75]].forEach(([x, y]) => { m += box(x, y, 0, 0.12, 0.12, 0.28, COR.madeira); });
    m += box(5.0, 0.15, 0.28, 3.8, 1.75, 2.72, COR.offwhite);
    [[5.15, 6.8], [6.95, 8.65]].forEach(([x0, x1]) => {
      [[0.45, 1.25], [1.35, 2.1], [2.2, 2.85]].forEach(([z0, z1]) => {
        m += rectY(1.91, x0, x1, z0, z1, shade(COR.offwhite, -0.03), { stroke: "#e0d6c8", sw: 0.9 });
        m += poly(ringY(1.93, (x0 + x1) / 2, (z0 + z1) / 2, 0.07), COR.madeira);
      });
    });
    // trocador (colchonete com bordas)
    m += box(5.15, 0.3, 3.0, 2.15, 1.45, 0.3, COR.salvia);
    m += planeZ(3.31, [[5.35, 0.5], [7.1, 0.5], [7.1, 1.55], [5.35, 1.55]], "#e4eee8", { stroke: "none" });
    m += box(5.15, 1.6, 3.0, 2.15, 0.15, 0.45, shade(COR.salvia, -0.05));
    s += parte("trocador", ["s18-trocador"], m);
    // itens em cima da cômoda (fundo → frente)
    s += parte("trocador", ["s24-sabonete"], cil(7.55, 0.5, 3.0, 3.5, 0.14, 0.14, "#f3e3c7") + line([7.55, 0.5, 3.5], [7.55, 0.5, 3.72], COR.metal, 1.6) + line([7.55, 0.5, 3.72], [7.72, 0.5, 3.72], COR.metal, 1.6));
    s += parte("trocador", ["s25-coto"], cil(7.95, 0.5, 3.0, 3.55, 0.12, 0.12, "#dfeef2") + cil(7.95, 0.5, 3.55, 3.68, 0.07, 0.07, "#4f6d7a"));
    s += parte("trocador", ["s25-algodao"], cil(8.4, 0.55, 3.0, 3.35, 0.22, 0.22, "#f2eff0") + poly(ring(8.4, 0.55, 3.36, 0.17, 0.17), COR.branco) + cil(8.4, 0.55, 3.35, 3.42, 0.23, 0.23, COR.terracota));
    s += parte("trocador", ["s28-lenco"], box(8.0, 0.95, 3.0, 0.65, 0.5, 0.24, "#f5f8f6") + planeZ(3.25, [[8.15, 1.1], [8.5, 1.1], [8.5, 1.3], [8.15, 1.3]], COR.salviaEsc, { stroke: "none" }));
    s += parte("trocador", ["s25-pomada"], box(7.4, 1.0, 3.0, 0.5, 0.18, 0.12, COR.mostarda) + box(7.32, 1.02, 3.02, 0.08, 0.14, 0.08, "#ffffff"));
    s += parte("trocador", ["s25-termometro"], box(7.4, 1.35, 3.0, 0.5, 0.08, 0.05, COR.branco) + box(7.4, 1.35, 3.0, 0.12, 0.08, 0.06, COR.salviaEsc));
    s += parte("trocador", ["s25-escova"], box(8.0, 1.62, 3.0, 0.55, 0.1, 0.07, COR.madeira) + box(8.55, 1.58, 3.0, 0.18, 0.18, 0.14, "#f5efe3"));
    s += parte("trocador", ["s25-unha"], pline([[7.4, 1.58, 3.02], [7.75, 1.72, 3.02]], COR.metal, 1.4) + poly(ring(7.38, 1.7, 3.02, 0.06, 0.06), "none", { stroke: COR.terracota, sw: 1.4 }) + poly(ring(7.48, 1.52, 3.02, 0.06, 0.06), "none", { stroke: COR.terracota, sw: 1.4 }));
    return s;
  }

  /* ---------- Pilha de fraldas ---------- */
  function pacote(z, faixa, rot) {
    let s = box(9.05, 0.2 + (rot ? 0.06 : 0), z, 0.82, 0.68, 0.44, "#f8f6f2");
    s += rectY(0.2 + (rot ? 0.06 : 0) + 0.69, 9.1, 9.82, z + 0.13, z + 0.3, faixa, { stroke: "none" });
    s += rectX(9.88, 0.25 + (rot ? 0.06 : 0), 0.83 + (rot ? 0.06 : 0), z + 0.13, z + 0.3, shade(faixa, -0.08), { stroke: "none" });
    return s;
  }
  function fraldas() {
    let s = parte("fraldas", ["s28-fralda-rn"], sombra(9.45, 0.6, 0.6, 0.5) + pacote(0, COR.mostarda, false));
    s += parte("fraldas", ["s28-fralda-p"], pacote(0.46, COR.salvia, true));
    s += parte("fraldas", ["s28-fralda-p"], pacote(0.92, COR.salvia, false));
    s += parte("fraldas", ["s28-fralda-p"], pacote(1.38, COR.salvia, true));
    s += parte("fraldas", ["pn-fralda-m"], pacote(1.84, COR.terracota, false));
    return s;
  }

  /* ---------- Berço (vazio, como deve ser) ---------- */
  function berco() {
    const x0 = 0.15, x1 = 2.45, y0 = 3.35, y1 = 7.35, zt = 3.3, zb = 0.55, cor = "#efe3d1", barra = "#e2d3bd";
    const poste = (x, y) => box(x - 0.08, y - 0.08, 0, 0.16, 0.16, zt + 0.15, cor);
    let tras = sombra(1.4, 5.35, 1.5, 2.3);
    tras += poste(x0, y0) + poste(x1, y0) + poste(x0, y1);
    for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.3) tras += line([x0, y, zb], [x0, y, zt], barra, 1.6);
    for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.3) tras += line([x, y0, zb], [x, y0, zt], barra, 1.6);
    tras += pline([[x0, y1, zt], [x0, y0, zt], [x1, y0, zt]], cor, 3.2);
    tras += box(x0 + 0.05, y0 + 0.05, zb - 0.05, x1 - x0 - 0.1, y1 - y0 - 0.1, 0.12, COR.madeira);
    let s = parte("berco", ["s16-berco"], tras);
    s += parte("berco", ["s16-colchao", "s16-capa"], box(x0 + 0.1, y0 + 0.1, zb + 0.07, x1 - x0 - 0.2, y1 - y0 - 0.2, 0.42, COR.branco));
    let lencol = box(x0 + 0.1, y0 + 0.1, zb + 0.5, x1 - x0 - 0.2, y1 - y0 - 0.2, 0.06, "#d7e6dd");
    for (let y = y0 + 0.5; y < y1 - 0.3; y += 0.55) for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.55) lencol += poly(ring(x, y, zb + 0.57, 0.05, 0.05, 8), COR.branco, { stroke: "none" });
    s += parte("berco", ["s17-lencol"], lencol);
    let frente = "";
    for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.3) frente += line([x1, y, zb], [x1, y, zt], barra, 1.6);
    for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.3) frente += line([x, y1, zb], [x, y1, zt], barra, 1.6);
    frente += pline([[x0, y1, zt], [x1, y1, zt], [x1, y0, zt]], cor, 3.2);
    frente += pline([[x0, y1, zb], [x1, y1, zb], [x1, y0, zb]], cor, 2.4);
    frente += poste(x1, y1);
    s += parte("berco", ["s16-berco"], frente);
    return s;
  }

  /* ---------- Bebê-conforto ---------- */
  function bebeConforto() {
    let m = sombra(3.85, 3.25, 0.8, 0.7);
    m += box(3.3, 2.75, 0, 1.0, 1.05, 0.18, "#9c968f");
    m += extrudeX(3.32, 4.28, [[2.78, 0.2], [3.75, 0.2], [3.95, 0.5], [3.88, 0.85], [3.55, 0.68], [3.1, 0.6], [2.98, 1.35], [2.72, 1.45], [2.62, 0.7]], COR.salviaEsc);
    m += planeZ(0.62, [[3.42, 3.15], [4.18, 3.15], [4.18, 3.5], [3.42, 3.5]], shade(COR.salvia, 0.3), { stroke: "none" });
    m += pline([[3.3, 3.25, 0.75], [3.3, 3.25, 2.05], [4.3, 3.25, 2.05], [4.3, 3.25, 0.75]], "#7d7873", 2.6);
    return parte("carro", ["s26-bebe-conforto"], m);
  }

  /* ---------- Banho ---------- */
  function banho() {
    let s = "";
    let m = sombra(8.8, 3.2, 1.2, 0.8);
    m += line([7.95, 2.7, 0], [9.65, 3.7, 2.3], COR.madeira, 2.6) + line([9.65, 2.7, 0], [7.95, 3.7, 2.3], COR.madeira, 2.6);
    m += line([7.95, 3.7, 0], [9.65, 2.7, 2.3], COR.madeiraEsc, 2.6) + line([9.65, 3.7, 0], [7.95, 2.7, 2.3], COR.madeiraEsc, 2.6);
    m += cil(8.8, 3.2, 2.3, 3.0, 1.0, 0.62, "#f3efe8", 1.04);
    m += poly(ring(8.8, 3.2, 2.95, 0.86, 0.5), COR.agua, { stroke: "#bcd8e0" });
    s += parte("banho", ["s24-banheira"], m);
    // patinho = termômetro de banho
    s += parte("banho", ["s24-termometro"], poly(ring(8.55, 3.05, 2.97, 0.17, 0.11), "#f2cf72") + cil(8.62, 3.05, 2.97, 3.17, 0.08, 0.08, "#f2cf72") + poly(ring(8.7, 3.05, 3.12, 0.04, 0.03, 6), "#e59a5a", { stroke: "none" }));
    // toalha com capuz pendurada na borda
    s += parte("banho", ["s24-toalha"], planeZ(3.02, [[8.35, 3.45], [9.25, 3.45], [9.25, 3.86], [8.35, 3.86]], COR.mostarda) + planeY(3.87, [[8.35, 3.0], [9.25, 3.0], [9.3, 2.05], [9.05, 1.95], [8.8, 2.08], [8.55, 1.95], [8.3, 2.05]], COR.mostarda) + planeY(3.88, [[8.35, 3.0], [8.75, 3.0], [8.35, 2.6]], shade(COR.mostarda, -0.1)));
    return s;
  }

  /* ---------- Cantinho da amamentação ---------- */
  function poltrona() {
    let s = "";
    const c = COR.linho;
    let m = sombra(4.3, 6.7, 1.5, 1.3);
    [[3.25, 5.65], [5.3, 5.65], [3.25, 7.45], [5.3, 7.45]].forEach(([x, y]) => { m += box(x, y, 0, 0.12, 0.12, 0.35, COR.madeiraEsc); });
    m += box(3.2, 5.55, 0.35, 2.25, 0.45, 2.3, c);
    m += box(3.2, 6.0, 0.35, 0.38, 1.6, 1.2, c);
    m += box(3.58, 6.0, 0.35, 1.49, 1.6, 0.55, shade(c, 0.05));
    m += box(3.62, 6.02, 0.9, 1.42, 1.5, 0.12, shade(c, 0.12));
    m += box(5.07, 6.0, 0.35, 0.38, 1.6, 1.2, c);
    s += parte("poltrona", ["s18-poltrona"], m);
    // almofada de amamentação (formato de "U" visto de cima)
    s += parte("poltrona", ["s30-almofada"], cil(4.32, 6.65, 1.02, 1.3, 0.62, 0.55, COR.salvia) + poly(ring(4.32, 6.75, 1.31, 0.28, 0.3), shade(c, 0.1)) + planeZ(1.31, [[4.12, 6.9], [4.52, 6.9], [4.52, 7.25], [4.12, 7.25]], shade(c, 0.1), { stroke: "none" }));
    // manta dobrada sobre o braço
    let manta = planeZ(1.57, [[5.05, 6.2], [5.47, 6.2], [5.47, 7.1], [5.05, 7.1]], COR.terracota);
    manta += planeX(5.47, [[6.2, 1.57], [7.1, 1.57], [7.12, 0.6], [6.85, 0.5], [6.6, 0.62], [6.4, 0.52], [6.18, 0.62]], shade(COR.terracota, -0.05));
    for (let y = 6.35; y < 7.0; y += 0.22) manta += line([5.48, y, 1.55], [5.48, y, 0.65], shade(COR.terracota, 0.25), 0.8);
    s += parte("poltrona", ["s23-manta"], manta);
    return s;
  }
  function luz() {
    let m = sombra(6.15, 5.2, 0.35, 0.35);
    m += `<g class="brilho">${poly(ring(6.15, 5.2, 0.02, 1.2, 1.2, 30), "rgba(255,226,160,0.35)", { stroke: "none" })}</g>`;
    m += cil(6.15, 5.2, 0, 0.08, 0.28, 0.28, COR.madeiraEsc);
    m += line([6.15, 5.2, 0.08], [6.15, 5.2, 3.2], COR.madeiraEsc, 1.8);
    m += cil(6.15, 5.2, 3.0, 3.7, 0.45, 0.45, "#f7ead0", 0.65);
    return parte("luz", ["s18-luminaria"], m);
  }

  /* ---------- Passeio: bolsa, carrinho e sling ---------- */
  function bolsa() {
    let m = sombra(6.75, 7.25, 0.55, 0.35);
    m += box(6.35, 7.0, 0, 0.85, 0.5, 0.75, "#c9ae8e");
    m += planeY(7.51, [[6.35, 0.75], [7.2, 0.75], [7.2, 0.45], [6.78, 0.35], [6.35, 0.45]], shade("#c9ae8e", -0.12));
    m += pline([[6.5, 7.25, 0.75], [6.6, 7.25, 1.15], [6.95, 7.25, 1.15], [7.05, 7.25, 0.75]], "#8f7559", 1.8);
    return parte("passeio", ["s27-bolsa"], m);
  }
  function carrinho() {
    let s = "";
    const roda = (x, y) => poly(ringX(x, y, 0.38, 0.36), "#5f5a57") + poly(ringX(x + 0.01, y, 0.38, 0.16), "#bdb6ae");
    let m = sombra(8.8, 6.4, 1.3, 1.5);
    m += roda(7.9, 5.3) + roda(7.9, 7.3);
    m += line([7.95, 5.3, 0.38], [8.2, 6.3, 1.5], COR.metal, 1.6) + line([7.95, 7.3, 0.38], [8.2, 6.3, 1.5], COR.metal, 1.6);
    m += line([9.65, 5.3, 0.38], [9.4, 6.3, 1.5], COR.metal, 1.6) + line([9.65, 7.3, 0.38], [9.4, 6.3, 1.5], COR.metal, 1.6);
    // moisés
    m += box(7.95, 5.3, 1.5, 1.7, 2.0, 0.75, "#e3ebe6");
    m += planeZ(2.26, [[8.1, 5.45], [9.5, 5.45], [9.5, 7.15], [8.1, 7.15]], "#f4f7f5", { stroke: "none" });
    // capota
    const arco = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; arco.push([5.3 + 1.05 * Math.cos(a), 2.25 + 1.0 * Math.sin(a)]); }
    const capota = [[5.3, 2.25], ...arco];
    m += planeX(7.95, capota, shade(COR.salviaEsc, -0.15));
    for (let i = 0; i < arco.length - 1; i++) {
      const [ya, za] = arco[i], [yb, zb] = arco[i + 1];
      m += poly([[7.95, ya, za], [9.65, ya, za], [9.65, yb, zb], [7.95, yb, zb]], shade(COR.salviaEsc, 0.05 + i * 0.02));
    }
    m += planeX(9.65, capota, COR.salviaEsc);
    // alça
    m += pline([[8.0, 7.3, 2.25], [8.0, 7.95, 3.4]], "#6f6a66", 2) + pline([[9.6, 7.3, 2.25], [9.6, 7.95, 3.4]], "#6f6a66", 2);
    m += line([8.0, 7.95, 3.4], [9.6, 7.95, 3.4], "#4f4b48", 3.2);
    m += roda(9.65, 5.3) + roda(9.65, 7.3);
    s += parte("passeio", ["s27-carrinho"], m);
    // sling pendurado na alça
    s += parte("passeio", ["s27-sling"], planeY(7.97, [[8.45, 3.38], [9.05, 3.38], [9.1, 2.6], [8.95, 2.35], [8.75, 2.45], [8.55, 2.3], [8.4, 2.6]], COR.mostarda) + line([8.5, 7.98, 3.0], [9.0, 7.98, 3.0], shade(COR.mostarda, -0.2), 0.8));
    return s;
  }

  /* ---------- Contorno grosso (estilo maquete) ---------- */
  function contorno() {
    return `<polygon points="${pts([[0, 0, H], [W, 0, H], [W, 0, 0], [W, D, 0], [0, D, 0], [0, D, H]])}" fill="none" stroke="${COR.contorno}" stroke-width="7" stroke-linejoin="round"/>`;
  }

  /* ---------- Render ---------- */
  function render(feito, chegou = new Set()) {
    ctx = { n: 0, feito, chegou, itensPorPeca: new Map(Object.keys(PECAS).map(k => [k, new Set()])) };
    const corpo =
      cenario() + guardaRoupa() + mala() + cestos() + lixeira() + trocador() + fraldas() +
      berco() + bebeConforto() + banho() + poltrona() + luz() + bolsa() + carrinho() + contorno();
    const svg = `<svg class="quarto-svg" viewBox="-185 -185 410 418" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Quarto do bebê em vista isométrica">
      <defs><filter id="q-desat"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="0.55" intercept="0.42"/><feFuncG type="linear" slope="0.55" intercept="0.42"/><feFuncB type="linear" slope="0.55" intercept="0.42"/></feComponentTransfer></filter></defs>
      ${corpo}</svg>`;
    const pecas = Object.entries(PECAS).map(([id, p]) => {
      const itens = [...ctx.itensPorPeca.get(id)];
      const feitos = itens.filter(feito).length;
      return { id, ...p, itens, feitos, pct: itens.length ? Math.round((feitos / itens.length) * 100) : 0 };
    });
    return { svg, pecas };
  }

  return { render, PECAS };
})();

if (typeof module !== "undefined") module.exports = { Quarto };
