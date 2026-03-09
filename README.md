# ⚡ SmartDecision — Sistema de Viabilidade de Internalização
**Oficina Florestal · Ribas do Rio Pardo**

Sistema web para avaliação de viabilidade de fabricação interna de componentes, com modelo preditivo IPI (Índice de Prioridade de Internalização).

---

## 🚀 Como Subir no GitHub (Passo a Passo)

### 1. Criar repositório no GitHub
1. Acesse [github.com](https://github.com) e faça login
2. Clique em **"New repository"**
3. Nome: `smartdecision`
4. Marque como **Public**
5. Clique em **"Create repository"**

### 2. Fazer upload dos arquivos
**Opção A — pelo navegador (mais fácil):**
1. Na página do repositório criado, clique em **"uploading an existing file"**
2. Arraste a pasta `smartdecision` inteira
3. Clique em **"Commit changes"**

**Opção B — pelo terminal (Git):**
```bash
git clone https://github.com/SEU_USUARIO/smartdecision
cd smartdecision
# copie os arquivos para dentro desta pasta
git add .
git commit -m "feat: sistema de internalização v1.0"
git push origin main
```

### 3. Ativar GitHub Pages
1. No repositório, clique em **Settings**
2. No menu lateral, clique em **Pages**
3. Em "Branch", selecione **main** e pasta **/ (root)**
4. Clique em **Save**
5. Aguarde ~2 minutos. Seu app estará em:
   ```
   https://SEU_USUARIO.github.io/smartdecision
   ```

---

## ☁️ Configurar JSONBin.io (Banco de Dados na Nuvem)

### 1. Criar conta
- Acesse [jsonbin.io](https://jsonbin.io) e crie uma conta gratuita

### 2. Criar o Bin
1. Clique em **"+ New Bin"**
2. Cole este conteúdo inicial:
```json
{"custo_interno":[],"base_internalizacao":[],"capacidade_oficina":[]}
```
3. Clique em **"Create Bin"**
4. Copie o **BIN ID** mostrado no painel (ex: `64abc123def456...`)

### 3. Criar API Key
1. No menu lateral, clique em **"API Keys"**
2. Clique em **"+ Add API Key"**
3. Copie a chave gerada (começa com `$2b$10$...`)

### 4. Configurar no App
1. Abra o app no navegador
2. Clique em **⚙️ Config** no menu
3. Cole a **API Key** e o **Bin ID**
4. Clique em **"Salvar Configuração"**
5. Clique em **"Testar Conexão"** para verificar

---

## 📱 Funcionalidades

| Módulo | Descrição |
|---|---|
| 📈 **Dashboard** | KPIs executivos + Ranking IPI + Distribuição por classificação |
| 🔧 **Custo Interno** | Cadastro completo de custos: material, MO, overhead, energia, depreciação |
| 📊 **Base IPI** | Modelo preditivo com cálculo automático do IPI e veredito |
| 🏭 **Capacidade** | Validação de horas disponíveis vs. demandadas por célula produtiva |
| ⚙️ **Config** | Integração JSONBin + backup/importação de dados |

---

## 🧮 Fórmula IPI

```
IPI = (0,40 × Score Lead Time)
    + (0,30 × Score Economia)
    + (0,20 × Score Impacto Operacional)
    + (0,10 × (1 − Score Complexidade))
```

| Critério | Score |
|---|---|
| Lead Time > 90 dias | 1,0 |
| Lead Time 60–90 dias | 0,8 |
| Lead Time 30–60 dias | 0,5 |
| Lead Time < 30 dias | 0,2 |
| Economia ≥ 40% | 1,0 |
| Economia 30–40% | 0,8 |
| Economia 20–30% | 0,5 |
| Economia < 20% | 0,2 |

### Classificação Final

| IPI | Classificação |
|---|---|
| ≥ 0,75 | 🟢 PRIORIDADE ESTRATÉGICA |
| 0,60 – 0,75 | 🟡 PRIORIDADE ALTA |
| 0,40 – 0,60 | 🟠 OPORTUNIDADE |
| < 0,40 | 🔴 BAIXA PRIORIDADE |

> Se **Capacidade Técnica = Não** → IPI = 0 automaticamente

---

## 📁 Estrutura do Projeto

```
smartdecision/
├── index.html           ← App principal (todas as páginas)
├── css/
│   └── style.css        ← Estilos completos
├── js/
│   ├── api.js           ← Motor IPI + integração JSONBin
│   └── app.js           ← Lógica de todos os módulos
└── README.md
```

---

## 🔄 Fluxo de Uso

```
1. Cadastrar célula produtiva (🏭 Capacidade)
2. Cadastrar custo interno do componente (🔧 Custo Interno)
3. Adicionar item na base de internalização (📊 Base IPI)
   → O custo é puxado automaticamente pelo ID do item
   → IPI calculado instantaneamente
4. Verificar ranking e vereditos (📈 Dashboard)
5. Validar capacidade da oficina (🏭 Capacidade)
```

---

## 💾 Backup e Portabilidade

- Exporte um JSON completo em **⚙️ Config → Exportar Backup**
- Importe dados de outra instância em **Importar JSON**
- Os dados ficam salvos localmente mesmo sem JSONBin configurado

---

*Sistema desenvolvido para a Oficina Florestal — Ribas do Rio Pardo*
*Modelo IPI baseado no documento técnico de Priorização de Internalização v1*
