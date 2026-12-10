import { useState, useEffect, useRef } from 'react';
import { formatarDataLocal } from '../utils/datas';
import { CORES_MATERIA } from '../data/materias';
import { 
  Play, Pause, RotateCcw, CheckCircle2, Circle, BookOpen, Clock, 
  Plus, Trash2, Calendar as CalendarIcon, Award, Flame, BellRing 
} from 'lucide-react';

const DIAS = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];
const DIAS_PAINEL = ['Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado', 'Domingo'];
const TEMPO_PADRAO_SEGUNDOS = 50 * 60;
const TEMPO_MINIMO_SEGUNDOS = 5 * 60;
const TEMPO_MAXIMO_SEGUNDOS = 180 * 60;
const AJUSTE_TEMPO_SEGUNDOS = 5 * 60;
const TEMPO_MINIMO_TAREFA_MINUTOS = 1;
const TEMPO_MAXIMO_TAREFA_MINUTOS = 180;

function tocarSomAlarme() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 1.2);
  } catch (e) {}
}

export default function RotinaEstudos({ cronograma, setCronograma }) {
  const [diaAtual, setDiaAtual] = useState(DIAS[new Date().getDay()]);
  const [dataSelecionada, setDataSelecionada] = useState(() => formatarDataLocal());

  const [tempoRestante, setTempoRestante] = useState(TEMPO_PADRAO_SEGUNDOS);
  const [rodando, setRodando] = useState(false);
  const [tempoFinalizado, setTempoFinalizado] = useState(false);
  const fimCronometroRef = useRef(null);

  const [novaMateria, setNovaMateria] = useState('Matemática');
  const [novoTopico, setNovoTopico] = useState('');
  const [novoTempo, setNovoTempo] = useState(50);
  const [mostrarForm, setMostrarForm] = useState(false);

  const tarefasDaSemana = Array.isArray(cronograma.rotinaSemanal?.[diaAtual])
    ? cronograma.rotinaSemanal[diaAtual]
    : [];
  const conclusoesDoDia = Array.isArray(cronograma.conclusoesPorData?.[dataSelecionada])
    ? cronograma.conclusoesPorData[dataSelecionada]
    : [];
  const idsConcluidosHoje = new Set(conclusoesDoDia.map((tarefa) => tarefa.id));
  const tarefasDoDia = tarefasDaSemana.map((tarefa) => ({
    ...tarefa,
    concluido: idsConcluidosHoje.has(tarefa.id)
  }));

  useEffect(() => {
    if (!rodando) return undefined;

    const atualizarTempoRestante = () => {
      if (fimCronometroRef.current === null) return;

      const segundosRestantes = Math.max(
        0,
        Math.ceil((fimCronometroRef.current - Date.now()) / 1000)
      );
      setTempoRestante(segundosRestantes);

      if (segundosRestantes === 0) {
        fimCronometroRef.current = null;
        setRodando(false);
        setTempoFinalizado(true);
        tocarSomAlarme();
      }
    };

    const atualizarAoVoltarParaAba = () => {
      if (document.visibilityState === 'visible') atualizarTempoRestante();
    };

    atualizarTempoRestante();
    const intervalo = setInterval(atualizarTempoRestante, 1000);
    document.addEventListener('visibilitychange', atualizarAoVoltarParaAba);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', atualizarAoVoltarParaAba);
    };
  }, [rodando]);

  const alternarCronometro = () => {
    if (rodando) {
      if (fimCronometroRef.current === null) return;
      const segundosRestantes = Math.max(
        0,
        Math.ceil(((fimCronometroRef.current ?? Date.now()) - Date.now()) / 1000)
      );
      fimCronometroRef.current = null;
      setTempoRestante(segundosRestantes);
      setRodando(false);

      if (segundosRestantes === 0) {
        setTempoFinalizado(true);
        tocarSomAlarme();
      }
      return;
    }

    if (tempoRestante <= 0) return;
    fimCronometroRef.current = Date.now() + tempoRestante * 1000;
    setTempoFinalizado(false);
    setRodando(true);
  };

  const ajustarTempo = (ajuste) => {
    if (rodando) return;
    setTempoRestante((atual) => Math.min(
      TEMPO_MAXIMO_SEGUNDOS,
      Math.max(TEMPO_MINIMO_SEGUNDOS, atual + ajuste)
    ));
    setTempoFinalizado(false);
  };

  const resetarCronometro = () => {
    fimCronometroRef.current = null;
    setRodando(false);
    setTempoFinalizado(false);
    setTempoRestante(TEMPO_PADRAO_SEGUNDOS);
  };

  const alternarConclusao = (id) => {
    setCronograma((cronogramaAtual) => {
      const tarefa = cronogramaAtual.rotinaSemanal?.[diaAtual]?.find((item) => item.id === id);
      if (!tarefa) return cronogramaAtual;

      const conclusoesPorData = cronogramaAtual.conclusoesPorData || {};
      const conclusoesDoDiaAtual = conclusoesPorData[dataSelecionada] || [];
      const jaConcluida = conclusoesDoDiaAtual.some((item) => item.id === id);
      const novasConclusoes = jaConcluida
        ? conclusoesDoDiaAtual.filter((item) => item.id !== id)
        : [...conclusoesDoDiaAtual, {
            id: tarefa.id,
            materia: tarefa.materia,
            bloco: tarefa.bloco || 'Estudo Geral',
            tempo: Number(tarefa.tempo) || 50
          }];

      return {
        ...cronogramaAtual,
        conclusoesPorData: {
          ...conclusoesPorData,
          [dataSelecionada]: novasConclusoes
        }
      };
    });
  };

  const deletarTarefa = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Excluir esta matéria agendada?')) {
      setCronograma((cronogramaAtual) => {
        const rotinaSemanal = cronogramaAtual.rotinaSemanal || {};
        const tarefas = Array.isArray(rotinaSemanal[diaAtual]) ? rotinaSemanal[diaAtual] : [];
        return {
          ...cronogramaAtual,
          rotinaSemanal: {
            ...rotinaSemanal,
            [diaAtual]: tarefas.filter((item) => item.id !== id)
          }
        };
      });
    }
  };

  const adicionarTarefa = (e) => {
    e.preventDefault();
    if (!novaMateria.trim()) return;
    const tempoMinutos = Number(novoTempo);
    if (!Number.isInteger(tempoMinutos) || tempoMinutos < TEMPO_MINIMO_TAREFA_MINUTOS || tempoMinutos > TEMPO_MAXIMO_TAREFA_MINUTOS) {
      return alert('O tempo da tarefa deve ser um número inteiro entre 1 e 180 minutos.');
    }

    const nova = {
      id: Date.now(),
      materia: novaMateria.trim(),
      bloco: novoTopico.trim() || 'Estudo Geral',
      tempo: tempoMinutos
    };
    setCronograma((cronogramaAtual) => {
      const rotinaSemanal = cronogramaAtual.rotinaSemanal || {};
      return {
        ...cronogramaAtual,
        rotinaSemanal: {
          ...rotinaSemanal,
          [diaAtual]: [...(Array.isArray(rotinaSemanal[diaAtual]) ? rotinaSemanal[diaAtual] : []), nova]
        }
      };
    });
    setNovoTopico('');
    setMostrarForm(false);
  };

  const todasConclusoes = Object.values(cronograma.conclusoesPorData || {}).flat();
  const totalBlocosConcluidos = todasConclusoes.length;
  const totalMinutosEstudados = todasConclusoes.reduce((acc, curr) => acc + (Number(curr.tempo) || 50), 0);
  const concluidasDia = tarefasDoDia.filter((t) => t.concluido).length;
  const progresso = tarefasDoDia.length > 0 ? Math.round((concluidasDia / tarefasDoDia.length) * 100) : 0;

  const selecionarDia = (dia) => {
    const [ano, mes, diaDoMes] = dataSelecionada.split('-').map(Number);
    const data = new Date(ano, mes - 1, diaDoMes);
    const posicaoAtual = (data.getDay() + 6) % 7;
    const posicaoDestino = DIAS_PAINEL.indexOf(dia);
    data.setDate(data.getDate() + posicaoDestino - posicaoAtual);
    setDataSelecionada(formatarDataLocal(data));
    setDiaAtual(dia);
  };

  return (
    <>
      {/* Header Data */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '1.2rem', color: 'var(--accent-text, #60a5fa)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={20} /> Rotina de Estudos
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'var(--bg-card, #1e293b)', padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--border-color, #334155)' }}>
          <CalendarIcon size={16} color="var(--accent-text, #60a5fa)" />
          <input
            type="date"
            value={dataSelecionada}
            onChange={(e) => {
              if (!e.target.value) return;
              setDataSelecionada(e.target.value);
              setDiaAtual(DIAS[new Date(e.target.value + 'T00:00:00').getDay()]);
            }}
            style={{ backgroundColor: 'transparent', border: 'none', color: 'var(--text-primary, #fff)', fontSize: '0.8rem', cursor: 'pointer', outline: 'none' }}
          />
        </div>
      </div>

      {/* Cards Métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
        <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Flame color="#f97316" size={22} />
          <div><span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Blocos</span><h4 style={{ margin: 0 }}>{totalBlocosConcluidos} feitos</h4></div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color, #334155)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Award color="#eab308" size={22} />
          <div><span style={{ fontSize: '0.7rem', color: 'var(--text-secondary, #94a3b8)' }}>Tempo Horas</span><h4 style={{ margin: 0 }}>{(totalMinutosEstudados / 60).toFixed(1)} h</h4></div>
        </div>
      </div>

      {/* Selector Dias (ROLAGEM LATERAL) */}
      <div style={{ 
        display: 'flex', 
        gap: '8px', 
        marginBottom: '16px',
        overflowX: 'auto', // Adiciona a rolagem lateral
        paddingBottom: '8px', // Espaço extra pra barra de rolagem não "comer" a borda dos botões
        WebkitOverflowScrolling: 'touch' // Deixa a rolagem bem suave no celular
      }}>
        {DIAS_PAINEL.map((dia) => (
          <button
            key={dia}
            onClick={() => selecionarDia(dia)}
            style={{
              flex: '0 0 auto', // A mágica aqui: impede que o botão seja esmagado
              padding: '8px 16px',
              borderRadius: '20px',
              border: diaAtual === dia ? '1px solid var(--accent-color, #2563eb)' : '1px solid var(--border-color, #334155)',
              backgroundColor: diaAtual === dia ? 'var(--accent-color, #2563eb)' : 'var(--bg-card, #1e293b)',
              color: diaAtual === dia ? 'var(--text-on-accent, #fff)' : 'var(--text-primary, #e2e8f0)', 
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: diaAtual === dia ? 'bold' : 'normal',
              whiteSpace: 'nowrap' // Garante que a palavra não quebre no meio
            }}
          >
            {dia}
          </button>
        ))}
      </div>

      {cronograma.historicoLegadoSemData?.length > 0 && (
        <div role="status" style={{ backgroundColor: 'var(--bg-card, #1e293b)', color: 'var(--text-secondary, #94a3b8)', border: '1px solid var(--border-color, #334155)', borderRadius: '8px', padding: '10px 12px', marginBottom: '14px', fontSize: '0.75rem' }}>
          {cronograma.historicoLegadoSemData.length} conclusão(ões) antigas foram preservadas sem data, pois o registro anterior não informava quando aconteceram. Elas não entram nos gráficos; conclua novamente as tarefas na data correta para registrar o histórico.
        </div>
      )}

      {/* Cronômetro */}
      <div style={{ backgroundColor: tempoFinalizado ? 'var(--bg-card, #1e1b4b)' : 'var(--bg-card, #1e293b)', borderRadius: '12px', padding: '16px', marginBottom: '20px', textAlign: 'center', border: tempoFinalizado ? '2px solid var(--accent-text, #6366f1)' : '1px solid var(--border-color, #334155)' }}>
        <div style={{ color: tempoFinalizado ? 'var(--accent-text, #818cf8)' : 'var(--text-secondary, #94a3b8)', fontSize: '0.8rem', display: 'flex', justifyContent: 'center', gap: '6px' }}>
          {tempoFinalizado ? <BellRing size={16} /> : <Clock size={15} />}
          {tempoFinalizado ? 'Bloco Concluído!' : 'Bloco de Foco'}
        </div>
        <div style={{ fontSize: '2.8rem', fontWeight: 'bold', fontFamily: 'monospace', margin: '4px 0' }}>
          {`${String(Math.floor(tempoRestante / 60)).padStart(2, '0')}:${String(tempoRestante % 60).padStart(2, '0')}`}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '10px' }}>
          <button
            onClick={() => ajustarTempo(-AJUSTE_TEMPO_SEGUNDOS)}
            disabled={rodando || tempoRestante <= TEMPO_MINIMO_SEGUNDOS}
            style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'transparent', color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem', cursor: rodando || tempoRestante <= TEMPO_MINIMO_SEGUNDOS ? 'not-allowed' : 'pointer', opacity: rodando || tempoRestante <= TEMPO_MINIMO_SEGUNDOS ? 0.5 : 1 }}
          >
            -5 min
          </button>
          <button
            onClick={() => ajustarTempo(AJUSTE_TEMPO_SEGUNDOS)}
            disabled={rodando || tempoRestante >= TEMPO_MAXIMO_SEGUNDOS}
            style={{ padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'transparent', color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem', cursor: rodando || tempoRestante >= TEMPO_MAXIMO_SEGUNDOS ? 'not-allowed' : 'pointer', opacity: rodando || tempoRestante >= TEMPO_MAXIMO_SEGUNDOS ? 0.5 : 1 }}
          >
            +5 min
          </button>
        </div>
        <p style={{ margin: '0 0 10px', color: 'var(--text-secondary, #94a3b8)', fontSize: '0.7rem' }}>
          Ajuste permitido entre 5 e 180 minutos; pause o cronômetro para alterar.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
          <button onClick={alternarCronometro} disabled={!rodando && tempoRestante <= 0} style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', backgroundColor: rodando ? '#e11d48' : '#16a34a', color: '#fff', cursor: !rodando && tempoRestante <= 0 ? 'not-allowed' : 'pointer', opacity: !rodando && tempoRestante <= 0 ? 0.5 : 1, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {rodando ? <Pause size={16} /> : <Play size={16} />} {rodando ? 'Pausar' : 'Iniciar'}
          </button>
          <button onClick={resetarCronometro} style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'transparent', color: 'var(--text-secondary, #94a3b8)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>
      </div>

      {/* Progresso do dia */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
          <span>Progresso ({concluidasDia}/{tarefasDoDia.length})</span>
          <span style={{ fontWeight: 'bold', color: 'var(--accent-text, #60a5fa)' }}>{progresso}%</span>
        </div>
        <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--border-color, #334155)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{ width: `${progresso}%`, height: '100%', backgroundColor: 'var(--accent-color, #2563eb)', transition: 'width 0.3s' }} />
        </div>
      </div>

      {/* Botão Nova Matéria */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ fontSize: '0.95rem', color: 'var(--text-primary, #cbd5e1)', margin: 0 }}>Agenda ({diaAtual})</h3>
        <button onClick={() => setMostrarForm(!mostrarForm)} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', backgroundColor: 'var(--accent-color, #2563eb)', color: 'var(--text-on-accent, #fff)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
          <Plus size={16} /> Nova Matéria
        </button>
      </div>

      {mostrarForm && (
        <form onSubmit={adicionarTarefa} style={{ backgroundColor: 'var(--bg-card, #1e293b)', padding: '12px', borderRadius: '8px', marginBottom: '16px', border: '1px solid var(--border-color, #334155)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <select value={novaMateria} onChange={(e) => setNovaMateria(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'var(--bg-primary, #0f172a)', color: 'var(--text-primary, #fff)' }}>
            {Object.keys(CORES_MATERIA).map((mat) => <option key={mat} value={mat}>{mat}</option>)}
          </select>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input type="text" placeholder="Tópico (ex: Geometria)" value={novoTopico} onChange={(e) => setNovoTopico(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'var(--bg-primary, #0f172a)', color: 'var(--text-primary, #fff)' }} />
            <input type="number" min={TEMPO_MINIMO_TAREFA_MINUTOS} max={TEMPO_MAXIMO_TAREFA_MINUTOS} step="1" aria-label="Tempo do bloco em minutos" placeholder="Min" value={novoTempo} onChange={(e) => setNovoTempo(e.target.value)} style={{ width: '70px', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color, #475569)', backgroundColor: 'var(--bg-primary, #0f172a)', color: 'var(--text-primary, #fff)' }} />
          </div>
          <button type="submit" style={{ padding: '8px', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Salvar</button>
        </form>
      )}

      {/* Lista de Matérias */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {tarefasDoDia.length === 0 ? (
          <p style={{ color: 'var(--text-secondary, #64748b)', textAlign: 'center', padding: '16px', fontSize: '0.85rem' }}>Nenhuma matéria cadastrada.</p>
        ) : (
          tarefasDoDia.map((item) => {
            const cor = CORES_MATERIA[item.materia] || CORES_MATERIA.Outro;
            return (
              <div key={item.id} style={{ display: 'flex', alignItems: 'stretch', justifyContent: 'space-between', backgroundColor: item.concluido ? 'var(--bg-primary, #0f172a)' : 'var(--bg-card, #1e293b)', borderRadius: '8px', borderLeft: `4px solid ${cor}`, borderTop: '1px solid var(--border-color, #334155)', borderRight: '1px solid var(--border-color, #334155)', borderBottom: '1px solid var(--border-color, #334155)', opacity: item.concluido ? 0.75 : 1 }}>
                <button
                  type="button"
                  aria-pressed={item.concluido}
                  aria-label={`${item.concluido ? 'Desmarcar como concluída' : 'Marcar como concluída'}: ${item.materia}, ${item.bloco}, ${item.tempo} minutos`}
                  onClick={() => alternarConclusao(item.id)}
                  style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', border: 'none', borderRadius: '8px', backgroundColor: 'transparent', color: 'var(--text-primary, #e2e8f0)', cursor: 'pointer', textAlign: 'left' }}
                >
                  {item.concluido ? <CheckCircle2 aria-hidden="true" color="var(--color-success)" size={18} /> : <Circle aria-hidden="true" color="var(--text-secondary, #64748b)" size={18} />}
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ textDecoration: item.concluido ? 'line-through' : 'none', fontSize: '0.9rem', fontWeight: 600 }}>{item.materia}</span>
                      <span aria-hidden="true" style={{ fontSize: '0.6rem', backgroundColor: `${cor}33`, color: cor, padding: '2px 4px', borderRadius: '4px' }}>{item.materia}</span>
                    </span>
                    <span style={{ display: 'block', marginTop: '2px', color: 'var(--text-secondary, #94a3b8)', fontSize: '0.75rem' }}>{item.bloco} • {item.tempo} min</span>
                  </span>
                </button>
                <button type="button" aria-label={`Excluir tarefa ${item.materia}: ${item.bloco}`} onClick={(e) => deletarTarefa(item.id, e)} style={{ alignSelf: 'center', margin: '0 8px', padding: '8px', backgroundColor: 'transparent', border: 'none', borderRadius: '6px', color: 'var(--color-danger)', cursor: 'pointer' }}>
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
