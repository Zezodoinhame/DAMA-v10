'use client';
import { useState, useEffect, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';

const PieChart = dynamic(() => import('recharts').then(m => m.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then(m => m.Pie), { ssr: false });
const Cell = dynamic(() => import('recharts').then(m => m.Cell), { ssr: false });
const LineChart = dynamic(() => import('recharts').then(m => m.LineChart), { ssr: false });
const Line = dynamic(() => import('recharts').then(m => m.Line), { ssr: false });
const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });
const Bar = dynamic(() => import('recharts').then(m => m.Bar), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const Treemap = dynamic(() => import('recharts').then(m => m.Treemap), { ssr: false });

// Formatação
const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const fmtK = v => v >= 1e6 ? `R$ ${(v/1e6).toFixed(2)}M` : v >= 1e3 ? `R$ ${(v/1e3).toFixed(1)}K` : fmt(v);
const pct = v => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
const parseNum = s => parseFloat(String(s||'').replace(/[^\d,.-]/g,'').replace(',','.')) || 0;

// Cores
const COLORS = { rf: '#f97316', rv: '#22c55e', fiis: '#3b82f6', fundos: '#a855f7', accent: '#d4af37' };
const SETOR_COLORS = {
  'Petróleo': '#ef4444', 'Mineração': '#f97316', 'Bancos': '#22c55e', 'Bebidas': '#eab308',
  'Serviços Fin.': '#3b82f6', 'Bens Industriais': '#8b5cf6', 'Locação': '#ec4899', 'Papel/Celulose': '#14b8a6',
  'Siderurgia': '#6366f1', 'Aviação': '#f43f5e', 'Alimentos': '#84cc16', 'Varejo': '#06b6d4',
  'Energia': '#a855f7', 'Telecom': '#0ea5e9', 'Tecnologia': '#10b981', 'Saúde': '#f472b6',
  'Saneamento': '#2dd4bf', 'Seguros': '#fbbf24', 'Holding': '#a3e635'
};

// Base de dados
const ACOES = {
  PETR4: { nome: 'Petrobras PN', setor: 'Petróleo', preco: 36.80, var: 1.25, dy: 14.2, pl: 4.2, pvp: 1.1 },
  PETR3: { nome: 'Petrobras ON', setor: 'Petróleo', preco: 40.20, var: 1.18, dy: 13.8, pl: 4.5, pvp: 1.2 },
  VALE3: { nome: 'Vale ON', setor: 'Mineração', preco: 59.20, var: -0.85, dy: 8.5, pl: 5.8, pvp: 1.4 },
  ITUB4: { nome: 'Itaú Unibanco PN', setor: 'Bancos', preco: 33.50, var: 0.45, dy: 6.8, pl: 8.2, pvp: 1.8 },
  BBDC4: { nome: 'Bradesco PN', setor: 'Bancos', preco: 11.90, var: -0.35, dy: 9.2, pl: 7.5, pvp: 0.9 },
  BBAS3: { nome: 'Banco do Brasil ON', setor: 'Bancos', preco: 27.80, var: 0.92, dy: 11.5, pl: 4.8, pvp: 0.8 },
  ABEV3: { nome: 'Ambev ON', setor: 'Bebidas', preco: 11.45, var: -0.22, dy: 5.8, pl: 14.2, pvp: 2.8 },
  B3SA3: { nome: 'B3 ON', setor: 'Serviços Fin.', preco: 10.25, var: -0.68, dy: 7.2, pl: 12.5, pvp: 2.5 },
  WEGE3: { nome: 'WEG ON', setor: 'Bens Industriais', preco: 53.80, var: 1.55, dy: 1.2, pl: 35.0, pvp: 9.5 },
  RENT3: { nome: 'Localiza ON', setor: 'Locação', preco: 38.50, var: 0.72, dy: 2.8, pl: 18.5, pvp: 2.2 },
  SUZB3: { nome: 'Suzano ON', setor: 'Papel/Celulose', preco: 55.20, var: -1.12, dy: 3.5, pl: 8.2, pvp: 1.5 },
  GGBR4: { nome: 'Gerdau PN', setor: 'Siderurgia', preco: 17.80, var: 0.42, dy: 5.2, pl: 5.5, pvp: 0.9 },
  EMBR3: { nome: 'Embraer ON', setor: 'Aviação', preco: 56.40, var: 2.35, dy: 0.8, pl: 22.0, pvp: 3.2 },
  JBSS3: { nome: 'JBS ON', setor: 'Alimentos', preco: 36.80, var: 1.05, dy: 4.2, pl: 6.8, pvp: 1.8 },
  LREN3: { nome: 'Lojas Renner ON', setor: 'Varejo', preco: 14.20, var: 0.28, dy: 3.5, pl: 12.8, pvp: 2.0 },
  MGLU3: { nome: 'Magazine Luiza ON', setor: 'Varejo', preco: 8.50, var: 2.15, dy: 0, pl: -15.0, pvp: 1.5 },
  PRIO3: { nome: 'PRIO ON', setor: 'Petróleo', preco: 40.20, var: 1.85, dy: 2.5, pl: 6.2, pvp: 2.8 },
  ELET3: { nome: 'Eletrobras ON', setor: 'Energia', preco: 36.50, var: 0.82, dy: 4.5, pl: 8.5, pvp: 0.7 },
  CPLE6: { nome: 'Copel PNB', setor: 'Energia', preco: 9.80, var: 0.62, dy: 7.5, pl: 6.8, pvp: 0.8 },
  CMIG4: { nome: 'Cemig PN', setor: 'Energia', preco: 10.90, var: 0.55, dy: 12.2, pl: 5.2, pvp: 0.9 },
  VIVT3: { nome: 'Telefônica Brasil ON', setor: 'Telecom', preco: 51.80, var: 0.22, dy: 5.8, pl: 15.5, pvp: 1.2 },
  TOTS3: { nome: 'Totvs ON', setor: 'Tecnologia', preco: 28.50, var: 0.95, dy: 1.5, pl: 28.0, pvp: 4.5 },
  SBSP3: { nome: 'Sabesp ON', setor: 'Saneamento', preco: 95.80, var: 1.25, dy: 2.5, pl: 12.0, pvp: 1.8 },
  TAEE11: { nome: 'Taesa UNT', setor: 'Energia', preco: 34.20, var: 0.32, dy: 9.8, pl: 7.5, pvp: 1.5 },
  ITSA4: { nome: 'Itaúsa PN', setor: 'Holding', preco: 9.85, var: 0.42, dy: 8.2, pl: 6.8, pvp: 1.2 },
  BBSE3: { nome: 'BB Seguridade ON', setor: 'Seguros', preco: 35.20, var: 0.85, dy: 8.5, pl: 9.2, pvp: 5.5 },
  BPAC11: { nome: 'BTG Pactual UNT', setor: 'Bancos', preco: 32.50, var: 1.12, dy: 3.2, pl: 11.5, pvp: 2.2 },
  RDOR3: { nome: "Rede D'Or ON", setor: 'Saúde', preco: 26.80, var: 0.75, dy: 1.2, pl: 25.0, pvp: 2.8 },
  HAPV3: { nome: 'Hapvida ON', setor: 'Saúde', preco: 3.20, var: -1.52, dy: 0, pl: -8.0, pvp: 1.2 },
};

const FIIS = {
  HGLG11: { nome: 'CSHG Logística', seg: 'Logística', preco: 156.80, var: 0.32, dy: 8.8, pvp: 0.92 },
  XPLG11: { nome: 'XP Log', seg: 'Logística', preco: 96.50, var: 0.55, dy: 9.5, pvp: 0.88 },
  BTLG11: { nome: 'BTG Log', seg: 'Logística', preco: 97.80, var: 0.28, dy: 8.9, pvp: 0.90 },
  HGBS11: { nome: 'Hedge Brasil Shopping', seg: 'Shoppings', preco: 195.50, var: 0.35, dy: 8.2, pvp: 0.78 },
  XPML11: { nome: 'XP Malls', seg: 'Shoppings', preco: 100.80, var: 0.42, dy: 9.0, pvp: 0.82 },
  VISC11: { nome: 'Vinci Shopping', seg: 'Shoppings', preco: 113.50, var: 0.25, dy: 8.5, pvp: 0.80 },
  KNRI11: { nome: 'Kinea Renda Imob', seg: 'Lajes', preco: 140.50, var: 0.15, dy: 8.0, pvp: 0.72 },
  HGRE11: { nome: 'CSHG Real Estate', seg: 'Lajes', preco: 125.80, var: 0.12, dy: 8.2, pvp: 0.68 },
  MXRF11: { nome: 'Maxi Renda', seg: 'Papel', preco: 9.85, var: -0.18, dy: 12.5, pvp: 0.95 },
  KNCR11: { nome: 'Kinea Rendimentos', seg: 'Papel', preco: 100.20, var: 0.22, dy: 11.2, pvp: 0.98 },
  RECR11: { nome: 'REC Recebíveis', seg: 'Papel', preco: 84.50, var: 0.12, dy: 11.8, pvp: 0.92 },
  IRDM11: { nome: 'Iridium Recebíveis', seg: 'Papel', preco: 76.80, var: -0.35, dy: 12.0, pvp: 0.88 },
  CPTS11: { nome: 'Capitânia Securities', seg: 'Papel', preco: 80.50, var: -0.25, dy: 12.2, pvp: 0.90 },
  KNIP11: { nome: 'Kinea Índices', seg: 'Papel', preco: 88.50, var: 0.08, dy: 11.0, pvp: 0.92 },
  BCFF11: { nome: 'BTG Pactual FoF', seg: 'FoF', preco: 67.50, var: -0.32, dy: 10.8, pvp: 0.82 },
  RBRF11: { nome: 'RBR Alpha', seg: 'FoF', preco: 72.80, var: 0.22, dy: 10.2, pvp: 0.85 },
  TGAR11: { nome: 'TG Ativo Real', seg: 'Híbrido', preco: 115.20, var: 0.45, dy: 11.2, pvp: 0.95 },
  RZTR11: { nome: 'Riza Terrax', seg: 'Agro', preco: 90.20, var: 0.52, dy: 10.5, pvp: 0.88 },
};

const FUNDOS = {
  '97929213000134': { nome: 'Alaska Black FIC FIA II', classe: 'Ações', gestor: 'Alaska', rentMes: 2.15, rentAno: 18.5, rent12m: 22.8, rent24m: 45.2, rent36m: 68.5 },
  '11314664000130': { nome: 'SPX Nimitz FIC FIM', classe: 'Multimercado', gestor: 'SPX Capital', rentMes: 1.25, rentAno: 14.8, rent12m: 16.2, rent24m: 32.5, rent36m: 48.8 },
  '73232530000139': { nome: 'Verde FIC FIM', classe: 'Multimercado', gestor: 'Verde Asset', rentMes: 1.18, rentAno: 14.5, rent12m: 16.8, rent24m: 35.2, rent36m: 52.5 },
  '18391138000118': { nome: 'Kapitalo Kappa FIC FIM', classe: 'Multimercado', gestor: 'Kapitalo', rentMes: 0.95, rentAno: 12.5, rent12m: 14.8, rent24m: 28.5, rent36m: 42.2 },
  '09143435000136': { nome: 'Adam Macro II FIC FIM', classe: 'Multimercado', gestor: 'Adam Capital', rentMes: 1.12, rentAno: 13.8, rent12m: 15.5, rent24m: 30.8, rent36m: 46.5 },
  '06916384000173': { nome: 'Dynamo Cougar FIC FIA', classe: 'Ações', gestor: 'Dynamo', rentMes: 1.65, rentAno: 16.5, rent12m: 20.2, rent24m: 42.5, rent36m: 65.8 },
  '03319016000150': { nome: 'Atmos Ações FIC FIA', classe: 'Ações', gestor: 'Atmos Capital', rentMes: 1.78, rentAno: 17.2, rent12m: 21.5, rent24m: 44.8, rent36m: 70.2 },
  '18600711000181': { nome: 'Kinea Chronos FIC FIM', classe: 'Multimercado', gestor: 'Kinea', rentMes: 0.98, rentAno: 13.2, rent12m: 15.2, rent24m: 29.5, rent36m: 44.8 },
};

// API BCB
async function fetchFocus() {
  const y = new Date().getFullYear() + 1, r = {};
  for (const ind of ['Selic', 'IPCA', 'PIB Total', 'Câmbio']) {
    try {
      const res = await fetch(`https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?$filter=Indicador eq '${ind}' and DataReferencia eq '${y}'&$orderby=Data desc&$top=1&$format=json`);
      const d = await res.json();
      if (d.value?.[0]) r[ind] = d.value[0].Mediana;
    } catch {}
  }
  return r;
}

async function fetchCDI() {
  try {
    const r = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4189/dados/ultimos/1?formato=json');
    const d = await r.json();
    return d?.[0] ? parseFloat(d[0].valor) : 14.25;
  } catch { return 14.25; }
}

// Gerar histórico simulado
const gerarHistorico = (patrimonio) => {
  const meses = [];
  const hoje = new Date();
  let carteira = patrimonio * 0.4, ibov = 100, cdi = 100;
  for (let i = 24; i >= 0; i--) {
    const d = new Date(hoje); d.setMonth(d.getMonth() - i);
    carteira *= (1 + (0.8 + Math.random() * 2.5) / 100);
    ibov *= (1 + (-0.5 + Math.random() * 1.5) / 100);
    cdi *= (1 + (0.9 + Math.random() * 0.3) / 100);
    meses.push({
      mes: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      carteira: ((carteira / (patrimonio * 0.4) - 1) * 100).toFixed(1),
      ibov: ((ibov / 100 - 1) * 100).toFixed(1),
      cdi: ((cdi / 100 - 1) * 100).toFixed(1)
    });
  }
  return meses;
};

export default function Home() {
  const [portfolio, setPortfolio] = useState([{ id: 1, produto: '', taxa: '', tributacao: 'ISENTO', valor: '' }]);
  const [client, setClient] = useState({ nome: '', perfilRisco: 'Moderado' });
  const [acoes, setAcoes] = useState([]);
  const [fiis, setFiis] = useState([]);
  const [fundos, setFundos] = useState([]);
  const [inputs, setInputs] = useState({ ticker: '', qtdAcao: '100', fii: '', qtdFii: '100', cnpj: '', valorFundo: '' });
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [generating, setGenerating] = useState(false);
  const [focus, setFocus] = useState({});
  const [cdi, setCdi] = useState(14.25);
  const [view, setView] = useState('dashboard');
  const [logoPreview, setLogoPreview] = useState(null);
  const [menuOpen, setMenuOpen] = useState(null);
  
  // Estados das ferramentas
  const [compFundos, setCompFundos] = useState([]);
  const [compAcoes, setCompAcoes] = useState([]);
  const [calcRF, setCalcRF] = useState({ valor: '10000', taxa: '14', periodo: '12', tipo: 'pos' });
  const [orcamento, setOrcamento] = useState({ receita: '', despesas: [], meta: '' });
  
  const logoRef = useRef(null);

  useEffect(() => { (async () => { const [f, c] = await Promise.all([fetchFocus(), fetchCDI()]); setFocus(f); setCdi(c); })(); }, []);

  const showMsg = (text, type = 'error') => { setMsg({ text, type }); setTimeout(() => setMsg({ text: '', type: '' }), 4000); };

  // Handlers básicos
  const addRowRF = () => setPortfolio([...portfolio, { id: Date.now(), produto: '', taxa: '', tributacao: 'ISENTO', valor: '' }]);
  const removeRowRF = id => portfolio.length > 1 && setPortfolio(portfolio.filter(p => p.id !== id));
  const updateRowRF = (id, k, v) => setPortfolio(portfolio.map(p => p.id === id ? { ...p, [k]: v } : p));

  const addAcao = () => {
    const t = inputs.ticker.toUpperCase().trim();
    if (!t) return;
    if (acoes.find(a => a.ticker === t)) { showMsg(`${t} já na carteira`); return; }
    const data = ACOES[t];
    if (data) {
      const qtd = parseInt(inputs.qtdAcao) || 100;
      setAcoes([...acoes, { ticker: t, ...data, quantidade: qtd, valorTotal: data.preco * qtd }]);
      setInputs(p => ({ ...p, ticker: '', qtdAcao: '100' }));
      showMsg(`${t} adicionado!`, 'success');
    } else showMsg(`Ticker não encontrado. Disponíveis: ${Object.keys(ACOES).slice(0,8).join(', ')}...`);
  };

  const addFII = () => {
    const t = inputs.fii.toUpperCase().trim();
    if (!t) return;
    if (fiis.find(f => f.ticker === t)) { showMsg(`${t} já na carteira`); return; }
    const data = FIIS[t];
    if (data) {
      const qtd = parseInt(inputs.qtdFii) || 100;
      setFiis([...fiis, { ticker: t, ...data, quantidade: qtd, valorTotal: data.preco * qtd }]);
      setInputs(p => ({ ...p, fii: '', qtdFii: '100' }));
      showMsg(`${t} adicionado!`, 'success');
    } else showMsg(`FII não encontrado. Disponíveis: ${Object.keys(FIIS).slice(0,8).join(', ')}...`);
  };

  const addFundo = () => {
    const c = inputs.cnpj.replace(/\D/g, '');
    if (c.length < 14) { showMsg('CNPJ inválido'); return; }
    if (fundos.find(f => f.cnpj === c)) { showMsg('Fundo já na carteira'); return; }
    const data = FUNDOS[c];
    if (data) {
      setFundos([...fundos, { cnpj: c, ...data, valorInvestido: parseNum(inputs.valorFundo) || 10000 }]);
      setInputs(p => ({ ...p, cnpj: '', valorFundo: '' }));
      showMsg(`${data.nome} adicionado!`, 'success');
    } else showMsg('CNPJ não encontrado. Ex: 97929213000134 (Alaska), 11314664000130 (SPX)');
  };

  // Cálculos
  const totalRF = portfolio.reduce((s, p) => s + parseNum(p.valor), 0);
  const totalAcoes = acoes.reduce((s, a) => s + a.valorTotal, 0);
  const totalFIIs = fiis.reduce((s, f) => s + f.valorTotal, 0);
  const totalFundos = fundos.reduce((s, f) => s + f.valorInvestido, 0);
  const patrimonio = totalRF + totalAcoes + totalFIIs + totalFundos;
  const ativosRF = portfolio.filter(p => p.produto && parseNum(p.valor) > 0);
  const percRF = patrimonio > 0 ? Math.round((totalRF / patrimonio) * 100) : 0;
  const percRV = patrimonio > 0 ? Math.round((totalAcoes / patrimonio) * 100) : 0;
  const percFIIs = patrimonio > 0 ? Math.round((totalFIIs / patrimonio) * 100) : 0;
  const percFundos = patrimonio > 0 ? Math.round((totalFundos / patrimonio) * 100) : 0;
  const volatilidade = 2.01 + (percRV * 0.08);
  const rentabilidade = 12.5 + (percRV * 0.15) + (percFIIs * 0.1);
  const riscoRetorno = rentabilidade / volatilidade;

  const pieData = [
    { name: 'Renda Fixa', value: totalRF, color: COLORS.rf },
    { name: 'Renda Variável', value: totalAcoes, color: COLORS.rv },
    { name: 'FIIs', value: totalFIIs, color: COLORS.fiis },
    { name: 'Fundos', value: totalFundos, color: COLORS.fundos },
  ].filter(d => d.value > 0);

  const historico = useMemo(() => gerarHistorico(patrimonio || 100000), [patrimonio]);
  const isValid = (ativosRF.length + acoes.length + fiis.length + fundos.length) > 0 && patrimonio > 0;

  // Mapa de ações por setor
  const mapaAcoes = useMemo(() => {
    const setores = {};
    Object.entries(ACOES).forEach(([ticker, data]) => {
      if (!setores[data.setor]) setores[data.setor] = [];
      setores[data.setor].push({ ticker, ...data });
    });
    return Object.entries(setores).map(([name, children]) => ({
      name,
      children: children.map(a => ({ name: a.ticker, size: Math.abs(a.var) * 10 + 10, var: a.var, preco: a.preco }))
    }));
  }, []);

  // Calculadora RF
  const resultadoRF = useMemo(() => {
    const v = parseNum(calcRF.valor);
    const t = parseNum(calcRF.taxa) / 100;
    const p = parseInt(calcRF.periodo) || 12;
    const mensal = t / 12;
    let montante = v;
    const evolucao = [{ mes: 0, valor: v }];
    for (let i = 1; i <= p; i++) {
      montante *= (1 + mensal);
      evolucao.push({ mes: i, valor: Math.round(montante) });
    }
    const rendimento = montante - v;
    const ir = p <= 6 ? 0.225 : p <= 12 ? 0.20 : p <= 24 ? 0.175 : 0.15;
    const irValor = calcRF.tipo === 'pos' ? 0 : rendimento * ir;
    return { montante: Math.round(montante), rendimento: Math.round(rendimento), ir: Math.round(irValor), liquido: Math.round(montante - irValor), evolucao };
  }, [calcRF]);

  // Comparador de fundos
  const dadosCompFundos = useMemo(() => {
    return compFundos.map(cnpj => {
      const f = FUNDOS[cnpj];
      return f ? { cnpj, nome: f.nome.substring(0, 15), mes: f.rentMes, ano: f.rentAno, '12m': f.rent12m, '24m': f.rent24m, '36m': f.rent36m } : null;
    }).filter(Boolean);
  }, [compFundos]);

  // Comparador de ações
  const dadosCompAcoes = useMemo(() => {
    return compAcoes.map(t => {
      const a = ACOES[t];
      return a ? { ticker: t, nome: a.nome.substring(0, 12), preco: a.preco, var: a.var, dy: a.dy, pl: a.pl, pvp: a.pvp } : null;
    }).filter(Boolean);
  }, [compAcoes]);

  // Orçamento
  const totalDespesas = orcamento.despesas.reduce((s, d) => s + parseNum(d.valor), 0);
  const saldo = parseNum(orcamento.receita) - totalDespesas;

  // Componentes auxiliares
  const Card = ({ children, className = '' }) => <div className={`bg-[#1f1f23] rounded-xl p-5 ${className}`}>{children}</div>;
  const MetricCard = ({ icon, label, value }) => (
    <div className="flex items-center gap-3 p-3 bg-[#27272a] rounded-lg">
      <span className="text-lg">{icon}</span>
      <div><p className="text-zinc-500 text-xs">{label}</p><p className="text-white font-bold">{value}</p></div>
    </div>
  );
  const AllocBar = ({ label, perc, color }) => (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-zinc-400">Carteira de<br/><span className="text-white font-semibold">{label}</span></span>
        <span className="text-white font-bold">{perc}%</span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${perc}%`, background: color }} />
      </div>
    </div>
  );

  // Menu dropdown
  const Dropdown = ({ title, items, isOpen, onToggle }) => (
    <div className="relative">
      <button onClick={onToggle} className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-zinc-400 hover:bg-zinc-800 transition">
        <span>{title}</span>
        <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
      </button>
      {isOpen && (
        <div className="ml-4 mt-1 space-y-1 border-l-2 border-zinc-700 pl-3">
          {items.map(([id, icon, label]) => (
            <button key={id} onClick={() => { setView(id); setMenuOpen(null); }} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${view === id ? 'bg-zinc-700/50 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
              <span>{icon}</span>{label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Gerar PDF (resumido)
  const gerarPDF = async () => {
    setGenerating(true);
    try {
      const { jsPDF } = await import('jspdf');
      await import('jspdf-autotable');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 10;
      const BG = [18, 18, 20], CARD = [31, 31, 35], WHITE = [255, 255, 255], GRAY = [161, 161, 170];
      
      pdf.setFillColor(...BG); pdf.rect(0, 0, W, H, 'F');
      pdf.setFillColor(...CARD); pdf.roundedRect(M, M, W - M*2, 18, 2, 2, 'F');
      pdf.setTextColor(...WHITE); pdf.setFontSize(14); pdf.setFont('helvetica', 'bold');
      pdf.text('DAMA Portfolio', M + 5, M + 12);
      pdf.setFontSize(10); pdf.text(client.nome || 'Cliente', W/2, M + 12, { align: 'center' });
      
      let y = M + 25;
      pdf.setFontSize(9); pdf.text(`Patrimônio: ${fmt(patrimonio)}`, M, y);
      pdf.text(`Risco/Retorno: ${riscoRetorno.toFixed(2)}`, M + 60, y);
      pdf.text(`Rentabilidade: ${rentabilidade.toFixed(2)}% a.a`, M + 120, y);
      y += 10;

      const tableStyle = { theme: 'plain', styles: { fillColor: CARD, textColor: WHITE, fontSize: 6, cellPadding: 2 }, headStyles: { fillColor: [40, 40, 45], textColor: GRAY, fontSize: 5 } };

      if (ativosRF.length > 0) {
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.text('Renda Fixa', M, y); y += 5;
        pdf.autoTable({ startY: y, head: [['Produto', 'Taxa', 'Tributação', 'Valor']], body: ativosRF.map(p => [p.produto, p.taxa, p.tributacao, fmt(parseNum(p.valor))]), ...tableStyle, margin: { left: M, right: M } });
        y = pdf.lastAutoTable.finalY + 5;
      }
      if (acoes.length > 0) {
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.text('Ações', M, y); y += 5;
        pdf.autoTable({ startY: y, head: [['Ticker', 'Empresa', 'Qtd', 'Total']], body: acoes.map(a => [a.ticker, a.nome, a.quantidade, fmt(a.valorTotal)]), ...tableStyle, margin: { left: M, right: M } });
        y = pdf.lastAutoTable.finalY + 5;
      }
      if (fiis.length > 0) {
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.text('FIIs', M, y); y += 5;
        pdf.autoTable({ startY: y, head: [['Ticker', 'Nome', 'DY', 'Total']], body: fiis.map(f => [f.ticker, f.nome, `${f.dy}%`, fmt(f.valorTotal)]), ...tableStyle, margin: { left: M, right: M } });
        y = pdf.lastAutoTable.finalY + 5;
      }
      if (fundos.length > 0) {
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.text('Fundos', M, y); y += 5;
        pdf.autoTable({ startY: y, head: [['Fundo', '12M', 'Valor']], body: fundos.map(f => [f.nome.substring(0,25), pct(f.rent12m), fmt(f.valorInvestido)]), ...tableStyle, margin: { left: M, right: M } });
      }

      pdf.setFillColor(...CARD); pdf.rect(0, H - 8, W, 8, 'F');
      pdf.setTextColor(...GRAY); pdf.setFontSize(5);
      pdf.text('DAMA Portfolio | BCB Focus, B3', W/2, H - 3, { align: 'center' });

      pdf.save(`DAMA-${client.nome || 'Relatorio'}-${new Date().toISOString().split('T')[0]}.pdf`);
      showMsg('PDF gerado!', 'success');
    } catch (e) { showMsg('Erro: ' + e.message); }
    setGenerating(false);
  };

  return (
    <div className="min-h-screen bg-[#121214] text-white">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-56 bg-[#1f1f23] border-r border-zinc-800 p-4 flex flex-col overflow-y-auto">
        <div className="flex items-center gap-3 mb-6">
          {logoPreview ? <img src={logoPreview} className="w-10 h-10 rounded-lg object-cover" /> : <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-amber-600"><span className="font-bold">D</span></div>}
          <div><p className="font-bold">DAMA</p><p className="text-[10px] text-zinc-500">Portfolio v9.1</p></div>
        </div>

        <nav className="flex-1 space-y-1">
          {/* Investimentos */}
          <Dropdown 
            title="📊 Investimentos" 
            isOpen={menuOpen === 'invest'} 
            onToggle={() => setMenuOpen(menuOpen === 'invest' ? null : 'invest')}
            items={[['dashboard', '📈', 'Dashboard'], ['carteira', '💼', 'Renda Fixa'], ['acoes', '📊', 'Ações'], ['fiis', '🏢', 'FIIs'], ['fundos', '🏦', 'Fundos']]}
          />
          
          {/* Ferramentas */}
          <Dropdown 
            title="🛠️ Ferramentas" 
            isOpen={menuOpen === 'tools'} 
            onToggle={() => setMenuOpen(menuOpen === 'tools' ? null : 'tools')}
            items={[['compFundos', '📊', 'Comparador Fundos'], ['compAcoes', '📈', 'Comparador Ações'], ['calcRF', '🧮', 'Calculadora RF'], ['mapaAcoes', '🗺️', 'Mapa de Ações'], ['orcamento', '💰', 'Orçamento']]}
          />

          <button onClick={() => setView('config')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${view === 'config' ? 'bg-zinc-700/50 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}>
            <span>⚙️</span> Configurações
          </button>
        </nav>

        <button onClick={gerarPDF} disabled={!isValid || generating} className={`w-full py-3 rounded-lg font-semibold text-sm transition mt-4 ${isValid && !generating ? 'bg-red-600 hover:bg-red-500' : 'bg-zinc-800 text-zinc-500'}`}>
          {generating ? '⏳ Gerando...' : '📄 Gerar PDF'}
        </button>
      </aside>

      {/* Main */}
      <main className="ml-56 p-6">
        {msg.text && <div className={`mb-4 p-3 rounded-lg text-sm ${msg.type === 'success' ? 'bg-emerald-900/40 text-emerald-400' : 'bg-red-900/40 text-red-400'}`}>{msg.text}</div>}

        {/* Dashboard */}
        {view === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-6">
              <Card className="col-span-2">
                <h2 className="text-lg font-semibold mb-4">Sua carteira</h2>
                <div className="flex items-center gap-8">
                  <div className="relative">
                    <ResponsiveContainer width={200} height={200}>
                      <PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} dataKey="value" stroke="none">{pieData.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie></PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center"><p className="text-2xl font-bold">{fmtK(patrimonio)}</p></div>
                  </div>
                  <div className="flex-1 space-y-3">
                    <MetricCard icon="💰" label="Vol. Financeiro" value={fmt(patrimonio)} />
                    <MetricCard icon="⚖️" label="Risco/Retorno" value={riscoRetorno.toFixed(2)} />
                    <MetricCard icon="📉" label="Volatilidade" value={`${volatilidade.toFixed(2)}% a.a`} />
                    <MetricCard icon="📈" label="Rentabilidade" value={`${rentabilidade.toFixed(2)}% a.a`} />
                  </div>
                </div>
                <div className="flex gap-4 mt-4">{pieData.map((d, i) => <div key={i} className="flex items-center gap-2"><div className="w-3 h-3 rounded" style={{ background: d.color }} /><span className="text-xs text-zinc-400">{d.name}</span></div>)}</div>
              </Card>
              <Card>
                <AllocBar label="Renda Fixa" perc={percRF} color={COLORS.rf} />
                <AllocBar label="Renda Variável" perc={percRV} color={COLORS.rv} />
                <AllocBar label="Fundos Imobiliários" perc={percFIIs} color={COLORS.fiis} />
                <AllocBar label="Fundos de Investimento" perc={percFundos} color={COLORS.fundos} />
                <div className="mt-4 pt-4 border-t border-zinc-800"><p className="text-zinc-500 text-xs">Patrimônio atual:</p><p className="text-2xl font-bold">{fmt(patrimonio)}</p></div>
              </Card>
            </div>
            <Card>
              <h2 className="text-lg font-semibold mb-4">Histórico teórico</h2>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={historico}>
                  <XAxis dataKey="mes" tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} />
                  <YAxis tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip contentStyle={{ background: '#27272a', border: 'none', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="carteira" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="ibov" stroke="#f97316" strokeWidth={1.5} dot={false} />
                  <Line type="monotone" dataKey="cdi" stroke="#22c55e" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        {/* Renda Fixa */}
        {view === 'carteira' && (
          <Card>
            <div className="flex justify-between items-center mb-4"><h2 className="text-lg font-semibold">💼 Renda Fixa</h2><button onClick={addRowRF} className="text-sm text-amber-400">+ Adicionar</button></div>
            <div className="space-y-2">
              {portfolio.map(item => (
                <div key={item.id} className="grid grid-cols-5 gap-3 items-center">
                  <input type="text" value={item.produto} onChange={e => updateRowRF(item.id, 'produto', e.target.value.toUpperCase())} placeholder="CRA VALE 2030" className="col-span-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
                  <input type="text" value={item.taxa} onChange={e => updateRowRF(item.id, 'taxa', e.target.value)} placeholder="CDI + 2%" className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
                  <select value={item.tributacao} onChange={e => updateRowRF(item.id, 'tributacao', e.target.value)} className={`rounded-lg px-3 py-2 text-sm font-medium ${item.tributacao === 'ISENTO' ? 'bg-emerald-900/40 text-emerald-400' : 'bg-amber-900/40 text-amber-400'}`}><option>ISENTO</option><option>REGRESSIVA</option></select>
                  <div className="flex gap-2"><input type="text" value={item.valor} onChange={e => updateRowRF(item.id, 'valor', e.target.value)} placeholder="100.000" className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-right" /><button onClick={() => removeRowRF(item.id)} disabled={portfolio.length === 1} className="text-zinc-500 hover:text-red-400 disabled:opacity-30">✕</button></div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-800 flex justify-end"><span className="text-zinc-400 mr-2">Total:</span><span className="text-xl font-bold text-emerald-400">{fmt(totalRF)}</span></div>
          </Card>
        )}

        {/* Ações */}
        {view === 'acoes' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">📈 Ações</h2>
            <div className="flex gap-3 mb-4">
              <input type="text" value={inputs.ticker} onChange={e => setInputs(p => ({ ...p, ticker: e.target.value.toUpperCase() }))} onKeyDown={e => e.key === 'Enter' && addAcao()} placeholder="Ex: PETR4" className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
              <input type="number" value={inputs.qtdAcao} onChange={e => setInputs(p => ({ ...p, qtdAcao: e.target.value }))} className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center" />
              <button onClick={addAcao} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium">Adicionar</button>
            </div>
            {acoes.length > 0 && <table className="w-full text-sm"><thead><tr className="text-zinc-500 text-xs"><th className="text-left py-2">Ticker</th><th className="text-left">Empresa</th><th className="text-right">Qtd</th><th className="text-right">Preço</th><th className="text-right">Var.</th><th className="text-right">Total</th><th></th></tr></thead><tbody>{acoes.map(a => <tr key={a.ticker} className="border-t border-zinc-800"><td className="py-2 font-bold">{a.ticker}</td><td className="text-zinc-400">{a.nome}</td><td className="text-right">{a.quantidade}</td><td className="text-right">{fmt(a.preco)}</td><td className={`text-right ${a.var >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(a.var)}</td><td className="text-right font-medium">{fmt(a.valorTotal)}</td><td><button onClick={() => setAcoes(acoes.filter(x => x.ticker !== a.ticker))} className="text-zinc-500 hover:text-red-400 ml-2">✕</button></td></tr>)}</tbody></table>}
          </Card>
        )}

        {/* FIIs */}
        {view === 'fiis' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">🏢 FIIs</h2>
            <div className="flex gap-3 mb-4">
              <input type="text" value={inputs.fii} onChange={e => setInputs(p => ({ ...p, fii: e.target.value.toUpperCase() }))} onKeyDown={e => e.key === 'Enter' && addFII()} placeholder="Ex: HGLG11" className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
              <input type="number" value={inputs.qtdFii} onChange={e => setInputs(p => ({ ...p, qtdFii: e.target.value }))} className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center" />
              <button onClick={addFII} className="px-5 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium">Adicionar</button>
            </div>
            {fiis.length > 0 && <table className="w-full text-sm"><thead><tr className="text-zinc-500 text-xs"><th className="text-left py-2">Ticker</th><th className="text-left">Nome</th><th className="text-right">Qtd</th><th className="text-right">DY</th><th className="text-right">Total</th><th></th></tr></thead><tbody>{fiis.map(f => <tr key={f.ticker} className="border-t border-zinc-800"><td className="py-2 font-bold">{f.ticker}</td><td className="text-zinc-400">{f.nome}</td><td className="text-right">{f.quantidade}</td><td className="text-right text-emerald-400">{f.dy}%</td><td className="text-right font-medium">{fmt(f.valorTotal)}</td><td><button onClick={() => setFiis(fiis.filter(x => x.ticker !== f.ticker))} className="text-zinc-500 hover:text-red-400 ml-2">✕</button></td></tr>)}</tbody></table>}
          </Card>
        )}

        {/* Fundos */}
        {view === 'fundos' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">🏦 Fundos</h2>
            <div className="flex gap-3 mb-4">
              <input type="text" value={inputs.cnpj} onChange={e => setInputs(p => ({ ...p, cnpj: e.target.value }))} placeholder="CNPJ" className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
              <input type="text" value={inputs.valorFundo} onChange={e => setInputs(p => ({ ...p, valorFundo: e.target.value }))} placeholder="Valor" className="w-32 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
              <button onClick={addFundo} className="px-5 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-sm font-medium">Buscar</button>
            </div>
            {fundos.length > 0 && <div className="space-y-3">{fundos.map(f => <div key={f.cnpj} className="bg-zinc-800/50 rounded-lg p-4"><div className="flex justify-between"><div><p className="font-bold">{f.nome}</p><p className="text-zinc-500 text-xs">{f.classe} | {f.gestor}</p></div><button onClick={() => setFundos(fundos.filter(x => x.cnpj !== f.cnpj))} className="text-zinc-500 hover:text-red-400">✕</button></div><div className="grid grid-cols-4 gap-4 mt-3 text-xs"><div>Mês: <span className="text-emerald-400">{pct(f.rentMes)}</span></div><div>Ano: <span className="text-emerald-400">{pct(f.rentAno)}</span></div><div>12M: <span className="text-emerald-400">{pct(f.rent12m)}</span></div><div>Valor: <span className="font-bold">{fmt(f.valorInvestido)}</span></div></div></div>)}</div>}
          </Card>
        )}

        {/* === FERRAMENTAS === */}

        {/* Comparador de Fundos */}
        {view === 'compFundos' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">📊 Comparador de Fundos</h2>
            <div className="flex gap-3 mb-4 flex-wrap">
              {Object.entries(FUNDOS).slice(0, 6).map(([cnpj, f]) => (
                <button key={cnpj} onClick={() => setCompFundos(p => p.includes(cnpj) ? p.filter(c => c !== cnpj) : [...p, cnpj].slice(-4))} className={`px-3 py-1.5 rounded-lg text-xs transition ${compFundos.includes(cnpj) ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}>{f.nome.substring(0, 15)}</button>
              ))}
            </div>
            {dadosCompFundos.length > 0 && (
              <>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={[{ name: 'Mês', ...Object.fromEntries(dadosCompFundos.map(f => [f.nome, f.mes])) }, { name: '12M', ...Object.fromEntries(dadosCompFundos.map(f => [f.nome, f['12m']])) }, { name: '24M', ...Object.fromEntries(dadosCompFundos.map(f => [f.nome, f['24m']])) }, { name: '36M', ...Object.fromEntries(dadosCompFundos.map(f => [f.nome, f['36m']])) }]}>
                    <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#71717a', fontSize: 10 }} tickFormatter={v => `${v}%`} />
                    <Tooltip contentStyle={{ background: '#27272a', border: 'none', borderRadius: 8 }} />
                    {dadosCompFundos.map((f, i) => <Bar key={f.cnpj} dataKey={f.nome} fill={['#f97316', '#22c55e', '#3b82f6', '#a855f7'][i]} />)}
                  </BarChart>
                </ResponsiveContainer>
                <table className="w-full text-sm mt-4"><thead><tr className="text-zinc-500 text-xs"><th className="text-left">Fundo</th><th className="text-right">Mês</th><th className="text-right">12M</th><th className="text-right">24M</th><th className="text-right">36M</th></tr></thead><tbody>{dadosCompFundos.map(f => <tr key={f.cnpj} className="border-t border-zinc-800"><td className="py-2">{f.nome}</td><td className="text-right text-emerald-400">{pct(f.mes)}</td><td className="text-right text-emerald-400">{pct(f['12m'])}</td><td className="text-right text-emerald-400">{pct(f['24m'])}</td><td className="text-right text-emerald-400">{pct(f['36m'])}</td></tr>)}</tbody></table>
              </>
            )}
          </Card>
        )}

        {/* Comparador de Ações */}
        {view === 'compAcoes' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">📈 Comparador de Ações</h2>
            <div className="flex gap-2 mb-4 flex-wrap">
              {Object.keys(ACOES).slice(0, 12).map(t => (
                <button key={t} onClick={() => setCompAcoes(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t].slice(-5))} className={`px-3 py-1.5 rounded-lg text-xs transition ${compAcoes.includes(t) ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}>{t}</button>
              ))}
            </div>
            {dadosCompAcoes.length > 0 && (
              <table className="w-full text-sm"><thead><tr className="text-zinc-500 text-xs"><th className="text-left">Ticker</th><th className="text-left">Empresa</th><th className="text-right">Preço</th><th className="text-right">Var.</th><th className="text-right">DY</th><th className="text-right">P/L</th><th className="text-right">P/VP</th></tr></thead><tbody>{dadosCompAcoes.map(a => <tr key={a.ticker} className="border-t border-zinc-800"><td className="py-2 font-bold">{a.ticker}</td><td className="text-zinc-400">{a.nome}</td><td className="text-right">{fmt(a.preco)}</td><td className={`text-right ${a.var >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(a.var)}</td><td className="text-right text-amber-400">{a.dy}%</td><td className="text-right">{a.pl}</td><td className="text-right">{a.pvp}</td></tr>)}</tbody></table>
            )}
          </Card>
        )}

        {/* Calculadora RF */}
        {view === 'calcRF' && (
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <h2 className="text-lg font-semibold mb-4">🧮 Calculadora de Renda Fixa</h2>
              <div className="space-y-4">
                <div><label className="text-zinc-500 text-xs">Valor Inicial (R$)</label><input type="text" value={calcRF.valor} onChange={e => setCalcRF(p => ({ ...p, valor: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
                <div><label className="text-zinc-500 text-xs">Taxa Anual (%)</label><input type="text" value={calcRF.taxa} onChange={e => setCalcRF(p => ({ ...p, taxa: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
                <div><label className="text-zinc-500 text-xs">Período (meses)</label><input type="text" value={calcRF.periodo} onChange={e => setCalcRF(p => ({ ...p, periodo: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
                <div><label className="text-zinc-500 text-xs">Tipo</label><select value={calcRF.tipo} onChange={e => setCalcRF(p => ({ ...p, tipo: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1"><option value="pos">Pós-fixado (CDI)</option><option value="pre">Prefixado</option><option value="ipca">IPCA+</option></select></div>
              </div>
            </Card>
            <Card>
              <h3 className="text-lg font-semibold mb-4">Resultado</h3>
              <div className="space-y-3">
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">Montante Final</span><span className="font-bold text-emerald-400">{fmt(resultadoRF.montante)}</span></div>
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">Rendimento Bruto</span><span className="font-bold">{fmt(resultadoRF.rendimento)}</span></div>
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">IR Estimado</span><span className="font-bold text-red-400">-{fmt(resultadoRF.ir)}</span></div>
                <div className="flex justify-between p-3 bg-emerald-900/40 rounded-lg"><span className="text-emerald-400">Líquido Final</span><span className="font-bold text-emerald-400">{fmt(resultadoRF.liquido)}</span></div>
              </div>
              <div className="mt-4">
                <ResponsiveContainer width="100%" height={150}>
                  <LineChart data={resultadoRF.evolucao}><XAxis dataKey="mes" tick={{ fill: '#71717a', fontSize: 8 }} /><YAxis hide /><Tooltip contentStyle={{ background: '#27272a', border: 'none' }} formatter={v => fmt(v)} /><Line type="monotone" dataKey="valor" stroke="#22c55e" strokeWidth={2} dot={false} /></LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}

        {/* Mapa de Ações */}
        {view === 'mapaAcoes' && (
          <Card>
            <h2 className="text-lg font-semibold mb-4">🗺️ Mapa de Ações por Setor</h2>
            <div className="grid grid-cols-4 gap-3">
              {Object.entries(ACOES).map(([ticker, data]) => (
                <div key={ticker} className="p-3 rounded-lg text-center transition hover:scale-105 cursor-pointer" style={{ background: data.var >= 0 ? `rgba(34, 197, 94, ${0.2 + Math.abs(data.var) * 0.1})` : `rgba(239, 68, 68, ${0.2 + Math.abs(data.var) * 0.1})` }}>
                  <p className="font-bold text-sm">{ticker}</p>
                  <p className="text-xs text-zinc-400">{data.setor}</p>
                  <p className={`text-sm font-bold ${data.var >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(data.var)}</p>
                  <p className="text-xs text-zinc-500">{fmt(data.preco)}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Orçamento */}
        {view === 'orcamento' && (
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <h2 className="text-lg font-semibold mb-4">💰 Orçamento Mensal</h2>
              <div className="space-y-4">
                <div><label className="text-zinc-500 text-xs">Receita Mensal</label><input type="text" value={orcamento.receita} onChange={e => setOrcamento(p => ({ ...p, receita: e.target.value }))} placeholder="15.000" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
                <div><label className="text-zinc-500 text-xs">Meta de Investimento</label><input type="text" value={orcamento.meta} onChange={e => setOrcamento(p => ({ ...p, meta: e.target.value }))} placeholder="3.000" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
                <div>
                  <div className="flex justify-between items-center mb-2"><label className="text-zinc-500 text-xs">Despesas</label><button onClick={() => setOrcamento(p => ({ ...p, despesas: [...p.despesas, { id: Date.now(), nome: '', valor: '' }] }))} className="text-xs text-amber-400">+ Adicionar</button></div>
                  <div className="space-y-2">
                    {orcamento.despesas.map(d => (
                      <div key={d.id} className="flex gap-2">
                        <input type="text" value={d.nome} onChange={e => setOrcamento(p => ({ ...p, despesas: p.despesas.map(x => x.id === d.id ? { ...x, nome: e.target.value } : x) }))} placeholder="Despesa" className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm" />
                        <input type="text" value={d.valor} onChange={e => setOrcamento(p => ({ ...p, despesas: p.despesas.map(x => x.id === d.id ? { ...x, valor: e.target.value } : x) }))} placeholder="Valor" className="w-28 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-right" />
                        <button onClick={() => setOrcamento(p => ({ ...p, despesas: p.despesas.filter(x => x.id !== d.id) }))} className="text-zinc-500 hover:text-red-400">✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <h3 className="text-lg font-semibold mb-4">Resumo</h3>
              <div className="space-y-3">
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">Receita</span><span className="font-bold text-emerald-400">{fmt(parseNum(orcamento.receita))}</span></div>
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">Despesas</span><span className="font-bold text-red-400">-{fmt(totalDespesas)}</span></div>
                <div className="flex justify-between p-3 bg-zinc-800 rounded-lg"><span className="text-zinc-400">Saldo</span><span className={`font-bold ${saldo >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(saldo)}</span></div>
                <div className="flex justify-between p-3 bg-amber-900/40 rounded-lg"><span className="text-amber-400">Meta de Investimento</span><span className="font-bold text-amber-400">{fmt(parseNum(orcamento.meta))}</span></div>
                {saldo >= parseNum(orcamento.meta) && parseNum(orcamento.meta) > 0 && <div className="p-3 bg-emerald-900/40 rounded-lg text-center text-emerald-400 text-sm">✓ Meta atingível! Sobra {fmt(saldo - parseNum(orcamento.meta))}</div>}
              </div>
            </Card>
          </div>
        )}

        {/* Configurações */}
        {view === 'config' && (
          <Card className="max-w-xl">
            <h2 className="text-lg font-semibold mb-4">⚙️ Configurações</h2>
            <div className="space-y-4">
              <div><label className="text-zinc-500 text-xs">Nome do Cliente</label><input type="text" value={client.nome} onChange={e => setClient(p => ({ ...p, nome: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1" /></div>
              <div><label className="text-zinc-500 text-xs">Perfil</label><select value={client.perfilRisco} onChange={e => setClient(p => ({ ...p, perfilRisco: e.target.value }))} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm mt-1">{['Conservador', 'Moderado', 'Arrojado', 'Agressivo'].map(o => <option key={o}>{o}</option>)}</select></div>
              <div><label className="text-zinc-500 text-xs">Logo</label><button onClick={() => logoRef.current?.click()} className="mt-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm">{logoPreview ? '✓ Logo carregado' : '📷 Carregar Logo'}</button><input ref={logoRef} type="file" accept="image/*" onChange={e => { const f = e.target.files[0]; if (f) { const r = new FileReader(); r.onloadend = () => setLogoPreview(r.result); r.readAsDataURL(f); } }} className="hidden" /></div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
