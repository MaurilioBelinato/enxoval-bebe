/*
 * app.js — Enxoval & Mamadas
 * App 100% local (sem servidor, sem conta): todos os dados ficam no localStorage do aparelho.
 * Depende de: data.js (FONTES, TIPOS, CRONOGRAMA, POS_NASCIMENTO, MAMADAS_INFO)
 *             desenvolvimento.js (DESENVOLVIMENTO, FONTES_DESENVOLVIMENTO)
 */
(() => {
  "use strict";

  /* ------------------------------------------------------------------ *
   * Estado e persistência
   * ------------------------------------------------------------------ */
  const CHAVE = "enxoval-mamadas-v1";
  const VERSAO = 1;
  const DIA_MS = 86400000;

  const estadoPadrao = () => ({
    versao: VERSAO,
    config: { dum: "", dpp: "", nome: "", nascimento: "" },
    checks: {},        // { itemId: { feito: bool, valor: number|null, em: ms } }
    custom: [],        // itens próprios: { id, semana, t, txt, qtd }
    mamadas: [],       // { id, inicio, fim, lados: {E,D,M} (segundos), ultimo, ml, obs }
    fraldas: [],       // { id, ts, tipo: 'xixi'|'coco'|'ambos' }
    timer: null,       // { segs: [{ lado, ini, fim }], pausado: bool }
    prefs: { aba: "", filtro: "todos", ocultarFeitos: false }
  });

  let S = carregar();

  function carregar() {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (!bruto) return estadoPadrao();
      const dados = JSON.parse(bruto);
      return mesclar(estadoPadrao(), dados);
    } catch (e) {
      console.warn("Falha ao ler dados; iniciando vazio.", e);
      return estadoPadrao();
    }
  }
  function mesclar(base, dados) {
    const r = { ...base, ...dados };
    r.config = { ...base.config, ...(dados.config || {}) };
    r.prefs = { ...base.prefs, ...(dados.prefs || {}) };
    ["mamadas", "fraldas", "custom"].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
    if (typeof r.checks !== "object" || !r.checks) r.checks = {};
    return r;
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(S)); }
    catch (e) { toast("Não foi possível salvar (armazenamento cheio ou bloqueado)."); }
  }

  /* ------------------------------------------------------------------ *
   * Utilitários
   * ------------------------------------------------------------------ */
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");

  function parseData(str) {               // "AAAA-MM-DD" -> Date local à meia-noite
    if (!str) return null;
    const [a, m, d] = str.split("-").map(Number);
    if (!a || !m || !d) return null;
    return new Date(a, m - 1, d);
  }
  const hoje0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const inicioDia = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const diasEntre = (a, b) => Math.round((b - a) / DIA_MS);
  const fmtData = d => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  const fmtDataLonga = d => d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  const fmtHora = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const paraDatetimeLocal = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  function fmtCron(seg) {
    seg = Math.max(0, Math.floor(seg));
    const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  function fmtDur(seg) {                   // 754 -> "12 min" | 4000 -> "1h 07min"
    const min = Math.round(seg / 60);
    if (min < 60) return `${min} min`;
    return `${Math.floor(min / 60)}h ${pad(min % 60)}min`;
  }
  function fmtPeso(g) {
    if (g == null) return "< 1 g";
    return g >= 1000 ? `${(g / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg` : `${g} g`;
  }
  const fmtCm = cm => `${cm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm`;

  let toastTimer;
  function toast(msg, acao) {
    const t = $("#toast");
    t.innerHTML = esc(msg) + (acao ? ` <button class="btn texto" id="toast-acao" style="color:inherit;min-height:0;padding:0 0 0 8px;pointer-events:auto;text-decoration:underline">${esc(acao.rotulo)}</button>` : "");
    t.style.pointerEvents = acao ? "auto" : "none";
    t.classList.add("mostrar");
    if (acao) $("#toast-acao").onclick = () => { acao.fn(); t.classList.remove("mostrar"); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("mostrar"), acao ? 5000 : 2600);
  }
  function vibrar(ms = 15) { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} }

  function baixar(nome, conteudo, tipo) {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: nome });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ------------------------------------------------------------------ *
   * Cálculos da gestação
   * ------------------------------------------------------------------ */
  function getDUM() {
    const dpp = parseData(S.config.dpp);
    if (dpp) return new Date(dpp.getTime() - 280 * DIA_MS);
    return parseData(S.config.dum);
  }
  function getDPP() {
    const dum = getDUM();
    return dum ? new Date(dum.getTime() + 280 * DIA_MS) : null;
  }
  function gestacao() {
    const dum = getDUM();
    if (!dum) return null;
    const dias = diasEntre(dum.getTime(), hoje0().getTime());
    return { dias, semanas: Math.floor(dias / 7), resto: dias % 7, dpp: getDPP() };
  }
  const nascido = () => !!parseData(S.config.nascimento);
  function idadeBebe() {
    const n = parseData(S.config.nascimento);
    if (!n) return null;
    const dias = diasEntre(n.getTime(), hoje0().getTime());
    return { dias, semanas: Math.floor(dias / 7), resto: dias % 7 };
  }
  function trimestre(sem) { return sem < 14 ? 1 : sem < 28 ? 2 : 3; }
  function estacaoDoMes(m) {               // hemisfério sul
    if (m === 11 || m <= 1) return { nome: "verão", dica: "priorize bodies de manga curta, tecidos leves de algodão e poucas mantas." };
    if (m <= 4) return { nome: "outono", dica: "misture manga curta e longa; tenha casaquinhos e um saco de dormir leve." };
    if (m <= 7) return { nome: "inverno", dica: "priorize macacões, manga longa, meias, toucas e saco de dormir mais grosso (evite cobertores soltos no berço)." };
    return { nome: "primavera", dica: "misture manga curta e longa; tecidos em camadas ajudam nas variações de temperatura." };
  }

  /* ------------------------------------------------------------------ *
   * Navegação entre abas
   * ------------------------------------------------------------------ */
  function irPara(aba, guardar = true) {
    $$(".aba").forEach(s => s.hidden = s.dataset.aba !== aba);
    $$(".abas button").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === aba));
    if (guardar) { S.prefs.aba = aba; salvar(); }
    window.scrollTo(0, 0);
    renderAba(aba);
  }
  function renderAba(aba) {
    if (aba === "bebe") renderBebe();
    if (aba === "enxoval") { renderEnxoval(); rolarParaSemanaAtual(); }
    if (aba === "mamadas") renderMamadas();
    if (aba === "ajustes") renderAjustes();
  }
  function renderTopo() {
    const g = gestacao(), id = idadeBebe();
    const nome = S.config.nome ? esc(S.config.nome) : "";
    $("#titulo-app").innerHTML = nome ? `${nome} 💗` : "Enxoval &amp; Mamadas";
    let sub = "";
    if (id) sub = id.dias < 0 ? "" : `${id.dias === 0 ? "Nasceu hoje!" : `${id.semanas} sem ${id.resto} d de vida`}`;
    else if (g) sub = `${g.semanas} semanas e ${g.resto} dia${g.resto === 1 ? "" : "s"} · DPP ${fmtData(g.dpp)}`;
    $("#subtitulo").textContent = sub;
  }

  /* ------------------------------------------------------------------ *
   * ABA BEBÊ — como está o bebê, tamanho e fruta
   * ------------------------------------------------------------------ */
  let semanaVista = null;

  function renderBebe() {
    renderTopo();
    const g = gestacao();
    $("#sem-config").hidden = !!g || nascido();
    $("#painel-bebe").hidden = !g || nascido();
    const pn = $("#painel-nascido");
    pn.hidden = !nascido();
    if (nascido()) { renderNascido(pn); return; }
    if (!g) return;

    if (semanaVista == null) semanaVista = Math.min(42, Math.max(4, g.semanas));
    const sem = semanaVista;
    const d = DESENVOLVIMENTO[sem];
    const atual = sem === Math.min(42, Math.max(4, g.semanas));

    $("#fruta-emoji").textContent = d.emoji;
    $("#ig-texto").textContent = atual
      ? (g.semanas < 4 ? "Semana 4 (em breve)" : `${g.semanas} semanas e ${g.resto} dia${g.resto === 1 ? "" : "s"}`)
      : `Semana ${sem}`;
    $("#fruta-nome").innerHTML = `Do tamanho de ${artigo(d.fruta)} <b>${esc(d.fruta)}</b>`;
    $("#medida-cm").textContent = fmtCm(d.cm);
    $("#medida-cm-rot").textContent = sem < 20 ? "cabeça–nádegas" : "cabeça–pés";
    $("#medida-g").textContent = fmtPeso(d.g);
    $("#marco-texto").textContent = d.marco;
    $("#sem-ver").textContent = atual ? `Semana ${sem} · agora` : `Semana ${sem}`;
    $("#sem-ant").disabled = sem <= 4;
    $("#sem-prox").disabled = sem >= 42;

    const tri = trimestre(g.semanas);
    $("#trimestre-texto").innerHTML = `<b>${tri}º trimestre</b>`;
    const faltam = diasEntre(hoje0().getTime(), g.dpp.getTime());
    $("#faltam-texto").textContent = faltam > 0 ? `faltam ${faltam} dias` : faltam === 0 ? "é hoje a DPP!" : `${-faltam} dias após a DPP`;
    const pct = Math.min(100, (g.dias / 280) * 100);
    $("#barra-gestacao > span").style.width = pct + "%";
    $("#barra-gestacao").setAttribute("aria-valuenow", g.semanas);
    const est = estacaoDoMes(g.dpp.getMonth());
    $("#clima-dica").textContent = `O bebê deve nascer no ${est.nome} (${fmtData(g.dpp)}): ${est.dica}`;

    // Resumo do enxoval da semana atual
    const semEnx = Math.min(40, Math.max(12, g.semanas));
    const itens = itensDaSemana(semEnx);
    const pend = itens.filter(i => !feito(i.id));
    const atrasados = itensAtrasados(g.semanas).length;
    $("#resumo-semana").innerHTML = `
      <h3>🧺 Enxoval da semana ${semEnx}: ${esc(CRONOGRAMA[semEnx]?.titulo || "")}</h3>
      ${pend.length ? `<ul class="pequeno" style="padding-left:18px;margin:6px 0">${pend.slice(0, 5).map(i => `<li>${TIPOS[i.t].emoji} ${esc(i.txt)}</li>`).join("")}</ul>` : `<p class="pequeno ok">Tudo feito nesta semana! 🎉</p>`}
      ${atrasados ? `<p class="pequeno atencao">${atrasados} item(ns) pendente(s) de semanas anteriores.</p>` : ""}
      <button class="btn full" style="width:100%" data-ir-aba="enxoval">Abrir enxoval</button>`;
  }
  function artigo(fruta) {
    const fem = /^(semente|uva|framboesa|azeitona|maçã|manga|cenoura|espiga|couve|berinjela|abóbora|melancia|acelga|romã)/i.test(fruta);
    return fem ? "uma" : "um";
  }
  function renderNascido(el) {
    const id = idadeBebe();
    const nome = S.config.nome || "O bebê";
    const n = parseData(S.config.nascimento);
    const pend = POS_NASCIMENTO.itens.filter(i => !feito(i.id)).length;
    el.innerHTML = `
      <h2>👶 ${esc(nome)} chegou!</h2>
      <p>Nasceu em ${esc(fmtDataLonga(n))}. ${id.dias >= 0 ? `Hoje tem <b>${id.dias} dia${id.dias === 1 ? "" : "s"}</b> de vida (${id.semanas} sem ${id.resto} d).` : ""}</p>
      <p class="pequeno">${pend ? `${pend} item(ns) pendente(s) no checklist das primeiras semanas.` : "Checklist das primeiras semanas completo! 🎉"}</p>
      <div class="cron-botoes">
        <button class="btn primario" data-ir-aba="mamadas">🍼 Mamadas</button>
        <button class="btn" data-ir-aba="enxoval">✅ Checklist</button>
      </div>`;
  }

  /* ------------------------------------------------------------------ *
   * ABA ENXOVAL
   * ------------------------------------------------------------------ */
  const feito = id => !!(S.checks[id] && S.checks[id].feito);
  function itensDaSemana(sem) {
    const base = (CRONOGRAMA[sem]?.itens || []);
    const prop = S.custom.filter(c => Number(c.semana) === sem).map(c => ({ ...c, proprio: true }));
    return [...base, ...prop];
  }
  function todasSemanas() {
    const s = new Set(Object.keys(CRONOGRAMA).map(Number));
    S.custom.forEach(c => s.add(Number(c.semana)));
    return [...s].sort((a, b) => a - b);
  }
  function itensAtrasados(semAtual) {
    const r = [];
    todasSemanas().filter(s => s < semAtual).forEach(s => itensDaSemana(s).forEach(i => { if (!feito(i.id)) r.push({ ...i, semana: s }); }));
    return r;
  }
  function todosItens() {
    const r = [];
    todasSemanas().forEach(s => itensDaSemana(s).forEach(i => r.push(i)));
    POS_NASCIMENTO.itens.forEach(i => r.push(i));
    return r;
  }
  function passaFiltro(i) {
    if (S.prefs.filtro !== "todos" && i.t !== S.prefs.filtro) return false;
    if (S.prefs.ocultarFeitos && feito(i.id)) return false;
    return true;
  }

  function htmlItem(i) {
    const c = S.checks[i.id] || {};
    const fontes = (i.f || []).map(f => FONTES[f]).filter(Boolean);
    return `
      <li class="item ${c.feito ? "feito" : ""}" data-id="${esc(i.id)}">
        <div class="item-linha">
          <label>
            <input type="checkbox" data-check="${esc(i.id)}" ${c.feito ? "checked" : ""}>
            <span><span class="item-txt">${esc(i.txt)}</span>
              ${i.qtd ? `<br><span class="qtd">Qtd.: ${esc(i.qtd)}</span>` : ""}
              <span class="tag">${TIPOS[i.t].emoji} ${TIPOS[i.t].nome}</span>
              ${c.valor ? `<span class="tag">${brl(c.valor)}</span>` : ""}
            </span>
          </label>
          <button class="btn-info" data-info="${esc(i.id)}" aria-label="Detalhes">ⓘ</button>
        </div>
        <div class="item-mais" hidden>
          ${i.nota ? `<p style="margin:0 0 4px">${esc(i.nota)}</p>` : ""}
          ${fontes.length ? `<div>${fontes.map(f => `<span class="fonte-ref">📚 ${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.org)}</a>` : esc(f.org)} — ${esc(f.titulo)}</span>`).join("<br>")}</div>` : ""}
          ${i.t === "c" ? `<div class="valor-input">R$ <input type="number" step="0.01" min="0" inputmode="decimal" placeholder="valor pago" data-valor="${esc(i.id)}" value="${c.valor ?? ""}"></div>` : ""}
          ${i.proprio ? `<button class="btn texto" data-remover="${esc(i.id)}">🗑 Remover item</button>` : ""}
        </div>
      </li>`;
  }

  function renderEnxoval() {
    renderTopo();
    renderQuarto();
    const g = gestacao();
    const semAtual = g ? g.semanas : null;

    // Progresso geral
    const todos = todosItens();
    const nFeitos = todos.filter(i => feito(i.id)).length;
    const pct = todos.length ? Math.round(nFeitos / todos.length * 100) : 0;
    $("#enx-pct").textContent = `${pct}% · ${nFeitos}/${todos.length}`;
    $("#enx-barra > span").style.width = pct + "%";
    const gasto = Object.values(S.checks).reduce((s, c) => s + (Number(c.valor) || 0), 0);
    $("#enx-gasto").textContent = gasto ? `Total gasto registrado: ${brl(gasto)}` : "Dica: toque em ⓘ num item de compra para registrar quanto pagou.";

    $$(".filtros .chip[data-filtro]").forEach(b => b.classList.toggle("ativo", b.dataset.filtro === S.prefs.filtro));
    $("#ocultar-feitos").checked = S.prefs.ocultarFeitos;

    // Atrasados
    const atr = semAtual != null ? itensAtrasados(Math.min(semAtual, 41)).filter(passaFiltro) : [];
    $("#enx-atrasados").innerHTML = atr.length ? `
      <details class="card alerta-box semana">
        <summary><b>⏰ Pendentes de semanas anteriores</b><span class="cont pendente">${atr.length}</span></summary>
        <ul>${atr.map(htmlItem).join("")}</ul>
      </details>` : "";

    // Linha do tempo
    let html = "";
    const mostrarPos = nascido() || (semAtual != null && semAtual >= 40);
    if (mostrarPos) html += htmlBlocoSemana("pos", "🎉 " + POS_NASCIMENTO.titulo, POS_NASCIMENTO.itens, nascido(), "atual");

    todasSemanas().forEach(sem => {
      const itens = itensDaSemana(sem);
      let classe = "";
      if (semAtual != null) {
        const semRef = Math.max(12, semAtual);
        if (sem === semRef && !nascido()) classe = "atual";
        else if (sem < semAtual) classe = "passada";
      }
      const titulo = `Semana ${sem} · ${CRONOGRAMA[sem]?.titulo || "Itens próprios"}`;
      html += htmlBlocoSemana(sem, titulo, itens, classe === "atual", classe);
    });
    if (!mostrarPos) html += htmlBlocoSemana("pos", "🎉 Após o nascimento", POS_NASCIMENTO.itens, false, "");
    $("#enx-lista").innerHTML = html || `<p class="mutado">Nenhum item para este filtro.</p>`;
  }
  function rolarParaSemanaAtual() {
    const el = $("#enx-lista .semana.atual");
    if (el) el.scrollIntoView({ block: "start" });
  }
  function htmlBlocoSemana(chave, titulo, itens, aberto, classe) {
    const vis = itens.filter(passaFiltro);
    if (!vis.length) return "";
    const pend = itens.filter(i => !feito(i.id)).length;
    const cont = pend ? `${itens.length - pend}/${itens.length}` : "✓ completo";
    return `
      <details class="card semana ${classe}" data-semana="${chave}" ${aberto ? "open" : ""}>
        <summary><span>${classe === "atual" ? "📍 " : ""}${esc(titulo)}</span><span class="cont ${pend && classe === "passada" ? "pendente" : ""}">${cont}</span></summary>
        <ul>${vis.map(htmlItem).join("")}</ul>
      </details>`;
  }

  /* ---------- Quarto isométrico ---------- */
  const chegouIds = new Set();      // itens recém-marcados → animação de "chegada" no quarto
  let pecasQuarto = [];
  let pecaAberta = null;
  const marcadosNoDialogo = new Set();
  const INDICE = (() => {
    const m = new Map();
    Object.entries(CRONOGRAMA).forEach(([sem, b]) => b.itens.forEach(i => m.set(i.id, { ...i, semana: Number(sem) })));
    POS_NASCIMENTO.itens.forEach(i => m.set(i.id, { ...i, semana: null }));
    return m;
  })();

  function marcar(id, valor) {
    S.checks[id] = { ...(S.checks[id] || {}), feito: valor, em: Date.now() };
    if (valor) chegouIds.add(id);
    salvar(); vibrar(valor ? 25 : 10);
  }

  function renderQuarto() {
    if (typeof Quarto === "undefined") return;
    const r = Quarto.render(feito, chegouIds);
    chegouIds.clear();
    pecasQuarto = r.pecas;
    $("#quarto").innerHTML = r.svg;
    const todos = new Set(r.pecas.flatMap(p => p.itens));
    const nFeitos = [...todos].filter(feito).length;
    const pct = todos.size ? Math.round(nFeitos / todos.size * 100) : 0;
    $("#quarto-pct").textContent = pct + "%";
    $("#quarto-sub").textContent = pct === 100
      ? "Quarto completo! Tudo pronto para receber o bebê. 🎉"
      : `${nFeitos} de ${todos.size} itens do quarto comprados. Toque em um móvel ou objeto para ver o progresso e marcar o que já tem.`;
    $("#quarto-chips").innerHTML = r.pecas.map(p =>
      `<button class="chip ${p.pct === 100 ? "completo" : ""}" data-peca-chip="${p.id}">${p.emoji} ${esc(p.nome)} <b>${p.pct}%</b></button>`).join("");
    if (pecaAberta && $("#dlg-peca").open) renderPeca(pecaAberta);
  }

  function renderPeca(id) {
    const p = pecasQuarto.find(x => x.id === id);
    if (!p) return;
    const itens = p.itens.map(i => INDICE.get(i)).filter(Boolean)
      .sort((a, b) => (a.semana ?? 99) - (b.semana ?? 99));
    const msg = p.pct === 100 ? "Completo! 🎉" : p.pct === 0 ? "Nada comprado ainda" : `${p.feitos} de ${p.itens.length} itens`;
    $("#peca-conteudo").innerHTML = `
      <div class="peca-topo">
        <div class="peca-emoji">${p.emoji}</div>
        <div style="flex:1"><h3 style="margin:0">${esc(p.nome)}</h3><span class="pequeno mutado">${msg}</span></div>
        <div class="peca-pct">${p.pct}%</div>
      </div>
      <div class="barra"><span style="width:${p.pct}%"></span></div>
      <ul class="peca-lista">
        ${itens.map(i => `<li class="${feito(i.id) ? "feito" : ""}"><label>
          <input type="checkbox" data-peca-check="${esc(i.id)}" ${feito(i.id) ? "checked" : ""}>
          <span><span class="txt">${esc(i.txt)}</span>${i.qtd ? `<br><span class="qtd pequeno" style="color:var(--sec);font-weight:600">Qtd.: ${esc(i.qtd)}</span>` : ""}</span>
          <span class="sem">${i.semana ? "sem " + i.semana : "pós-parto"}</span>
        </label></li>`).join("")}
      </ul>`;
  }
  function abrirPeca(id) {
    pecaAberta = id;
    renderPeca(id);
    $$("#quarto .parte").forEach(g => g.classList.toggle("foco", g.dataset.peca === id));
    $("#dlg-peca").showModal();
  }

  function onEnxovalClick(e) {
    const parteEl = e.target.closest("#quarto .parte");
    if (parteEl) { abrirPeca(parteEl.dataset.peca); return; }
    const chip = e.target.closest("[data-peca-chip]");
    if (chip) { abrirPeca(chip.dataset.pecaChip); return; }
    const info = e.target.closest("[data-info]");
    if (info) {
      const mais = info.closest(".item").querySelector(".item-mais");
      mais.hidden = !mais.hidden;
      return;
    }
    const rem = e.target.closest("[data-remover]");
    if (rem) {
      const id = rem.dataset.remover;
      S.custom = S.custom.filter(c => c.id !== id);
      delete S.checks[id];
      salvar(); renderEnxoval(); toast("Item removido");
    }
  }
  function onEnxovalChange(e) {
    const chk = e.target.closest("[data-check]");
    if (chk) {
      const id = chk.dataset.check;
      marcar(id, chk.checked);
      // atualiza só a aparência para não fechar os blocos abertos
      chk.closest(".item").classList.toggle("feito", chk.checked);
      atualizarContagensEnxoval();
      return;
    }
    const val = e.target.closest("[data-valor]");
    if (val) {
      const id = val.dataset.valor;
      const v = parseFloat(String(val.value).replace(",", "."));
      S.checks[id] = { ...(S.checks[id] || {}), valor: isFinite(v) && v > 0 ? v : null };
      salvar(); atualizarContagensEnxoval();
    }
  }
  function atualizarContagensEnxoval() {
    // re-renderiza preservando quais blocos estavam abertos
    const abertos = new Set($$("#aba-enxoval details[open]").map(d => d.dataset.semana || d.id || ""));
    const infosAbertos = new Set($$(".item-mais:not([hidden])").map(m => m.closest(".item").dataset.id));
    renderEnxoval();
    $$("#aba-enxoval details.semana").forEach(d => { if (abertos.has(d.dataset.semana)) d.open = true; });
    $$(".item").forEach(li => { if (infosAbertos.has(li.dataset.id)) li.querySelector(".item-mais").hidden = false; });
  }

  /* ------------------------------------------------------------------ *
   * ABA MAMADAS — cronômetro, registro rápido, fraldas e histórico
   * ------------------------------------------------------------------ */
  const NOME_LADO = { E: "Esquerdo", D: "Direito", M: "Mamadeira", A: "Ambos" };
  let diaOffset = 0;

  const durMamada = m => (m.lados.E || 0) + (m.lados.D || 0) + (m.lados.M || 0);
  const ordenadas = () => [...S.mamadas].sort((a, b) => a.inicio - b.inicio);

  function segundosTimer(t = S.timer, ate = Date.now()) {
    const r = { E: 0, D: 0, M: 0, total: 0 };
    if (!t) return r;
    t.segs.forEach(s => {
      const dur = ((s.fim ?? ate) - s.ini) / 1000;
      r[s.lado] += dur; r.total += dur;
    });
    return r;
  }
  const segAtivo = () => S.timer && S.timer.segs.find(s => s.fim == null);

  function iniciarTimer(lado) {
    if (S.timer) { trocarPara(lado); return; }
    S.timer = { segs: [{ lado, ini: Date.now(), fim: null }], pausado: false };
    salvar(); vibrar(30); renderMamadas();
  }
  function trocarPara(lado) {
    const ag = Date.now();
    const at = segAtivo();
    if (at) at.fim = ag;
    S.timer.segs.push({ lado, ini: ag, fim: null });
    S.timer.pausado = false;
    salvar(); vibrar(); renderMamadas();
  }
  function trocarLado() {
    const at = segAtivo() || S.timer.segs[S.timer.segs.length - 1];
    trocarPara(at.lado === "E" ? "D" : "E");
  }
  function pausarRetomar() {
    if (!S.timer) return;
    if (S.timer.pausado) {
      const ult = S.timer.segs[S.timer.segs.length - 1];
      S.timer.segs.push({ lado: ult.lado, ini: Date.now(), fim: null });
      S.timer.pausado = false;
    } else {
      const at = segAtivo(); if (at) at.fim = Date.now();
      S.timer.pausado = true;
    }
    salvar(); renderMamadas();
  }
  function finalizarTimer() {
    if (!S.timer) return;
    const ag = Date.now();
    const at = segAtivo(); if (at) at.fim = ag;
    const seg = segundosTimer(S.timer, ag);
    const t = S.timer;
    S.timer = null;
    if (seg.total < 10) { salvar(); renderMamadas(); toast("Mamada muito curta — não registrada."); return; }
    const ultSeg = t.segs[t.segs.length - 1];
    const m = {
      id: uid(), inicio: t.segs[0].ini, fim: ultSeg.fim,
      lados: { E: Math.round(seg.E), D: Math.round(seg.D), M: Math.round(seg.M) },
      ultimo: ultSeg.lado, ml: null, obs: ""
    };
    S.mamadas.push(m);
    salvar(); vibrar(40); diaOffset = 0; renderMamadas();
    toast(`Mamada de ${fmtDur(durMamada(m))} registrada`, { rotulo: "Editar", fn: () => abrirEdicao(m.id) });
  }
  function cancelarTimer() {
    if (!S.timer) return;
    if (!confirm("Descartar esta mamada sem salvar?")) return;
    S.timer = null; salvar(); renderMamadas();
  }

  function adicionarRapido({ lado, min, fimTs, ml, obs }) {
    const seg = Math.round(min * 60);
    const lados = { E: 0, D: 0, M: 0 };
    let ultimo = lado;
    if (lado === "A") { lados.E = Math.round(seg / 2); lados.D = seg - lados.E; ultimo = "D"; }
    else lados[lado] = seg;
    const fim = fimTs ?? Date.now();
    const m = { id: uid(), inicio: fim - seg * 1000, fim, lados, ultimo, ml: ml || null, obs: obs || "" };
    S.mamadas.push(m);
    salvar(); vibrar(30);
    return m;
  }

  function sugestaoLado() {
    const peito = ordenadas().filter(m => (m.lados.E || 0) + (m.lados.D || 0) > 0);
    const ult = peito[peito.length - 1];
    if (!ult) return null;
    const usouE = (ult.lados.E || 0) > 0, usouD = (ult.lados.D || 0) > 0;
    if (usouE && usouD) return ult.ultimo === "M" ? null : ult.ultimo;   // ambos: recomeça pelo último
    return usouE ? "D" : "E";                                            // um só: oferece o outro
  }

  function registrarFralda(tipo) {
    const f = { id: uid(), ts: Date.now(), tipo };
    S.fraldas.push(f); salvar(); vibrar();
    renderMamadas();
    toast(`Fralda registrada: ${tipo === "xixi" ? "💧 xixi" : tipo === "coco" ? "💩 cocô" : "💧💩 ambos"}`, {
      rotulo: "Desfazer", fn: () => { S.fraldas = S.fraldas.filter(x => x.id !== f.id); salvar(); renderMamadas(); }
    });
  }

  function renderCronometro() {
    const box = $("#cronometro");
    const t = S.timer;
    $("#cron-idle").hidden = !!t;
    $("#cron-ativo").hidden = !t;
    box.classList.toggle("cron-ativo", !!t && !t.pausado);
    box.classList.toggle("pausado", !!t && t.pausado);
    const seg = segundosTimer();
    $("#cron-tempo").textContent = fmtCron(seg.total);
    if (t) {
      const at = segAtivo();
      $("#cron-status").textContent = t.pausado ? "Pausado" : `Mamando no lado ${NOME_LADO[at.lado].toLowerCase()} · desde ${fmtHora(t.segs[0].ini)}`;
      $("#btn-pausar").textContent = t.pausado ? "▶ Retomar" : "⏸ Pausar";
      $("#cron-lados").textContent = `Esquerdo ${fmtCron(seg.E)} · Direito ${fmtCron(seg.D)}`;
      $("#sugestao-lado").textContent = "";
    } else {
      $("#cron-status").textContent = "Toque no lado para começar";
      $("#cron-lados").textContent = "";
      const sug = sugestaoLado();
      $("#sugestao-lado").textContent = sug ? `Sugestão: começar pelo ${NOME_LADO[sug].toLowerCase()}` : "";
      $$("[data-iniciar]").forEach(b => b.classList.toggle("sugerido", b.dataset.iniciar === sug));
    }
  }

  function renderMamadas() {
    renderTopo();
    renderCronometro();

    // Hora padrão do registro rápido
    const fh = $("#form-rapido [name=hora]");
    if (!fh.dataset.editado) fh.value = fmtHora(Date.now());

    // Fraldas de hoje
    const h0 = hoje0().getTime();
    const fr = S.fraldas.filter(f => f.ts >= h0);
    const xixi = fr.filter(f => f.tipo !== "coco").length, coco = fr.filter(f => f.tipo !== "xixi").length;
    $("#fraldas-resumo").textContent = fr.length ? `💧 ${xixi} molhadas · 💩 ${coco} com cocô` : "nenhuma ainda";

    // Dia selecionado
    const d0 = h0 - diaOffset * DIA_MS;
    const dia0 = new Date(d0); // ajusta horário de verão, se houver
    dia0.setHours(0, 0, 0, 0);
    const ini = dia0.getTime();
    const fimDia = new Date(ini); fimDia.setDate(fimDia.getDate() + 1);
    const todas = ordenadas();
    const doDia = todas.filter(m => m.inicio >= ini && m.inicio < fimDia.getTime());
    $("#dia-label").textContent = diaOffset === 0 ? "Hoje" : diaOffset === 1 ? "Ontem" : fmtDataLonga(dia0);
    $("#dia-prox").disabled = diaOffset === 0;

    const total = doDia.reduce((s, m) => s + durMamada(m), 0);
    const media = doDia.length ? total / doDia.length : 0;
    let maiorInt = 0;
    for (let i = 1; i < doDia.length; i++) maiorInt = Math.max(maiorInt, doDia[i].inicio - doDia[i - 1].inicio);
    const ult = todas[todas.length - 1];
    const ultTxt = ult ? `${tempoDesde(ult.inicio)}` : "—";
    const mlDia = doDia.reduce((s, m) => s + (Number(m.ml) || 0), 0);

    $("#stats-dia").innerHTML = `
      <div class="stat"><span class="v">${doDia.length}</span><span class="r">mamadas ${diaOffset === 0 ? "hoje" : "no dia"}</span></div>
      <div class="stat"><span class="v">${fmtDur(total)}</span><span class="r">tempo total</span></div>
      <div class="stat"><span class="v">${doDia.length ? fmtDur(media) : "—"}</span><span class="r">duração média</span></div>
      ${diaOffset === 0
        ? `<div class="stat"><span class="v">${ultTxt}</span><span class="r">desde o início da última</span></div>`
        : `<div class="stat"><span class="v">${maiorInt ? fmtDur(maiorInt / 1000) : "—"}</span><span class="r">maior intervalo</span></div>`}
      ${mlDia ? `<div class="stat full"><span class="v">${mlDia} ml</span><span class="r">volume em mamadeira</span></div>` : ""}`;

    // Referência 24h (janela móvel)
    const n24 = todas.filter(m => m.inicio >= Date.now() - DIA_MS).length;
    const { refMin24h: rmin, refMax24h: rmax } = MAMADAS_INFO;
    const id = idadeBebe();
    let refTxt = `Últimas 24 h: <b>${n24}</b> mamada${n24 === 1 ? "" : "s"}. `;
    if (!id || id.dias <= 60) {
      refTxt += n24 >= rmin ? `<span class="ok">Dentro do esperado para recém-nascidos (${rmin}–${rmax}).</span>`
        : `<span class="mutado">Referência para recém-nascidos: ${rmin} a ${rmax} em 24 h, em livre demanda. Se o bebê estiver muito sonolento ou mamando pouco, fale com o pediatra.</span>`;
    }
    $("#ref-24h").innerHTML = refTxt;

    // Lista do dia (mais recente primeiro) com intervalos
    const lista = $("#lista-mamadas");
    if (!doDia.length) { lista.innerHTML = `<li class="mutado" style="cursor:default">Nenhuma mamada registrada neste dia.</li>`; }
    else {
      const desc = [...doDia].reverse();
      lista.innerHTML = desc.map((m, i) => {
        const prox = desc[i + 1];
        const lados = ["E", "D", "M"].filter(l => m.lados[l]).map(l => `${l === "M" ? "🍼" : l} ${fmtDur(m.lados[l])}`).join(" · ");
        const intervalo = prox ? `<li class="intervalo">↕ intervalo de ${fmtDur((m.inicio - prox.inicio) / 1000)}</li>` : "";
        return `<li data-mamada="${m.id}">
            <span><span class="hora">${fmtHora(m.inicio)}–${fmtHora(m.fim)}</span><br><span class="det">${lados}${m.ml ? ` · ${m.ml} ml` : ""}${m.obs ? ` · ${esc(m.obs)}` : ""}</span></span>
            <span><b>${fmtDur(durMamada(m))}</b> ✎</span>
          </li>${intervalo}`;
      }).join("");
    }

    renderGrafico(todas);
  }
  function tempoDesde(ts) {
    const min = Math.floor((Date.now() - ts) / 60000);
    if (min < 1) return "agora";
    if (min < 60) return `${min} min`;
    return `${Math.floor(min / 60)}h${pad(min % 60)}`;
  }
  function renderGrafico(todas) {
    const cols = [];
    for (let i = 6; i >= 0; i--) {
      const d = hoje0(); d.setDate(d.getDate() - i);
      const ini = d.getTime(); const f = new Date(d); f.setDate(f.getDate() + 1);
      const n = todas.filter(m => m.inicio >= ini && m.inicio < f.getTime()).length;
      cols.push({ n, rot: i === 0 ? "hoje" : d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""), hoje: i === 0 });
    }
    const max = Math.max(MAMADAS_INFO.refMax24h, ...cols.map(c => c.n));
    $("#grafico-7d").innerHTML = cols.map(c => `
      <div class="col ${c.hoje ? "hoje" : ""}"><div class="bar" style="height:${(c.n / max) * 100}%"><b>${c.n || ""}</b></div>${c.rot}</div>`).join("");
  }

  // Edição
  let editandoId = null;
  function abrirEdicao(id) {
    const m = S.mamadas.find(x => x.id === id);
    if (!m) return;
    editandoId = id;
    const f = $("#form-editar");
    f.inicio.value = paraDatetimeLocal(m.inicio);
    f.minE.value = m.lados.E ? +(m.lados.E / 60).toFixed(1) : "";
    f.minD.value = m.lados.D ? +(m.lados.D / 60).toFixed(1) : "";
    f.minM.value = m.lados.M ? +(m.lados.M / 60).toFixed(1) : "";
    f.ml.value = m.ml ?? "";
    f.obs.value = m.obs || "";
    const dlg = $("#dlg-mamada");
    dlg.returnValue = "";
    dlg.showModal();
  }
  function fecharEdicao(acao) {
    const m = S.mamadas.find(x => x.id === editandoId);
    if (!m) return;
    if (acao === "excluir") {
      if (!confirm("Excluir esta mamada?")) return;
      const copia = { ...m };
      S.mamadas = S.mamadas.filter(x => x.id !== m.id);
      salvar(); renderMamadas();
      toast("Mamada excluída", { rotulo: "Desfazer", fn: () => { S.mamadas.push(copia); salvar(); renderMamadas(); } });
      return;
    }
    if (acao !== "salvar") return;
    const f = $("#form-editar");
    const ini = new Date(f.inicio.value).getTime();
    const toSeg = v => Math.round((parseFloat(String(v).replace(",", ".")) || 0) * 60);
    const lados = { E: toSeg(f.minE.value), D: toSeg(f.minD.value), M: toSeg(f.minM.value) };
    const tot = lados.E + lados.D + lados.M;
    if (!isFinite(ini) || tot <= 0) { toast("Informe o início e pelo menos uma duração."); return; }
    m.inicio = ini; m.fim = ini + tot * 1000; m.lados = lados;
    if (!lados[m.ultimo]) m.ultimo = lados.D ? "D" : lados.E ? "E" : "M";
    m.ml = f.ml.value ? Number(f.ml.value) : null;
    m.obs = f.obs.value.trim();
    salvar(); renderMamadas(); toast("Mamada atualizada");
  }

  /* ------------------------------------------------------------------ *
   * ABA AJUSTES
   * ------------------------------------------------------------------ */
  function renderAjustes() {
    renderTopo();
    const f = $("#form-config");
    f.dum.value = S.config.dum; f.dpp.value = S.config.dpp; f.nome.value = S.config.nome; f.nascimento.value = S.config.nascimento;

    const base = location.origin + location.pathname;
    const atalhos = [
      ["Iniciar mamada — lado esquerdo", "?acao=iniciar&lado=E"],
      ["Iniciar mamada — lado direito", "?acao=iniciar&lado=D"],
      ["Iniciar pelo lado sugerido", "?acao=iniciar&lado=auto"],
      ["Finalizar mamada em andamento", "?acao=finalizar"],
      ["Registrar 10 min no esquerdo", "?acao=add&lado=E&min=10"],
      ["Registrar fralda (xixi)", "?acao=fralda&tipo=xixi"],
      ["Abrir direto em Mamadas", "?aba=mamadas"]
    ];
    $("#lista-atalhos").innerHTML = atalhos.map(([n, q]) => `<li>${esc(n)}<br><code>${esc(base + q)}</code></li>`).join("");

    const fontes = Object.values(FONTES).map(f => `<li>${esc(f.org)}. ${esc(f.titulo)}. ${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.url)}</a>` : ""}</li>`).join("");
    const fdev = FONTES_DESENVOLVIMENTO.map(f => `<li>${esc(f)}</li>`).join("");
    $("#lista-fontes").innerHTML = `<p><b>Enxoval, saúde e direitos</b></p><ul class="lista-links">${fontes}</ul><p><b>Desenvolvimento do bebê</b></p><ul>${fdev}</ul>`;
  }

  function salvarConfig(form) {
    const fd = new FormData(form);
    ["dum", "dpp", "nome", "nascimento"].forEach(k => { if (fd.has(k)) S.config[k] = String(fd.get(k) || "").trim(); });
    const g = gestacao();
    if (g && (g.semanas < 0 || g.semanas > 45)) {
      toast("Datas parecem inconsistentes — confira a DUM/DPP.");
    }
    semanaVista = null;
    salvar();
  }

  function exportarCSV() {
    const linhas = [["data", "inicio", "fim", "min_esquerdo", "min_direito", "min_mamadeira", "min_total", "ml", "observacao"]];
    ordenadas().forEach(m => {
      const d = new Date(m.inicio);
      linhas.push([
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, fmtHora(m.inicio), fmtHora(m.fim),
        ((m.lados.E || 0) / 60).toFixed(1), ((m.lados.D || 0) / 60).toFixed(1), ((m.lados.M || 0) / 60).toFixed(1),
        (durMamada(m) / 60).toFixed(1), m.ml ?? "", (m.obs || "").replace(/"/g, '""')
      ]);
    });
    const csv = "\uFEFF" + linhas.map(l => l.map(c => `"${c}"`).join(";")).join("\r\n");
    baixar(`mamadas-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
  }
  function exportarBackup() {
    baixar(`backup-enxoval-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S, null, 2), "application/json");
  }
  function restaurarBackup(arquivo) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || typeof d !== "object" || !("config" in d) || !Array.isArray(d.mamadas)) throw new Error("formato");
        if (!confirm("Substituir os dados atuais pelos do backup?")) return;
        S = mesclar(estadoPadrao(), d); salvar(); semanaVista = null;
        toast("Backup restaurado"); irPara("bebe");
      } catch (e) { toast("Arquivo de backup inválido."); }
    };
    r.readAsText(arquivo);
  }

  /* ------------------------------------------------------------------ *
   * Ações por URL (atalhos do iPhone/Android e da tela inicial)
   *   ?acao=iniciar&lado=E|D|auto   ?acao=finalizar   ?acao=trocar
   *   ?acao=add&lado=E|D|A|M&min=12[&ml=90]   ?acao=fralda&tipo=xixi|coco|ambos
   *   ?aba=bebe|enxoval|mamadas|ajustes
   * ------------------------------------------------------------------ */
  function processarURL() {
    const p = new URLSearchParams(location.search || location.hash.replace(/^#/, ""));
    const acao = p.get("acao");
    let aba = p.get("aba");
    if (acao) {
      aba = "mamadas";
      if (acao === "iniciar") {
        let lado = (p.get("lado") || "auto").toUpperCase();
        if (lado === "AUTO") lado = sugestaoLado() || "E";
        if (["E", "D"].includes(lado)) { if (!S.timer) iniciarTimer(lado); else toast("Já existe uma mamada em andamento."); }
      } else if (acao === "finalizar" || acao === "parar") finalizarTimer();
      else if (acao === "trocar" && S.timer) trocarLado();
      else if (acao === "add") {
        const lado = (p.get("lado") || "E").toUpperCase();
        const min = parseFloat(p.get("min"));
        if (["E", "D", "A", "M"].includes(lado) && min > 0 && min <= 240) {
          adicionarRapido({ lado, min, ml: Number(p.get("ml")) || null });
          toast(`Mamada de ${min} min registrada`);
        } else toast("Atalho com parâmetros inválidos.");
      } else if (acao === "fralda") {
        const tipo = p.get("tipo");
        if (["xixi", "coco", "ambos"].includes(tipo)) registrarFralda(tipo);
      }
    }
    if (acao || aba) history.replaceState(null, "", location.pathname);
    return ["bebe", "enxoval", "mamadas", "ajustes"].includes(aba) ? aba : null;
  }

  /* ------------------------------------------------------------------ *
   * Eventos
   * ------------------------------------------------------------------ */
  function ligarEventos() {
    $$(".abas button").forEach(b => b.addEventListener("click", () => irPara(b.dataset.ir)));
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-ir-aba]");
      if (b) irPara(b.dataset.irAba);
    });

    // Bebê
    $("#form-inicio").addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!fd.get("dum") && !fd.get("dpp")) { toast("Informe a DUM ou a DPP."); return; }
      salvarConfig(e.target); renderBebe(); toast("Tudo pronto! 💗");
    });
    $("#sem-ant").addEventListener("click", () => { semanaVista = Math.max(4, semanaVista - 1); renderBebe(); });
    $("#sem-prox").addEventListener("click", () => { semanaVista = Math.min(42, semanaVista + 1); renderBebe(); });

    // Enxoval
    $("#aba-enxoval").addEventListener("click", onEnxovalClick);
    $("#aba-enxoval").addEventListener("change", onEnxovalChange);
    $$(".filtros .chip[data-filtro]").forEach(b => b.addEventListener("click", () => { S.prefs.filtro = b.dataset.filtro; salvar(); renderEnxoval(); }));
    $("#ocultar-feitos").addEventListener("change", e => { S.prefs.ocultarFeitos = e.target.checked; salvar(); renderEnxoval(); });
    $("#btn-zoom").addEventListener("click", () => {
      const w = $("#quarto-wrap");
      const amp = w.classList.toggle("ampliado");
      $("#btn-zoom").textContent = amp ? "↩︎ Reduzir" : "🔍 Ampliar";
      if (amp) { w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2; w.scrollTop = (w.scrollHeight - w.clientHeight) / 2; }
    });
    $("#dlg-peca").addEventListener("change", e => {
      const c = e.target.closest("[data-peca-check]");
      if (!c) return;
      marcar(c.dataset.pecaCheck, c.checked);
      if (c.checked) marcadosNoDialogo.add(c.dataset.pecaCheck); else marcadosNoDialogo.delete(c.dataset.pecaCheck);
      atualizarContagensEnxoval();
      if (c.checked) toast("Comprado! Veja ele ganhar cor no quarto 💗");
    });
    // Ao fechar, o quarto mostra a animação de "chegada" dos itens marcados no diálogo
    $("#dlg-peca").addEventListener("close", () => {
      pecaAberta = null;
      if (marcadosNoDialogo.size) { marcadosNoDialogo.forEach(id => chegouIds.add(id)); marcadosNoDialogo.clear(); renderQuarto(); }
      else $$("#quarto .parte.foco").forEach(g => g.classList.remove("foco"));
    });
    $("#form-item").addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const sem = Number(fd.get("semana"));
      if (!(sem >= 4 && sem <= 42)) { toast("Semana deve estar entre 4 e 42."); return; }
      S.custom.push({ id: "u-" + uid(), semana: sem, t: fd.get("t"), txt: String(fd.get("txt")).trim(), qtd: String(fd.get("qtd") || "").trim() });
      salvar(); e.target.reset(); renderEnxoval(); toast("Item adicionado na semana " + sem);
    });

    // Mamadas
    $$("[data-iniciar]").forEach(b => b.addEventListener("click", () => iniciarTimer(b.dataset.iniciar)));
    $("#btn-trocar").addEventListener("click", trocarLado);
    $("#btn-pausar").addEventListener("click", pausarRetomar);
    $("#btn-finalizar").addEventListener("click", finalizarTimer);
    $("#btn-cancelar").addEventListener("click", cancelarTimer);
    $$("[data-fralda]").forEach(b => b.addEventListener("click", () => registrarFralda(b.dataset.fralda)));
    $("#dia-ant").addEventListener("click", () => { diaOffset++; renderMamadas(); });
    $("#dia-prox").addEventListener("click", () => { diaOffset = Math.max(0, diaOffset - 1); renderMamadas(); });
    $("#lista-mamadas").addEventListener("click", e => { const li = e.target.closest("[data-mamada]"); if (li) abrirEdicao(li.dataset.mamada); });

    const fr = $("#form-rapido");
    $$(".chips-min .chip", fr).forEach(b => b.addEventListener("click", () => {
      const add = Number(b.dataset.min);
      fr.min.value = add === 0 ? 0 : (Number(fr.min.value) || 0) + add;
      vibrar(8);
    }));
    fr.addEventListener("change", e => {
      if (e.target.name === "lado") $("#campo-ml").hidden = e.target.value !== "M";
      if (e.target.name === "hora") e.target.dataset.editado = "1";
    });
    fr.addEventListener("submit", e => {
      e.preventDefault();
      const min = parseFloat(String(fr.min.value).replace(",", "."));
      if (!(min > 0 && min <= 240)) { toast("Informe a duração em minutos."); return; }
      let fimTs = Date.now();
      if (fr.hora.value) {
        const [h, mi] = fr.hora.value.split(":").map(Number);
        const d = new Date(); d.setHours(h, mi, 0, 0);
        if (d.getTime() > Date.now() + 60000) d.setDate(d.getDate() - 1);   // ex.: 23:50 registrado depois da meia-noite
        fimTs = d.getTime();
      }
      const m = adicionarRapido({ lado: fr.lado.value, min, fimTs, ml: Number(fr.ml.value) || null, obs: fr.obs.value.trim() });
      fr.obs.value = ""; fr.ml.value = ""; delete fr.hora.dataset.editado;
      diaOffset = 0; renderMamadas();
      toast(`Mamada de ${fmtDur(durMamada(m))} salva`, { rotulo: "Desfazer", fn: () => { S.mamadas = S.mamadas.filter(x => x.id !== m.id); salvar(); renderMamadas(); } });
    });

    const dlg = $("#dlg-mamada");
    dlg.addEventListener("close", () => { fecharEdicao(dlg.returnValue); editandoId = null; });

    // Ajustes
    $("#form-config").addEventListener("submit", e => { e.preventDefault(); salvarConfig(e.target); renderAjustes(); toast("Ajustes salvos"); });
    $("#btn-backup").addEventListener("click", exportarBackup);
    $("#btn-csv").addEventListener("click", exportarCSV);
    $("#input-restaurar").addEventListener("change", e => { if (e.target.files[0]) restaurarBackup(e.target.files[0]); e.target.value = ""; });
    $("#btn-zerar").addEventListener("click", () => {
      if (!confirm("Apagar TODOS os dados deste app neste aparelho? Faça um backup antes.")) return;
      if (!confirm("Tem certeza? Essa ação não pode ser desfeita.")) return;
      S = estadoPadrao(); salvar(); semanaVista = null; irPara("bebe"); toast("Dados apagados");
    });

    // Sincroniza se o app voltar do segundo plano ou outra aba alterar os dados
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { S = carregar(); renderAba(S.prefs.aba || "bebe"); } });
    window.addEventListener("storage", e => { if (e.key === CHAVE) { S = carregar(); renderAba(S.prefs.aba || "bebe"); } });

    // Relógio: atualiza cronômetro a cada segundo e o "há X min" a cada 30 s
    let tique = 0;
    setInterval(() => {
      if ($("#aba-mamadas").hidden) return;
      if (S.timer && !S.timer.pausado) renderCronometro();
      if (++tique % 30 === 0) renderMamadas();
    }, 1000);
  }

  function renderInfoMamadas() {
    const f = MAMADAS_INFO.fontes.map(id => FONTES[id]).filter(Boolean);
    $("#info-mamadas").innerHTML = `
      <ul class="pequeno" style="padding-left:18px">${MAMADAS_INFO.texto.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
      <p class="pequeno mutado">📚 ${f.map(x => `${esc(x.org)} — ${esc(x.titulo)}`).join("<br>📚 ")}</p>
      <p class="pequeno">Dor, fissuras ou dúvidas sobre a pega? Procure o Banco de Leite Humano mais próximo ou a UBS.</p>`;
  }

  /* ------------------------------------------------------------------ *
   * Inicialização
   * ------------------------------------------------------------------ */
  function init() {
    ligarEventos();
    renderInfoMamadas();
    const abaURL = processarURL();
    const padrao = nascido() ? "mamadas" : "bebe";
    irPara(abaURL || S.prefs.aba || padrao, !!abaURL);

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  // Exposto apenas para testes automatizados
  window.__enxoval = { get estado() { return S; }, gestacao, sugestaoLado, adicionarRapido, segundosTimer };

  document.addEventListener("DOMContentLoaded", init);
})();
