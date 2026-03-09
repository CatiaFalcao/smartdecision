// ============================================================
//  CONFIGURAÇÃO — substitua pelos seus valores do JSONBin.io
// ============================================================
const CONFIG = {
  apiKey: "$2a$10$5Q9/pUq5WyX/gKrVGzHy6epLMILLOeatAG.nEgXW8fRlnvo9T5k/G",
  binId:  "69ae26bfae596e708f6ea198",
  baseUrl: "https://api.jsonbin.io/v3/b"
};

// ============================================================
//  ESTRUTURA INICIAL DO BANCO
// ============================================================
const INITIAL_DATA = {
  custo_interno: [],
  base_internalizacao: [],
  capacidade_oficina: []
};

// ============================================================
//  API — leitura e escrita no JSONBin
// ============================================================
const API = {
  async load() {
    try {
      const res = await fetch(`${CONFIG.baseUrl}/${CONFIG.binId}/latest`, {
        headers: {
          "X-Master-Key": CONFIG.apiKey,
          "X-Bin-Meta": "false"
        }
      });
      if (!res.ok) throw new Error("Falha ao carregar dados");
      return await res.json();
    } catch (e) {
      console.warn("JSONBin offline, usando localStorage:", e.message);
      return JSON.parse(localStorage.getItem("smartdecision_data") || JSON.stringify(INITIAL_DATA));
    }
  },

  async save(data) {
    localStorage.setItem("smartdecision_data", JSON.stringify(data));
    try {
      const res = await fetch(`${CONFIG.baseUrl}/${CONFIG.binId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": CONFIG.apiKey
        },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Falha ao salvar");
      return true;
    } catch (e) {
      console.warn("Salvo apenas localmente:", e.message);
      return false;
    }
  }
};

// ============================================================
//  MOTOR IPI — fórmulas do documento técnico
// ============================================================
const IPI = {
  scoreLT(dias) {
    if (dias > 90) return 1;
    if (dias >= 60) return 0.8;
    if (dias >= 30) return 0.5;
    return 0.2;
  },

  scoreEconomia(pct) {
    if (pct >= 0.40) return 1;
    if (pct >= 0.30) return 0.8;
    if (pct >= 0.20) return 0.5;
    return 0.2;
  },

  scoreImpacto(impacto) {
    return { "Alto": 1, "Médio": 0.6, "Baixo": 0.3 }[impacto] || 0.3;
  },

  scoreComplexidade(c) {
    return { "Alto": 1, "Médio": 0.5, "Baixo": 0 }[c] || 0;
  },

  calcular(item) {
    if (item.capacidade_tecnica === "Não") return 0;

    const scoreLT   = this.scoreLT(item.lead_time_dias);
    const econPct   = item.valor_unitario_fornecedor > 0
      ? (item.valor_unitario_fornecedor - item.custo_total_interno) / item.valor_unitario_fornecedor
      : 0;
    const scoreEcon = this.scoreEconomia(econPct);
    const scoreImp  = this.scoreImpacto(item.impacto_operacional);
    const scoreComp = this.scoreComplexidade(item.complexidade);

    return parseFloat(
      (0.40 * scoreLT + 0.30 * scoreEcon + 0.20 * scoreImp + 0.10 * (1 - scoreComp)).toFixed(4)
    );
  },

  classificar(ipi) {
    if (ipi >= 0.75) return "PRIORIDADE ESTRATÉGICA";
    if (ipi >= 0.60) return "PRIORIDADE ALTA";
    if (ipi >= 0.40) return "OPORTUNIDADE";
    return "BAIXA PRIORIDADE";
  },

  veredito(item) {
    if (item.capacidade_tecnica === "Não") return "INVIÁVEL";
    const econPct = item.valor_unitario_fornecedor > 0
      ? (item.valor_unitario_fornecedor - item.custo_total_interno) / item.valor_unitario_fornecedor
      : 0;
    const altaEcon  = econPct >= 0.40;
    const altoLT    = item.lead_time_dias > 60;
    const altoImp   = item.impacto_operacional === "Alto";
    const capTec    = item.capacidade_tecnica === "Sim";

    if ((altaEcon || altoLT) && altoImp && capTec) return "PRIORIDADE FABRICAÇÃO";
    if (econPct >= 0.20 && !altaEcon && capTec) return "POSSÍVEL INTERNALIZAÇÃO";
    return "INVIÁVEL";
  },

  custoTotal(c) {
    const maoDeObra = (c.tempo_fabricacao_h || 0) * (c.custo_hora_oficina || 0);
    const custoDir  = maoDeObra + (c.custo_material || 0) + (c.custo_componentes || 0)
                    + (c.energia || 0) + (c.depreciacao || 0);
    const custoInd  = custoDir * (c.overhead_pct || 0);
    return parseFloat((custoDir + custoInd).toFixed(2));
  },

  capacidadeMensal(c) {
    return parseFloat(
      ((c.qtd_equipamentos || 0) * (c.horas_por_turno || 0)
       * (c.qtd_turnos || 0) * (c.eficiencia || 0) * 22).toFixed(1)
    );
  }
};

// utilitários
function fmt(v, decimals = 2) {
  return Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
function fmtPct(v) { return (v * 100).toFixed(1) + "%"; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
