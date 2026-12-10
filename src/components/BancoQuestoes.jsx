import { useState, useEffect } from 'react';
import { Target, CheckCircle2, XCircle, Plus, Trash2, Brain, TrendingUp } from 'lucide-react';
import { gravarJSONSeguro, lerJSONSeguro, validarQuestoes } from '../utils/armazenamento';
import { MATERIAS_ESTUDO } from '../data/materias';
import { calcularResumoQuestoes } from '../utils/questoes';

export default function BancoQuestoes() {
  const [registros, setRegistros] = useState(() => {
    return lerJSONSeguro('apexstudy_questoes', [], validarQuestoes);
  });

  const [materia, setMateria] = useState('Matemática');
  const [topico, setTopico] = useState('');
  const [totalQuestoes, setTotalQuestoes] = useState('');
  const [acertos, setAcertos] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [visaoGeral, setVisaoGeral] = useState('desempenho'); // 'desempenho' ou 'historico'

  useEffect(() => {
    gravarJSONSeguro('apexstudy_questoes', registros);
  }, [registros]);

  const salvarTreino = (e) => {
    e.preventDefault();
    const qTotal = Number(totalQuestoes);
    const qAcertos = Number(acertos);

    // 1. Validação de números negativos
    if (qTotal < 0 || qAcertos < 0) {
      alert('Não é possível inserir números negativos!');
      return;
    }

    // 2. Validação do total maior que zero
    if (!qTotal || qTotal <= 0) {
      alert('Informe um número válido e maior que zero para o total de questões.');
      return;
    }

    // 3. Validação de acertos coerentes
    if (qAcertos > qTotal) {
      alert('O número de acertos não pode ser maior que o total de questões!');
      return;
    }

    const porcentagem = Math.round((qAcertos / qTotal) * 100);

    const novoRegistro = {
      id: Date.now(),
      data: new Date().toLocaleDateString('pt-BR'),
      materia,
      topico: topico.trim() || 'Geral',
      total: qTotal,
      acertos: qAcertos,
      erros: qTotal - qAcertos,
      porcentagem
    };

    setRegistros([novoRegistro, ...registros]);
    setTopico('');
    setTotalQuestoes('');
    setAcertos('');
    setMostrarForm(false);
  };

  const deletarRegistro = (id) => {
    if (window.confirm('Excluir este registro de questões?')) {
      setRegistros(registros.filter((item) => item.id !== id));
    }
  };

  // Cálculo por Matéria
  const diagnosticoPorMateria = MATERIAS_ESTUDO.map((mat) => {
    const treinosDaMateria = registros.filter((r) => r.materia === mat);
    const totalFeito = treinosDaMateria.reduce((acc, curr) => acc + curr.total, 0);
    const totalAcertos = treinosDaMateria.reduce((acc, curr) => acc + curr.acertos, 0);
    const aproveitamento = totalFeito > 0 ? Math.round((totalAcertos / totalFeito) * 100) : null;

    let nivel = 'Sem dados';
    let cor = 'var(--text-secondary, #64748b)';

    if (aproveitamento !== null) {
      if (aproveitamento >= 75) {
        nivel = 'Facilidade (Dominado)';
        cor = 'var(--color-success)';
      } else if (aproveitamento >= 55) {
        nivel = 'Mediano (Atenção)';
        cor = 'var(--color-caution)';
      } else {
        nivel = 'Dificuldade (Focar!)';
        cor = 'var(--color-danger)';
      }
    }

    return {
      materia: mat,
      totalFeito,
      totalAcertos,
      aproveitamento,
      nivel,
      cor
    };
  }).filter((item) => item.totalFeito > 0);

  // Métricas Totais
  const resumoQuestoes = calcularResumoQuestoes(registros);
  const totalQuestoesFeitas = resumoQuestoes.totalQuestoes;
  const totalAcertosGerais = resumoQuestoes.totalAcertos;
  const taxaAproveitamentoGeral = totalQuestoesFeitas > 0 
    ? Math.round((totalAcertosGerais / totalQuestoesFeitas) * 100) 
    : 0;

  return (
    <div className="app-stack">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', color: 'var(--accent-text, #60a5fa)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Target size={22} /> Banco de Questões
          </h2>
          <p style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.8rem', margin: '2px 0 0 0' }}>
            Acompanhe seu desempenho por matéria.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMostrarForm(!mostrarForm)}
          className="app-button app-button--primary app-button--small"
        >
          <Plus size={16} /> Registrar
        </button>
      </div>

      {/* Cards de Métricas Gerais */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
        <div className="app-panel app-panel--metric">
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Resolvidas</span>
          <h3 style={{ margin: '4px 0 0 0', fontSize: '1.1rem', color: 'var(--text-primary, #f8fafc)' }}>{totalQuestoesFeitas}</h3>
        </div>
        <div className="app-panel app-panel--metric">
          <span style={{ fontSize: '0.7rem', color: 'var(--color-success)' }}>Acertos</span>
          <h3 style={{ margin: '4px 0 0 0', fontSize: '1.1rem', color: 'var(--color-success)' }}>{totalAcertosGerais}</h3>
        </div>
        <div className="app-panel app-panel--metric">
          <span style={{ fontSize: '0.7rem', color: 'var(--color-caution)' }}>Geral</span>
          <h3 style={{ margin: '4px 0 0 0', fontSize: '1.1rem', color: taxaAproveitamentoGeral >= 70 ? 'var(--color-success)' : 'var(--color-caution)' }}>
            {taxaAproveitamentoGeral}%
          </h3>
        </div>
      </div>

      {/* Formulário de Novo Registro */}
      {mostrarForm && (
        <form onSubmit={salvarTreino} className="app-panel app-panel--form app-stack" style={{ borderRadius: '10px', gap: '12px' }}>
          <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--accent-text, #93c5fd)' }}>Registrar Bloco de Questões</h4>
          
          <select
            value={materia}
            onChange={(e) => setMateria(e.target.value)}
            className="app-input app-input--medium"
          >
            {MATERIAS_ESTUDO.map((mat) => (
              <option key={mat} value={mat}>{mat}</option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Tópico (ex: Porcentagem, Leis de Newton)"
            value={topico}
            onChange={(e) => setTopico(e.target.value)}
            className="app-input app-input--medium"
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)', display: 'block', marginBottom: '4px' }}>Total de Questões</label>
              <input
                type="number"
                min="1"
                placeholder="Ex: 20"
                value={totalQuestoes}
                onChange={(e) => setTotalQuestoes(e.target.value)}
                className="app-input app-input--medium"
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)', display: 'block', marginBottom: '4px' }}>Acertos</label>
              <input
                type="number"
                min="0"
                placeholder="Ex: 16"
                value={acertos}
                onChange={(e) => setAcertos(e.target.value)}
                className="app-input app-input--medium"
              />
            </div>
          </div>

          <button type="submit" className="app-button app-button--success app-button--large" style={{ marginTop: '4px' }}>
            Salvar Resultado
          </button>
        </form>
      )}

      {/* Menu de Troca entre Diagnóstico de Matérias e Histórico */}
      <div style={{ display: 'flex', gap: '8px', backgroundColor: 'var(--bg-card, #1e293b)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color, #334155)' }}>
        <button
          onClick={() => setVisaoGeral('desempenho')}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '6px',
            border: '1px solid ' + (visaoGeral === 'desempenho' ? 'var(--accent-color, #2563eb)' : 'transparent'),
            backgroundColor: visaoGeral === 'desempenho' ? 'var(--accent-color, #2563eb)' : 'transparent',
            color: visaoGeral === 'desempenho' ? 'var(--text-on-accent, #fff)' : 'var(--text-secondary, #94a3b8)',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <Brain size={16} /> Diagnóstico
        </button>
        <button
          onClick={() => setVisaoGeral('historico')}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '6px',
            border: '1px solid ' + (visaoGeral === 'historico' ? 'var(--accent-color, #2563eb)' : 'transparent'),
            backgroundColor: visaoGeral === 'historico' ? 'var(--accent-color, #2563eb)' : 'transparent',
            color: visaoGeral === 'historico' ? 'var(--text-on-accent, #fff)' : 'var(--text-secondary, #94a3b8)',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <TrendingUp size={16} /> Histórico de Treinos
        </button>
      </div>

      {/* ABA 1: DIAGNÓSTICO POR MATÉRIA */}
      {visaoGeral === 'desempenho' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #94a3b8)', margin: '4px 0 0 0' }}>Análise de Rendimento em Estudo</h3>
          
          {diagnosticoPorMateria.length === 0 ? (
            <p style={{ color: 'var(--text-secondary, #64748b)', textAlign: 'center', padding: '20px', fontSize: '0.85rem' }}>
              Cadastre questões para ver onde você tem mais facilidade ou dificuldade!
            </p>
          ) : (
            diagnosticoPorMateria.map((item) => (
              <div
                key={item.materia}
                style={{
                  backgroundColor: 'var(--bg-card, #1e293b)',
                  padding: '14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color, #334155)',
                  borderLeft: `4px solid ${item.cor}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary, #f8fafc)' }}>{item.materia}</span>
                  <span style={{ fontSize: '0.7rem', color: item.cor, fontWeight: 'bold', backgroundColor: `${item.cor}22`, padding: '2px 8px', borderRadius: '4px', border: `1px solid ${item.cor}55` }}>
                    {item.nivel}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)', marginBottom: '8px' }}>
                  <span>{item.totalAcertos} de {item.totalFeito} questões corretas</span>
                  <span style={{ fontWeight: 'bold', color: item.cor }}>{item.aproveitamento}%</span>
                </div>

                <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-primary, #0f172a)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${item.aproveitamento}%`, height: '100%', backgroundColor: item.cor, transition: 'width 0.3s' }} />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ABA 2: HISTÓRICO DE REGISTROS (COM ESPAÇAMENTO E BORDAS CORRIGIDOS) */}
      {visaoGeral === 'historico' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #94a3b8)', margin: '4px 0 0 0' }}>Últimos Registros</h3>

          {registros.length === 0 ? (
            <p style={{ color: 'var(--text-secondary, #64748b)', textAlign: 'center', padding: '20px', fontSize: '0.85rem' }}>
              Nenhum treino de questões registrado ainda.
            </p>
          ) : (
            registros.map((item) => (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--bg-card, #1e293b)',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color, #334155)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}
              >
                {/* Linha Superior: Matéria, Data, Porcentagem e Excluir */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary, #f8fafc)' }}>{item.materia}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)', marginLeft: '10px' }}>{item.data}</span>
                    {item.topico && (
                      <p style={{ margin: '2px 0 0 0', color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem' }}>
                        Tópico: <strong>{item.topico}</strong>
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      fontSize: '1rem',
                      fontWeight: 'bold',
                      color: item.porcentagem >= 75 ? 'var(--color-success)' : item.porcentagem >= 55 ? 'var(--color-caution)' : 'var(--color-danger)'
                    }}>
                      {item.porcentagem}%
                    </span>
                    <button
                      type="button"
                      onClick={() => deletarRegistro(item.id)}
                      aria-label={`Excluir registro de ${item.materia}${item.topico ? `: ${item.topico}` : ''}`}
                      className="app-icon-button app-icon-button--plain-danger app-icon-button--compact"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                    </button>
                  </div>
                </div>

                {/* Caixa de Acertos/Erros Interna bem Espaçada */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  backgroundColor: 'var(--bg-primary, #0f172a)',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #334155)',
                  fontSize: '0.8rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-success)', fontWeight: '600' }}>
                    <CheckCircle2 size={15} />
                    <span>{item.acertos} acertos</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ef4444', fontWeight: '600' }}>
                    <XCircle size={15} />
                    <span>{item.erros} erros</span>
                  </div>

                  <div style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem' }}>
                    Total: <strong style={{ color: 'var(--text-primary)' }}>{item.total}</strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
