import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { formatarDataLocal } from '../utils/datas';
import {
  gravarJSONSeguro,
  lerJSONSeguro,
  validarHistoricoSimulados,
  validarModelosSimulados
} from '../utils/armazenamento';
import {
  BANCAS_SUGERIDAS,
  IDS_LEGADOS_PROVAS_OFICIAIS,
  MODELOS_PROVAS_OFICIAIS
} from '../data/provasAcervo';
import {
  calcularResultadoSimulado,
  dataDeProvaValida,
  normalizarTempoSimulado,
  validarModeloSimulado
} from '../utils/simulados';
import { MATERIAS_SUGERIDAS_SIMULADOS } from '../data/materias';

// --- CONSTANTES E DADOS INICIAIS ---
const PROVAS_OFICIAIS = MODELOS_PROVAS_OFICIAIS;
const IDS_PROVAS_PADRAO = PROVAS_OFICIAIS.map((prova) => prova.id);

function migrarModelosSalvos(modelosSalvos) {
  const idsOficiais = new Set(PROVAS_OFICIAIS.map((prova) => prova.id));
  const modelosPersonalizados = [];

  modelosSalvos.forEach((modelo) => {
    const idAtual = Object.prototype.hasOwnProperty.call(IDS_LEGADOS_PROVAS_OFICIAIS, modelo.id)
      ? IDS_LEGADOS_PROVAS_OFICIAIS[modelo.id]
      : modelo.id;
    if (!idsOficiais.has(idAtual)) modelosPersonalizados.push(modelo);
  });

  // Os oficiais vêm sempre do acervo atual; modelos personalizados mantêm seus dados e IDs.
  return [...PROVAS_OFICIAIS, ...modelosPersonalizados];
}

