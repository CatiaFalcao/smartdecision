// ============================================================
//  APP PRINCIPAL — Lógica de todos os módulos
// ============================================================

let DB = { custo_interno: [], base_internalizacao: [], capacidade_oficina: [] };
let editingId = { custo: null, base: null, cap: null };

// ── Init ──────────────────────────────────────────────────
async function init() {
  DB = await API.load();
  if (!DB.custo_interno) DB.custo_interno = [];
  if (!DB.base_internalizacao) DB.base_internalizacao = [];
  if (!DB.capacidade_oficina) DB.capacidade_oficina = [];

  navigate(currentPage || "dashboard");
  updateStatusDot(true);
}

// ── Navegação ─────────────────────────────────────────────
let currentPage = "dashboard";
function navigate(page) {
  currentPage = page;
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".topbar-nav a").forEach(a => a.classList.remove("active"));
  const el = document.getElementById("page-" + page);
  if (el) el.classList.add("active");
  const nav = document.querySelector(`.topbar-nav a[data-page="${page}"]`);
  if (nav) nav.classList.add("active");

  if (page === "dashboard")  renderDashboard();
  if (page === "custo")      renderCusto();
  if (page === "base")       renderBase();
  if (page === "capacidade") renderCapacidade();
}

// ── Toast ─────────────────────────────────────────────────
function toast(msg, type = "ok") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = type === "err" ? "show error" : "show";
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 3500);
}

// ── Save ──────────────────────────────────────────────────
async function saveDB() {
  const ok = await API.save(DB);
  toast(ok ? "💾 Dados salvos na nuvem!" : "⚠️ Salvo localmente (offline)");
  updateStatusDot(ok);
}

function updateStatusDot(online) {
  const d = document.getElementById("status-dot");
  const t = document.getElementById("status-txt");
  if (!d) return;
  d.className = "dot " + (online ? "online" : "");
  t.textContent = online ? "JSONBin Online" : "Offline (Local)";
}

