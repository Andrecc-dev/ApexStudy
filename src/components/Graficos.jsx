import { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { BarChart2, Award, Target, TrendingUp, Clock, Flame } from 'lucide-react';
import {
  lerJSONSeguro,
  validarHistoricoSimulados,
  validarQuestoes
} from '../utils/armazenamento';
import { formatarDataLocal } from '../utils/datas';
import { agregarQuestoesPorMateria } from '../utils/questoes';

function dataComoISO(data) {
  if (typeof data !== 'string') return '';
  let dataISO = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) dataISO = data;
  const partes = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (partes) dataISO = `${partes[3]}-${partes[2]}-${partes[1]}`;
  if (!dataISO) return '';

  const [ano, mes, dia] = dataISO.split('-').map(Number);
  return formatarDataLocal(new Date(ano, mes - 1, dia)) === dataISO ? dataISO : '';
}

export default function Graficos({ registrosEstudo = [] }) {
  const [questoes, setQuestoes] = useState([]);
  const [simulados, setSimulados] = useState([]);
  const [filtroPeriodo, setFiltroPeriodo] = useState('mensal'); // 'mensal' | 'total'

  const [dadosEvolucao, setDadosEvolucao] = useState([]);
  const [dadosMaterias, setDadosMaterias] = useState([]);
  const [dadosSimulados, setDadosSimulados] = useState([]);

  useEffect(() => {
    const qSalvas = lerJSONSeguro('apexstudy_questoes', [], validarQuestoes);
    const sSalvos = lerJSONSeguro('apexstudy_historico_simulados', [], validarHistoricoSimulados);
    
    processarDados(qSalvas, sSalvos, filtroPeriodo);
  }, [filtroPeriodo]);

  const mesAtual = formatarDataLocal().slice(0, 7);
  const registrosEstudoFiltrados = registrosEstudo.filter((registro) =>
    filtroPeriodo === 'total' || registro.data.startsWith(mesAtual)
  );
  const estudoPorMateria = {};
  const estudoPorData = {};

  registrosEstudoFiltrados.forEach((registro) => {
    if (!estudoPorMateria[registro.materia]) {
      estudoPorMateria[registro.materia] = { name: registro.materia, blocos: 0, tempoMinutos: 0 };
    }
    estudoPorMateria[registro.materia].blocos += 1;
    estudoPorMateria[registro.materia].tempoMinutos += Number(registro.tempo) || 50;

    if (!estudoPorData[registro.data]) {
      estudoPorData[registro.data] = { data: registro.data, blocos: 0, tempoMinutos: 0 };
    }
    estudoPorData[registro.data].blocos += 1;
    estudoPorData[registro.data].tempoMinutos += Number(registro.tempo) || 50;
  });

  const dadosEstudo = Object.values(estudoPorMateria);
  const dadosEstudoPorData = Object.values(estudoPorData).sort((a, b) => a.data.localeCompare(b.data));

  const processarDados = (listaQuestoes, listaSimulados, periodo) => {
    const mesAtual = formatarDataLocal().slice(0, 7);
    const pertenceAoPeriodo = (registro) =>
      periodo === 'total' || dataComoISO(registro.data).slice(0, 7) === mesAtual;

    const qFiltradas = listaQuestoes.filter(pertenceAoPeriodo);
    const simuladosFiltrados = listaSimulados.filter(pertenceAoPeriodo);
    setQuestoes(qFiltradas);
    setSimulados(simuladosFiltrados);

    // 1. Evolução da Taxa de Acerto no Tempo
    const porData = new Map();
    qFiltradas.forEach((q) => {
      const chaveData = dataComoISO(q.data) || 'Sem data';
      const registroData = porData.get(chaveData) || { data: chaveData, acertos: 0, total: 0 };
      registroData.total += Number(q.total) || 0;
      registroData.acertos += Number(q.acertos) || 0;
      porData.set(chaveData, registroData);
    });

    const evolucaoArray = [...porData.values()]
      .sort((a, b) => {
        if (a.data === 'Sem data') return 1;
        if (b.data === 'Sem data') return -1;
        return a.data.localeCompare(b.data);
      })
      .map((item) => ({
        data: item.data,
        taxaAcerto: item.total > 0 ? Math.round((item.acertos / item.total) * 100) : 0,
        total: item.total
      }));

    setDadosEvolucao(evolucaoArray);

    // 2. Distribuição por Matéria
    const materiasArray = agregarQuestoesPorMateria(qFiltradas).map((item) => ({
      name: item.materia,
      value: item.total,
      taxa: item.aproveitamento
    }));

    setDadosMaterias(materiasArray);

    // 3. Desempenho em Simulados
    const simuladosFormatados = [...simuladosFiltrados]
      .sort((a, b) => dataComoISO(a.data).localeCompare(dataComoISO(b.data)))
      .slice(-6)
      .map((s) => ({
        nome: s.nomeSimulado ? s.nomeSimulado.slice(0, 12) + '...' : 'Simulado',
        aproveitamento: s.aproveitamento || 0,
        redacao: s.notaRedacao ? Math.round((s.notaRedacao / 1000) * 100) : 0
      }));

    setDadosSimulados(simuladosFormatados);
  };

  const CORES_PIZZA = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  const totalQuestoesFeitas = dadosMaterias.reduce((acc, curr) => acc + curr.value, 0);
  const totalMinutosEstudo = dadosEstudo.reduce((acc, curr) => acc + curr.tempoMinutos, 0);
  const totalBlocosEstudo = dadosEstudo.reduce((acc, curr) => acc + curr.blocos, 0);
  const periodoEstudoLabel = filtroPeriodo === 'mensal' ? 'Mês atual' : 'Histórico';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Header com Filtro de Período */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.2rem', color: 'var(--accent-text, #60a5fa)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <BarChart2 size={22} /> Desempenho & Análise
          </h2>
          <p style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem', margin: '2px 0 0 0' }}>
            Acompanhe a sua evolução nos estudos, questões e simulados.
          </p>
        </div>

        {/* Seletor Mensal / Geral */}
        <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-primary, #0f172a)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color, #334155)' }}>
          <button
            onClick={() => setFiltroPeriodo('mensal')}
            style={{
              padding: '6px 10px', borderRadius: '6px', border: 'none',
              backgroundColor: filtroPeriodo === 'mensal' ? 'var(--accent-color, #2563eb)' : 'transparent',
              color: '#fff', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer'
            }}
          >
            Mês Atual
          </button>
          <button
            onClick={() => setFiltroPeriodo('total')}
            style={{
              padding: '6px 10px', borderRadius: '6px', border: 'none',
              backgroundColor: filtroPeriodo === 'total' ? 'var(--accent-color, #2563eb)' : 'transparent',
              color: '#fff', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer'
            }}
          >
            Histórico Total
          </button>
        </div>
      </div>

      {questoes.length === 0 && simulados.length === 0 && dadosEstudo.length === 0 ? (
        <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '32px', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-color, #334155)' }}>
          <p style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.9rem', margin: 0 }}>
            Nenhum dado registrado para gerar gráficos! 📊
          </p>
          <p style={{ color: 'var(--text-secondary, #64748b)', fontSize: '0.75rem', marginTop: '6px' }}>
            Cumpra sua rotina, resolva questões ou cadastre simulados para desbloquear seu painel analítico.
          </p>
        </div>
      ) : (
        <>
          {/* Cards Resumo Rápido */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
            <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Clock color="#8b5cf6" size={24} />
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Horas de Estudo ({periodoEstudoLabel})</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{(totalMinutosEstudo / 60).toFixed(1)}h</h3>
              </div>
            </div>
            <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Flame color="#f97316" size={24} />
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Blocos ({periodoEstudoLabel})</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{totalBlocosEstudo}</h3>
              </div>
            </div>
            <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Target color="#3b82f6" size={24} />
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Questões ({filtroPeriodo === 'mensal' ? 'Mês' : 'Total'})</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{totalQuestoesFeitas}</h3>
              </div>
            </div>
            <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Award color="#10b981" size={24} />
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Simulados ({periodoEstudoLabel})</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{simulados.length}</h3>
              </div>
            </div>
          </div>

          {/* Grid de Gráficos (Organiza lado a lado em telas maiores) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            
            {/* GRÁFICO: TEMPO DE ESTUDO POR MATÉRIA */}
            {dadosEstudo.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #334155)' }}>
                <h3 style={{ fontSize: '0.85rem', color: '#a855f7', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} /> Tempo de Estudo por Matéria
                </h3>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosEstudo} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={true} vertical={false} />
                      <XAxis type="number" stroke="#94a3b8" unit=" min" style={{ fontSize: '0.7rem' }} />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" style={{ fontSize: '0.65rem' }} width={80} />
                      <Tooltip cursor={{ fill: '#334155', opacity: 0.4 }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '0.75rem' }} />
                      <Bar dataKey="tempoMinutos" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Minutos" barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {dadosEstudoPorData.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #334155)' }}>
                <h3 style={{ fontSize: '0.85rem', color: '#06b6d4', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <TrendingUp size={16} /> Estudo por Data ({periodoEstudoLabel})
                </h3>
                <div style={{ width: '100%', height: 240 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosEstudoPorData} margin={{ top: 10, right: 10, left: -20, bottom: 45 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="data" stroke="#94a3b8" interval="preserveStartEnd" angle={-35} textAnchor="end" height={55} style={{ fontSize: '0.65rem' }} />
                      <YAxis stroke="#94a3b8" style={{ fontSize: '0.7rem' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '0.75rem' }} />
                      <Legend wrapperStyle={{ fontSize: '0.7rem', color: '#94a3b8' }} />
                      <Bar dataKey="tempoMinutos" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Minutos estudados" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* GRÁFICO: EVOLUÇÃO NO TEMPO */}
            {dadosEvolucao.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #334155)' }}>
                <h3 style={{ fontSize: '0.85rem', color: '#60a5fa', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <TrendingUp size={16} /> Taxa de Acerto (%)
                </h3>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dadosEvolucao} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradienteAcertos" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="data" stroke="#94a3b8" style={{ fontSize: '0.7rem' }} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" unit="%" style={{ fontSize: '0.7rem' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '0.75rem' }} />
                      <Area type="monotone" dataKey="taxaAcerto" stroke="#3b82f6" strokeWidth={2} fill="url(#gradienteAcertos)" name="Aproveitamento (%)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Pizza Matérias */}
            {dadosMaterias.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #334155)' }}>
                <h3 style={{ fontSize: '0.85rem', color: '#10b981', marginBottom: '14px' }}>
                  🍕 Questões Feitas por Matéria
                </h3>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={dadosMaterias} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
                        {dadosMaterias.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={CORES_PIZZA[index % CORES_PIZZA.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '0.75rem' }} />
                      <Legend wrapperStyle={{ fontSize: '0.7rem', color: '#94a3b8' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Barras Simulados */}
            {dadosSimulados.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color, #334155)' }}>
                <h3 style={{ fontSize: '0.85rem', color: '#f59e0b', marginBottom: '14px' }}>
                  🏆 Aproveitamento (Simulados, {periodoEstudoLabel})
                </h3>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosSimulados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="nome" stroke="#94a3b8" style={{ fontSize: '0.65rem' }} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" unit="%" style={{ fontSize: '0.7rem' }} />
                      <Tooltip cursor={{ fill: '#334155', opacity: 0.4 }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '0.75rem' }} />
                      <Bar dataKey="aproveitamento" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Acertos (%)" barSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