export default function RegistroSimulados() {
  // 1. ESTADOS DE DADOS
  const [modelos, setModelos] = useState(() => {
    const salvos = lerJSONSeguro('apexstudy_modelos_simulados', null, validarModelosSimulados);
    return salvos ? migrarModelosSalvos(salvos) : PROVAS_OFICIAIS;
  });

  const [historico, setHistorico] = useState(() => {
    return lerJSONSeguro('apexstudy_historico_simulados', [], validarHistoricoSimulados);
  });

  // 2. ESTADOS DE NAVEGAÇÃO E EDIÇÃO DE MODELO
  const [aba, setAba] = useState('registrar'); // 'registrar' | 'modelos' | 'historico'
  const [modeloSelecionado, setModeloSelecionado] = useState(null);
  const [modeloEmEdicaoId, setModeloEmEdicaoId] = useState(null); // Guarda o ID se estiver editando

  // 3. ESTADOS DE FORMULÁRIO
  const [formRegistro, setFormRegistro] = useState({
    data: formatarDataLocal(),
    tempo: '',
    respostas: {},
    notaRedacao: ''
  });

  const [formModelo, setFormModelo] = useState({
    nome: '',
    banca: '',
    temRedacao: true,
    materias: [{ nome: 'Matemática', questoes: 15 }]
  });

  // 4. EFEITOS DE PERSISTÊNCIA
  useEffect(() => {
    gravarJSONSeguro('apexstudy_modelos_simulados', modelos);
  }, [modelos]);

  useEffect(() => {
    gravarJSONSeguro('apexstudy_historico_simulados', historico);
  }, [historico]);

  // --- MÁSCARAS E VALIDAÇÕES DO REGISTRO ---
  const handleTempoChange = (e) => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = `${v.slice(0, -2)}:${v.slice(-2)}`;
    setFormRegistro(prev => ({ ...prev, tempo: v }));
  };

  const handleAcertosChange = (materiaNome, valor, max) => {
    let num = Math.min(Math.max(parseInt(valor, 10) || 0, 0), max);
    setFormRegistro(prev => ({
      ...prev,
      respostas: { ...prev.respostas, [materiaNome]: num }
    }));
  };

  const handleRedacaoChange = (v) => {
    if (v === '') return setFormRegistro(p => ({ ...p, notaRedacao: '' }));
    let num = Math.min(Math.max(parseInt(v, 10) || 0, 0), 1000);
    setFormRegistro(p => ({ ...p, notaRedacao: num.toString() }));
  };

  // --- GERENCIAMENTO DE MODELOS (CRIAR / EDITAR / EXCLUIR) ---

  // Inicia a edição do modelo customizado
  const iniciarEdicaoModelo = (e, modelo) => {
    e.stopPropagation(); // Evita abrir o formulário de registrar ao clicar no botão de editar
    setModeloEmEdicaoId(modelo.id);
    setFormModelo({
      nome: modelo.nome,
      banca: modelo.banca,
      temRedacao: modelo.temRedacao,
      materias: modelo.materias.map((materia) => ({ ...materia }))
    });
    setAba('modelos');
  };

  // Exclui o modelo customizado
  const excluirModelo = (e, id, nome) => {
    e.stopPropagation(); // Evita acionar o clique do card
    if (window.confirm(`Tem certeza que deseja apagar o modelo "${nome}"?`)) {
      setModelos(p => p.filter(m => m.id !== id));
      if (modeloSelecionado?.id === id) setModeloSelecionado(null);
    }
  };

  const adicionarMateria = () => {
    setFormModelo(p => ({
      ...p,
      materias: [...p.materias, { nome: 'Português', questoes: 10 }]
    }));
  };

  const removerMateria = (index) => {
    if (formModelo.materias.length <= 1) return alert('O modelo precisa ter pelo menos 1 matéria.');
    const nome = formModelo.materias[index].nome || 'esta matéria';
    if (window.confirm(`Deseja remover "${nome}" deste modelo?`)) {
      setFormModelo(p => ({
        ...p,
        materias: p.materias.filter((_, i) => i !== index)
      }));
    }
  };

  const salvarModelo = (e) => {
    e.preventDefault();
    const erroModelo = validarModeloSimulado(formModelo);
    if (erroModelo) return alert(erroModelo);

    const modeloNormalizado = {
      ...formModelo,
      nome: formModelo.nome.trim(),
      banca: typeof formModelo.banca === 'string' ? formModelo.banca.trim() || 'Customizado' : 'Customizado',
      materias: formModelo.materias.map((materia) => ({
        ...materia,
        nome: materia.nome.trim(),
        questoes: Number(materia.questoes)
      }))
    };

    if (modeloEmEdicaoId) {
      // Atualiza modelo existente
      if (!modelos.some((modelo) => modelo.id === modeloEmEdicaoId)) {
        return alert('O modelo que você estava editando não existe mais.');
      }
      setModelos(p => p.map(m => m.id === modeloEmEdicaoId ? { ...m, ...modeloNormalizado } : m));
      setModeloEmEdicaoId(null);
    } else {
      // Cria um novo modelo
      const novo = {
        id: `custom_${Date.now()}`,
        ...modeloNormalizado
      };
      setModelos(p => [...p, novo]);
    }

    setFormModelo({ nome: '', banca: '', temRedacao: true, materias: [{ nome: 'Matemática', questoes: 15 }] });
    setAba('registrar');
  };

  const cancelarEdicao = () => {
    setModeloEmEdicaoId(null);
    setFormModelo({ nome: '', banca: '', temRedacao: true, materias: [{ nome: 'Matemática', questoes: 15 }] });
    setAba('registrar');
  };

  // --- REGISTRAR DESEMPENHO DO SIMULADO ---
  const salvarResultado = (e) => {
    e.preventDefault();
    const modeloAtual = modelos.find((modelo) => modelo.id === modeloSelecionado?.id);
    if (!modeloAtual) return alert('Selecione um modelo de simulado válido.');
    if (modelos.filter((modelo) => modelo.id === modeloAtual.id).length !== 1) {
      return alert('Há mais de um modelo com o mesmo identificador. Revise os modelos antes de registrar.');
    }

    const erroModelo = validarModeloSimulado(modeloAtual);
    if (erroModelo) return alert(`Não é possível registrar este simulado: ${erroModelo}`);
    if (!dataDeProvaValida(formRegistro.data)) {
      return alert('Informe uma data válida, entre 01/01/2000 e hoje.');
    }
    const tempoNormalizado = normalizarTempoSimulado(formRegistro.tempo);
    if (tempoNormalizado.erro) return alert(tempoNormalizado.erro);

    const calculo = calcularResultadoSimulado(modeloAtual, formRegistro.respostas, formRegistro.notaRedacao);
    if (calculo.erro) return alert(calculo.erro);
    const { totalQuestoes, totalAcertos, aproveitamento, notaRedacao, detalhesMaterias } = calculo.resultado;

    const novoRegistro = {
      id: Date.now(),
      modeloId: modeloAtual.id,
      nomeSimulado: modeloAtual.nome.trim(),
      banca: typeof modeloAtual.banca === 'string' && modeloAtual.banca.trim()
        ? modeloAtual.banca.trim()
        : 'Customizado',
      data: formRegistro.data,
      tempo: tempoNormalizado.valor,
      totalQuestoes,
      totalAcertos,
      aproveitamento,
      notaRedacao,
      detalhesMaterias
    };

    setHistorico(p => [novoRegistro, ...p]);
    setModeloSelecionado(null);
    setFormRegistro({ data: formatarDataLocal(), tempo: '', respostas: {}, notaRedacao: '' });
    setAba('historico');
  };

  const deletarHistorico = (id) => {
    if (window.confirm('Excluir este registro do histórico?')) {
      setHistorico(p => p.filter(item => item.id !== id));
    }
  };

  return (
    <div className="app-stack">

      {/* Datalists Globais */}
      <datalist id="bancas-sugeridas">{BANCAS_SUGERIDAS.map(b => <option key={b} value={b} />)}</datalist>
      <datalist id="materias-sugeridas">{MATERIAS_SUGERIDAS_SIMULADOS.map(m => <option key={m} value={m} />)}</datalist>

      {/* NAVEGAÇÃO DE SUB-ABAS */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color, #334155)', paddingBottom: '10px' }}>
        <TabButton label="Registrar Simulado" active={aba === 'registrar'} onClick={() => setAba('registrar')} />
        <TabButton 
          label={modeloEmEdicaoId ? "✏️ Editando Modelo" : "+ Criar Modelo"} 
          active={aba === 'modelos'} 
          onClick={() => {
            if (aba !== 'modelos' && modeloEmEdicaoId) cancelarEdicao();
            setAba('modelos');
          }} 
        />
        <TabButton label={`Histórico (${historico.length})`} active={aba === 'historico'} onClick={() => setAba('historico')} />
      </div>

      {/* ---------------- ABA 1: REGISTRAR RESULTADO ---------------- */}
      {aba === 'registrar' && (
        !modeloSelecionado ? (
          <div>
            <h3 style={{ fontSize: '1rem', color: '#f8fafc', marginBottom: '12px' }}>Escolha o Simulado Realizado:</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
              {modelos.map((m) => {
                const ehPadrao = IDS_PROVAS_PADRAO.includes(m.id);

                return (
                  <div
                    key={m.id}
                    onClick={() => setModeloSelecionado(m)}
                    className="app-panel app-card app-card--interactive"
                    style={{ position: 'relative' }}
                  >
                    {/* Botões de Ação para Modelos Customizados */}
                    {!ehPadrao && (
                      <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={(e) => iniciarEdicaoModelo(e, m)}
                          title="Editar Modelo"
                          aria-label={`Editar modelo ${m.nome}`}
                          className="app-icon-button app-icon-button--compact"
                        >
                          <Edit2 aria-hidden="true" size={14} color="var(--color-info)" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => excluirModelo(e, m.id, m.nome)}
                          title="Excluir Modelo"
                          aria-label={`Excluir modelo ${m.nome}`}
                          className="app-icon-button app-icon-button--compact"
                        >
                          <Trash2 aria-hidden="true" size={14} color="var(--color-danger)" />
                        </button>
                      </div>
                    )}

                    <span className="app-badge">{m.banca}</span>
                    <h4 style={{ margin: '8px 0 4px 0', fontSize: '0.95rem', paddingRight: !ehPadrao ? '50px' : '0' }}>{m.nome}</h4>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>
                      {m.materias.reduce((a, b) => a + b.questoes, 0)} Questões • {m.temRedacao ? 'Com Redação' : 'Sem Redação'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={salvarResultado} className="app-panel app-panel--form">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, color: '#60a5fa', fontSize: '1.1rem' }}>{modeloSelecionado.nome}</h3>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Banca: {modeloSelecionado.banca}</span>
              </div>
              <button type="button" onClick={() => setModeloSelecionado(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.8rem' }}>
                Trocar Simulado
              </button>
            </div>

            {/* Data e Tempo */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label className="app-label">Data da Prova</label>
                <input
                  type="date"
                  min="2000-01-01"
                  max={formatarDataLocal()}
                  value={formRegistro.data}
                  onChange={e => setFormRegistro(p => ({ ...p, data: e.target.value }))}
                  className="app-input"
                />
              </div>
              <div>
                <label className="app-label">Tempo Gasto (HH:MM ou minutos)</label>
                <input
                  type="text"
                  placeholder="04:30 ou 90"
                  value={formRegistro.tempo}
                  onChange={handleTempoChange}
                  className="app-input"
                />
              </div>
            </div>

            {/* Acertos por Matéria */}
            <h4 style={{ fontSize: '0.85rem', marginBottom: '8px' }}>Acertos por Matéria:</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {modeloSelecionado.materias.map((mat) => (
                <div key={mat.nome} className="app-row">
                  <span style={{ fontSize: '0.85rem' }}>
                    {mat.nome} <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({mat.questoes} q)</span>
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="number"
                      min="0"
                      max={mat.questoes}
                      value={formRegistro.respostas[mat.nome] ?? ''}
                      onChange={e => handleAcertosChange(mat.nome, e.target.value, mat.questoes)}
                      placeholder="0"
                      className="app-input"
                      style={{ width: '60px', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>/ {mat.questoes}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Redação */}
            {modeloSelecionado.temRedacao && (
              <div className="app-row" style={{ flexDirection: 'column', alignItems: 'flex-start', marginBottom: '16px' }}>
                <label className="app-label">Nota da Redação (0 a 1000 pts):</label>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  placeholder="Ex: 880"
                  value={formRegistro.notaRedacao}
                  onChange={e => handleRedacaoChange(e.target.value)}
                  className="app-input"
                />
              </div>
            )}

            <button type="submit" className="app-button app-button--success app-button--large app-button--full">Salvar Resultado</button>
          </form>
        )
      )}

      {/* ---------------- ABA 2: CRIAR / EDITAR MODELO ---------------- */}
      {aba === 'modelos' && (
        <form onSubmit={salvarModelo} className="app-panel app-panel--form">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '1rem', color: '#60a5fa', margin: 0 }}>
              {modeloEmEdicaoId ? 'Editar Modelo de Prova' : 'Criar Novo Modelo de Prova'}
            </h3>
            {modeloEmEdicaoId && (
              <button type="button" onClick={cancelarEdicao} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.8rem' }}>
                Cancelar Edição
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div>
              <label className="app-label">Nome da Prova / Simulado</label>
              <input
                type="text"
                placeholder="Ex: Simulado Bernoulli #1"
                value={formModelo.nome}
                onChange={e => setFormModelo(p => ({ ...p, nome: e.target.value }))}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Banca / Instituição</label>
              <input
                type="text"
                list="bancas-sugeridas"
                placeholder="Ex: Vunesp ou Cursinho X"
                value={formModelo.banca}
                onChange={e => setFormModelo(p => ({ ...p, banca: e.target.value }))}
                className="app-input"
              />
            </div>
          </div>

          {/* Opção de Redação */}
          <div className="app-row" style={{ marginBottom: '16px', gap: '10px' }}>
            <input
              type="checkbox"
              id="checkRedacao"
              checked={formModelo.temRedacao}
              onChange={e => setFormModelo(p => ({ ...p, temRedacao: e.target.checked }))}
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <div>
              <label htmlFor="checkRedacao" style={{ fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer', display: 'block' }}>
                Incluir Prova de Redação (0 a 1000 pts)
              </label>
              <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                A nota de redação será registrada individualmente e não afetará o total de questões objetivas.
              </span>
            </div>
          </div>

          <h4 style={{ fontSize: '0.85rem', marginBottom: '8px' }}>Matérias Objetivas (Questões):</h4>

          {/* Lista de Matérias */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
            {formModelo.materias.map((m, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  list="materias-sugeridas"
                  placeholder="Nome da Matéria"
                  value={m.nome}
                  onChange={e => {
                    const nome = e.target.value;
                    setFormModelo(p => ({
                      ...p,
                      materias: p.materias.map((materia, i) => i === idx ? { ...materia, nome } : materia)
                    }));
                  }}
                  className="app-input"
                  style={{ flex: 1 }}
                />

                <input
                  type="number"
                  min="1"
                  max="200"
                  placeholder="Qtd Qs"
                  value={m.questoes}
                  onChange={e => {
                    const questoes = parseInt(e.target.value, 10) || 1;
                    setFormModelo(p => ({
                      ...p,
                      materias: p.materias.map((materia, i) => i === idx ? { ...materia, questoes } : materia)
                    }));
                  }}
                  className="app-input"
                  style={{ width: '80px', textAlign: 'center' }}
                />

                <button
                  type="button"
                  onClick={() => removerMateria(idx)}
                  title="Remover Matéria"
                  aria-label={`Remover matéria ${m.nome || `número ${idx + 1}`}`}
                  className="app-icon-button app-icon-button--danger"
                >
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              </div>
            ))}
          </div>

          <button type="button" onClick={adicionarMateria} className="app-button app-button--outline app-button--small" style={{ marginBottom: '16px' }}>
            <Plus size={14} /> Adicionar outra matéria
          </button>

          <button type="submit" className="app-button app-button--primary app-button--large app-button--full">
            {modeloEmEdicaoId ? 'Atualizar Modelo' : 'Salvar Modelo'}
          </button>
        </form>
      )}

      {/* ---------------- ABA 3: HISTÓRICO DE SIMULADOS ---------------- */}
      {aba === 'historico' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {historico.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>Nenhum simulado registrado ainda.</p>
          ) : (
            historico.map((reg) => (
              <div key={reg.id} className="app-panel app-card app-card--interactive">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#fff' }}>{reg.nomeSimulado}</h4>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{reg.data} • Tempo: {reg.tempo}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: reg.aproveitamento >= 70 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                      {reg.aproveitamento}% acertos
                    </span>
                    <button type="button" onClick={() => deletarHistorico(reg.id)} aria-label={`Excluir simulado ${reg.nomeSimulado} de ${reg.data}`} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}>
                      <Trash2 aria-hidden="true" size={16} />
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '8px' }}>
                  <b>{reg.totalAcertos}</b> de <b>{reg.totalQuestoes}</b> questões acertadas.
                  {reg.notaRedacao !== null && <span> | Redação: <b style={{ color: '#60a5fa' }}>{reg.notaRedacao} pts</b></span>}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  {reg.detalhesMaterias.map((d, i) => (
                    <span key={i} className="app-chip">
                      {d.materia}: {d.acertos}/{d.questoes}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
}

// --- SUBCOMPONENTES E ESTILOS ---

function TabButton({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`app-tab ${active ? 'app-tab--active' : 'app-tab--inactive'}`}
    >
      {label}
    </button>
  );
}