// ============================================================
//  MÓDULO 1 — CUSTO INTERNO
// ============================================================
function renderCusto() {
  const list = document.getElementById("custo-list");
  if (!list) return;
  if (!DB.custo_interno.length) {
    list.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="icon">🔧</div><p>Nenhum item cadastrado. Clique em "Novo Item" para começar.</p></div></td></tr>`;
    return;
  }
  list.innerHTML = DB.custo_interno.map(c => {
    const ct = IPI.custoTotal(c);
    return `<tr>
      <td class="fw-700">${c.id_item}</td>
      <td>${c.descricao}</td>
      <td><span class="badge badge-info">${c.celula}</span></td>
      <td>${c.tempo_fabricacao_h}h</td>
      <td>R$ ${fmt(c.custo_material)}</td>
      <td class="text-verde fw-700">R$ ${fmt(ct)}</td>
      <td>
        <div class="gap-10">
          <button class="btn btn-outline btn-sm" onclick="editCusto('${c.id}')">✏️ Editar</button>
          <button class="btn btn-danger btn-sm" onclick="deleteCusto('${c.id}')">🗑</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function openCustoModal(id = null) {
  editingId.custo = id;
  const c = id ? DB.custo_interno.find(x => x.id === id) : {};
  const fill = (f, v) => { const el = document.getElementById("ci_" + f); if (el) el.value = v || ""; };

  fill("id_item", c.id_item); fill("descricao", c.descricao);
  fill("celula", c.celula); fill("tempo", c.tempo_fabricacao_h);
  fill("material", c.custo_material); fill("componentes", c.custo_componentes);
  fill("hora", c.custo_hora_oficina); fill("energia", c.energia);
  fill("depreciacao", c.depreciacao); fill("overhead", c.overhead_pct ? (c.overhead_pct * 100) : "");

  recalcCusto();
  document.getElementById("modal-custo").classList.add("open");
  document.getElementById("modal-custo-title").textContent = id ? "Editar Item" : "Novo Item — Custo Interno";
}

function closeCustoModal() { document.getElementById("modal-custo").classList.remove("open"); }

function recalcCusto() {
  const g = (id) => parseFloat(document.getElementById("ci_" + id)?.value) || 0;
  const mdo   = g("tempo") * g("hora");
  const cdir  = mdo + g("material") + g("componentes") + g("energia") + g("depreciacao");
  const cind  = cdir * (g("overhead") / 100);
  const total = cdir + cind;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = "R$ " + fmt(v); };
  set("ci_mdo_calc", mdo);
  set("ci_dir_calc", cdir);
  set("ci_ind_calc", cind);
  set("ci_total_calc", total);
}

function saveCusto() {
  const g = (id) => document.getElementById("ci_" + id)?.value?.trim();
  const gn = (id) => parseFloat(g(id)) || 0;

  if (!g("id_item") || !g("descricao")) { toast("ID e Descrição são obrigatórios!", "err"); return; }

  const item = {
    id: editingId.custo || uid(),
    id_item: g("id_item"),
    descricao: g("descricao"),
    celula: g("celula"),
    tempo_fabricacao_h: gn("tempo"),
    custo_material: gn("material"),
    custo_componentes: gn("componentes"),
    custo_hora_oficina: gn("hora"),
    energia: gn("energia"),
    depreciacao: gn("depreciacao"),
    overhead_pct: gn("overhead") / 100,
  };
  item.custo_total_interno = IPI.custoTotal(item);

  if (editingId.custo) {
    const idx = DB.custo_interno.findIndex(x => x.id === editingId.custo);
    DB.custo_interno[idx] = item;
  } else {
    DB.custo_interno.push(item);
  }

  // propaga para base_internalizacao se ID existir
  DB.base_internalizacao.forEach(b => {
    if (b.id_item === item.id_item) b.custo_total_interno = item.custo_total_interno;
  });

  closeCustoModal();
  renderCusto();
  saveDB();
}

function editCusto(id) { openCustoModal(id); }

function deleteCusto(id) {
  if (!confirm("Excluir este item?")) return;
  DB.custo_interno = DB.custo_interno.filter(x => x.id !== id);
  renderCusto();
  saveDB();
}

// ============================================================
//  MÓDULO 2 — BASE INTERNALIZAÇÃO
// ============================================================
function renderBase() {
  const list = document.getElementById("base-list");
  if (!list) return;
  if (!DB.base_internalizacao.length) {
    list.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="icon">📊</div><p>Nenhum item na base. Adicione via "Novo Item".</p></div></td></tr>`;
    return;
  }

  // recalcular IPI e ranking
  DB.base_internalizacao.forEach(b => {
    // puxa custo interno atualizado
    const ci = DB.custo_interno.find(c => c.id_item === b.id_item);
    if (ci) b.custo_total_interno = ci.custo_total_interno;

    const econPct = b.valor_unitario_fornecedor > 0
      ? (b.valor_unitario_fornecedor - (b.custo_total_interno||0)) / b.valor_unitario_fornecedor
      : 0;
    b.economia_unitaria = parseFloat(((b.valor_unitario_fornecedor||0) - (b.custo_total_interno||0)).toFixed(2));
    b.economia_anual    = parseFloat((b.economia_unitaria * (b.vol_anual||0)).toFixed(2));
    b.score_lt          = IPI.scoreLT(b.lead_time_dias||0);
    b.score_economia    = IPI.scoreEconomia(econPct);
    b.score_impacto     = IPI.scoreImpacto(b.impacto_operacional);
    b.score_complexidade= IPI.scoreComplexidade(b.complexidade);
    b.ipi               = IPI.calcular(b);
    b.classificacao     = IPI.classificar(b.ipi);
    b.veredito          = IPI.veredito(b);
  });
  DB.base_internalizacao.sort((a,b) => b.ipi - a.ipi);
  DB.base_internalizacao.forEach((b,i) => b.ranking = i+1);

  list.innerHTML = DB.base_internalizacao.map(b => {
    const ipiColor = b.ipi >= 0.75 ? "verde" : b.ipi >= 0.60 ? "gold" : b.ipi >= 0.40 ? "warn" : "danger";
    const verdBadge = b.veredito === "PRIORIDADE FABRICAÇÃO" ? "badge-green"
      : b.veredito === "POSSÍVEL INTERNALIZAÇÃO" ? "badge-gold" : "badge-danger";

    return `<tr>
      <td class="fw-700 text-center">#${b.ranking}</td>
      <td class="fw-700">${b.id_item}</td>
      <td>${b.componente || "—"}</td>
      <td>${b.ativo || "—"}</td>
      <td>${b.lead_time_dias} d</td>
      <td class="text-verde fw-700">R$ ${fmt(b.custo_total_interno)}</td>
      <td>R$ ${fmt(b.economia_unitaria)} <span class="text-cinza">(${fmtPct(b.valor_unitario_fornecedor>0?(b.economia_unitaria/b.valor_unitario_fornecedor):0)})</span></td>
      <td>
        <div class="ipi-bar-wrap">
          <div class="ipi-bar"><div class="ipi-fill" style="width:${(b.ipi*100).toFixed(0)}%;background:var(--${ipiColor==='verde'?'verde-xp':ipiColor==='gold'?'gold':ipiColor==='warn'?'warn':'danger'})"></div></div>
          <div class="ipi-val text-${ipiColor==='verde'?'verde':ipiColor}">${b.ipi.toFixed(2)}</div>
        </div>
      </td>
      <td><span class="badge ${verdBadge}">${b.veredito}</span></td>
      <td>
        <div class="gap-10">
          <button class="btn btn-outline btn-sm" onclick="editBase('${b.id}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="deleteBase('${b.id}')">🗑</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function openBaseModal(id = null) {
  editingId.base = id;
  const b = id ? DB.base_internalizacao.find(x => x.id === id) : {};
  const fill = (f, v) => { const el = document.getElementById("bi_" + f); if (el) el.value = v || ""; };

  fill("id_item", b.id_item); fill("area", b.area_cliente); fill("ativo", b.ativo);
  fill("sistema", b.sistema); fill("subsistema", b.subsistema);
  fill("componente", b.componente); fill("subcomp", b.sub_componente);
  fill("impacto", b.impacto_operacional); fill("lt", b.lead_time_dias);
  fill("vol", b.vol_anual); fill("vuf", b.valor_unitario_fornecedor);
  fill("captec", b.capacidade_tecnica); fill("complex", b.complexidade);

  document.getElementById("modal-base").classList.add("open");
  document.getElementById("modal-base-title").textContent = id ? "Editar Item da Base" : "Novo Item — Base de Internalização";
}

function closeBaseModal() { document.getElementById("modal-base").classList.remove("open"); }

function saveBase() {
  const g = (id) => document.getElementById("bi_" + id)?.value?.trim();
  const gn = (id) => parseFloat(g(id)) || 0;

  if (!g("id_item") || !g("componente")) { toast("ID e Componente são obrigatórios!", "err"); return; }

  // busca custo interno vinculado
  const ci = DB.custo_interno.find(c => c.id_item === g("id_item"));

  const item = {
    id: editingId.base || uid(),
    id_item: g("id_item"),
    area_cliente: g("area"),
    ativo: g("ativo"),
    sistema: g("sistema"),
    subsistema: g("subsistema"),
    componente: g("componente"),
    sub_componente: g("subcomp"),
    impacto_operacional: g("impacto"),
    lead_time_dias: gn("lt"),
    vol_anual: gn("vol"),
    valor_unitario_fornecedor: gn("vuf"),
    capacidade_tecnica: g("captec"),
    complexidade: g("complex"),
    custo_total_interno: ci ? ci.custo_total_interno : 0,
  };

  if (editingId.base) {
    const idx = DB.base_internalizacao.findIndex(x => x.id === editingId.base);
    DB.base_internalizacao[idx] = item;
  } else {
    DB.base_internalizacao.push(item);
  }

  closeBaseModal();
  renderBase();
  saveDB();
}

function editBase(id) { openBaseModal(id); }
function deleteBase(id) {
  if (!confirm("Excluir este item?")) return;
  DB.base_internalizacao = DB.base_internalizacao.filter(x => x.id !== id);
  renderBase();
  saveDB();
}

// ============================================================
//  MÓDULO 3 — CAPACIDADE OFICINA
// ============================================================
function renderCapacidade() {
  const list = document.getElementById("cap-list");
  if (!list) return;

  // calcular horas demandadas por célula (itens PRIORIDADE FABRICAÇÃO)
  const demanda = {};
  DB.base_internalizacao.forEach(b => {
    if (b.veredito === "PRIORIDADE FABRICAÇÃO") {
      const ci = DB.custo_interno.find(c => c.id_item === b.id_item);
      if (ci && ci.celula) {
        demanda[ci.celula] = (demanda[ci.celula] || 0) + (ci.tempo_fabricacao_h * (b.vol_anual||1) / 12);
      }
    }
  });

  if (!DB.capacidade_oficina.length) {
    list.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="icon">🏭</div><p>Nenhuma célula cadastrada. Adicione via "Nova Célula".</p></div></td></tr>`;
    return;
  }

  list.innerHTML = DB.capacidade_oficina.map(c => {
    const cap  = IPI.capacidadeMensal(c);
    const dem  = parseFloat((demanda[c.celula] || 0).toFixed(1));
    const saldo = parseFloat((cap - dem).toFixed(1));
    const pct  = cap > 0 ? Math.min((dem/cap)*100, 120) : 0;
    const over = dem > cap;
    const badge = over ? "badge-danger" : saldo < cap*0.2 ? "badge-warn" : "badge-green";
    const status = over ? "ACIMA DA CAPACIDADE" : "DENTRO DA CAPACIDADE";

    return `<tr>
      <td class="fw-700">${c.celula}</td>
      <td>${c.qtd_equipamentos}</td>
      <td>${c.horas_por_turno}h</td>
      <td>${c.qtd_turnos}</td>
      <td>${(c.eficiencia*100).toFixed(0)}%</td>
      <td class="text-verde fw-700">${fmt(cap,1)} h</td>
      <td class="${over?'text-danger fw-700':''}}">${fmt(dem,1)} h</td>
      <td><span class="badge ${badge}">${status}</span></td>
      <td>
        <div class="gap-10">
          <button class="btn btn-outline btn-sm" onclick="editCap('${c.id}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="deleteCap('${c.id}')">🗑</button>
        </div>
      </td>
    </tr>`;
  }).join("");

  // render barras visuais
  renderCapBars(demanda);
}

function renderCapBars(demanda) {
  const wrap = document.getElementById("cap-bars");
  if (!wrap) return;
  wrap.innerHTML = DB.capacidade_oficina.map(c => {
    const cap  = IPI.capacidadeMensal(c);
    const dem  = demanda[c.celula] || 0;
    const pct  = cap > 0 ? Math.min((dem/cap)*100, 100) : 0;
    const over = dem > cap;
    return `<div class="cap-row">
      <div class="cap-header">
        <div class="cap-celula">🏭 ${c.celula}</div>
        <div class="cap-nums">${fmt(dem,1)}h demandadas / ${fmt(cap,1)}h disponíveis</div>
      </div>
      <div class="cap-bar-bg">
        <div class="cap-bar-fill ${over?'over':''}" style="width:${pct.toFixed(1)}%"></div>
      </div>
    </div>`;
  }).join("");
}

function openCapModal(id = null) {
  editingId.cap = id;
  const c = id ? DB.capacidade_oficina.find(x => x.id === id) : {};
  const fill = (f, v) => { const el = document.getElementById("cap_" + f); if (el) el.value = v || ""; };
  fill("celula", c.celula); fill("qtd", c.qtd_equipamentos);
  fill("hpt", c.horas_por_turno); fill("turnos", c.qtd_turnos);
  fill("ef", c.eficiencia ? (c.eficiencia*100) : "");
  document.getElementById("modal-cap").classList.add("open");
}

function closeCapModal() { document.getElementById("modal-cap").classList.remove("open"); }

function saveCap() {
  const g = (id) => document.getElementById("cap_" + id)?.value?.trim();
  const gn = (id) => parseFloat(g(id)) || 0;

  if (!g("celula")) { toast("Nome da célula obrigatório!", "err"); return; }

  const item = {
    id: editingId.cap || uid(),
    celula: g("celula"),
    qtd_equipamentos: gn("qtd"),
    horas_por_turno: gn("hpt"),
    qtd_turnos: gn("turnos"),
    eficiencia: gn("ef") / 100,
  };

  if (editingId.cap) {
    const idx = DB.capacidade_oficina.findIndex(x => x.id === editingId.cap);
    DB.capacidade_oficina[idx] = item;
  } else {
    DB.capacidade_oficina.push(item);
  }

  closeCapModal();
  renderCapacidade();
  saveDB();
}

function editCap(id) { openCapModal(id); }
function deleteCap(id) {
  if (!confirm("Excluir esta célula?")) return;
  DB.capacidade_oficina = DB.capacidade_oficina.filter(x => x.id !== id);
  renderCapacidade();
  saveDB();
}

// ============================================================
//  DASHBOARD
// ============================================================
function renderDashboard() {
  // recalcular tudo
  DB.base_internalizacao.forEach(b => {
    const ci = DB.custo_interno.find(c => c.id_item === b.id_item);
    if (ci) b.custo_total_interno = ci.custo_total_interno;
    const econPct = b.valor_unitario_fornecedor > 0
      ? (b.valor_unitario_fornecedor - (b.custo_total_interno||0)) / b.valor_unitario_fornecedor : 0;
    b.economia_unitaria = (b.valor_unitario_fornecedor||0) - (b.custo_total_interno||0);
    b.economia_anual    = b.economia_unitaria * (b.vol_anual||0);
    b.ipi               = IPI.calcular(b);
    b.classificacao     = IPI.classificar(b.ipi);
    b.veredito          = IPI.veredito(b);
  });
  DB.base_internalizacao.sort((a,b) => b.ipi - a.ipi);
  DB.base_internalizacao.forEach((b,i) => b.ranking = i+1);

  const total   = DB.base_internalizacao.length;
  const prio    = DB.base_internalizacao.filter(b => b.veredito === "PRIORIDADE FABRICAÇÃO").length;
  const ecoAnual= DB.base_internalizacao.reduce((s,b) => s + (b.economia_anual||0), 0);
  const topIPI  = DB.base_internalizacao[0]?.ipi || 0;

  setText("kpi-total",    total);
  setText("kpi-prio",     prio);
  setText("kpi-eco",      "R$ " + fmt(ecoAnual));
  setText("kpi-ipi",      topIPI.toFixed(2));

  // ranking top 10
  const rank = document.getElementById("dash-ranking");
  if (rank) {
    if (!total) {
      rank.innerHTML = `<div class="empty-state"><div class="icon">📈</div><p>Nenhum item na base ainda.</p></div>`;
    } else {
      rank.innerHTML = DB.base_internalizacao.slice(0,10).map((b,i) => {
        const ipiColor = b.ipi >= 0.75 ? "#52b788" : b.ipi >= 0.60 ? "#e9c46a" : b.ipi >= 0.40 ? "#f4a261" : "#e63946";
        const verdBadge = b.veredito === "PRIORIDADE FABRICAÇÃO" ? "badge-green"
          : b.veredito === "POSSÍVEL INTERNALIZAÇÃO" ? "badge-gold" : "badge-danger";
        return `<div class="rank-row">
          <div class="rank-num ${i<3?'top':''}">${i+1}</div>
          <div class="rank-info">
            <div class="rank-comp">${b.componente || b.id_item}</div>
            <div class="rank-sub">${b.ativo||""} · ${b.area_cliente||""} · LT: ${b.lead_time_dias||0}d · Econ. anual: R$ ${fmt(b.economia_anual)}</div>
          </div>
          <span class="badge ${verdBadge}">${b.veredito}</span>
          <div class="rank-ipi" style="color:${ipiColor}">${b.ipi.toFixed(2)}</div>
        </div>`;
      }).join("");
    }
  }

  // distribuição por classificação
  const dist = document.getElementById("dash-dist");
  if (dist) {
    const cats = ["PRIORIDADE ESTRATÉGICA","PRIORIDADE ALTA","OPORTUNIDADE","BAIXA PRIORIDADE"];
    const counts = cats.map(c => DB.base_internalizacao.filter(b => b.classificacao === c).length);
    const colors = ["#52b788","#e9c46a","#f4a261","#e63946"];
    dist.innerHTML = cats.map((c,i) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--aco-line)">
        <span style="font-size:13px;color:${colors[i]}">${c}</span>
        <span style="font-family:'Barlow Condensed',sans-serif;font-size:22px;font-weight:900;color:${colors[i]}">${counts[i]}</span>
      </div>`).join("");
  }
}

function setText(id, v) {
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

// ── Exportar JSON ──────────────────────────────────────────
function exportJSON() {
  const blob = new Blob([JSON.stringify(DB, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "internalizacao_backup_" + new Date().toISOString().slice(0,10) + ".json";
  a.click();
  toast("📥 Backup exportado!");
}

function importJSON() {
  const input = document.createElement("input");
  input.type = "file"; input.accept = ".json";
  input.onchange = async (e) => {
    const text = await e.target.files[0].text();
    try {
      DB = JSON.parse(text);
      await saveDB();
      navigate(currentPage);
      toast("✅ Dados importados com sucesso!");
    } catch { toast("❌ Arquivo inválido!", "err"); }
  };
  input.click();
}

// ── Boot ──────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", init);
