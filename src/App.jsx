import { useState, useEffect, useRef } from 'react';
import { Download, HelpCircle, X } from 'lucide-react';

import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RotinaEstudos from './components/RotinaEstudos'; // ← NOVO COMPONENTE IMPORTADO AQUI
import BancoQuestoes from './components/BancoQuestoes';
import RegistroSimulados from './components/RegistroSimulados';
import SistemaRevisoes from './components/SistemaRevisoes';
import Graficos from './components/Graficos';
import {
  gravarJSONSeguro,
  gravarValorSeguro,
  exportarGravacoesPendentes,
  lerCronogramaSeguro,
  lerValorSeguro,
  obterUltimoErroArmazenamento
} from './utils/armazenamento';
import { normalizarEscalaFonte, normalizarTema } from './utils/preferencias';
import useDialogAcessivel from './hooks/useDialogAcessivel';

const rotinaInicial = {
  versao: 2,
  rotinaSemanal: {
    Segunda: [{ id: 1, materia: 'Matemática', bloco: 'Geometria Plana', tempo: 50 }, { id: 2, materia: 'Português', bloco: 'Interpretação de Texto', tempo: 50 }],
    Terca: [{ id: 3, materia: 'História', bloco: 'Brasil Colônia', tempo: 50 }],
    Quarta: [{ id: 4, materia: 'Biologia', bloco: 'Ecologia', tempo: 50 }],
    Quinta: [{ id: 5, materia: 'Redação', bloco: 'Introdução e Tese', tempo: 50 }],
    Sexta: [{ id: 6, materia: 'Física', bloco: 'Cinemática', tempo: 50 }],
    Sabado: [{ id: 7, materia: 'Revisão Geral', bloco: 'Resolução de Questões', tempo: 50 }],
    Domingo: []
  },
  conclusoesPorData: {},
  historicoLegadoSemData: []
};

export default function App() {
  const menuTriggerRef = useRef(null);
  const tutorialTriggerRef = useRef(null);
  const installTriggerRef = useRef(null);

  // Estado da Escala da Fonte
  const [escalaFonte, setEscalaFonte] = useState(() => {
    return normalizarEscalaFonte(lerValorSeguro('apexstudy_fonte', '100'));
  });
  const [erroPersistencia, setErroPersistencia] = useState(() => obterUltimoErroArmazenamento());

  useEffect(() => {
    document.documentElement.style.setProperty('--fonte-escala', `${escalaFonte}%`);
    gravarValorSeguro('apexstudy_fonte', escalaFonte);
  }, [escalaFonte]);

  useEffect(() => {
    const receberFalha = (evento) => setErroPersistencia(evento.detail);
    window.addEventListener('apexstudy-storage-error', receberFalha);
    const erroAtual = obterUltimoErroArmazenamento();
    if (erroAtual) setErroPersistencia(erroAtual);
    return () => window.removeEventListener('apexstudy-storage-error', receberFalha);
  }, []);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('rotina'); 

  // Gestão de Tema
  const [tema, setTema] = useState(() => normalizarTema(lerValorSeguro('apexstudy_tema', 'dark')));

  // CRONOGRAMA: Mantido aqui porque os Gráficos precisam dele!
  const [cronograma, setCronograma] = useState(() =>
    lerCronogramaSeguro('apexstudy_cronograma', rotinaInicial)
  );

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [mostrarAjudaInstalacao, setMostrarAjudaInstalacao] = useState(false);
  const [appInstalado, setAppInstalado] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    gravarValorSeguro('apexstudy_tema', tema);
  }, [tema]);

  useEffect(() => {
    const handleBeforeInstall = (e) => { e.preventDefault(); setDeferredPrompt(e); };
    const handleInstalled = () => {
      setAppInstalado(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  // Salva cronograma quando houver alteração
  useEffect(() => { 
    gravarJSONSeguro('apexstudy_cronograma', cronograma);
  }, [cronograma]);

  const instalarApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const escolha = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (escolha.outcome === 'accepted') setAppInstalado(true);
    } else {
      setMostrarAjudaInstalacao(true);
    }
  };

  const registrosEstudo = Object.entries(cronograma.conclusoesPorData).flatMap(([data, tarefas]) =>
    tarefas.map((tarefa) => ({ ...tarefa, data }))
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary, #0f172a)', color: 'var(--text-primary, #e2e8f0)', fontFamily: 'sans-serif', transition: 'background-color 0.3s, color 0.3s', display: 'flex', flexDirection: 'column' }}>
      
      <Header
        menuButtonRef={menuTriggerRef}
        tutorialButtonRef={tutorialTriggerRef}
        onOpenMenu={() => setIsMenuOpen(true)}
        onOpenTutorial={() => setIsTutorialOpen(true)}
      />

      <Sidebar
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        focoAlternativoRef={menuTriggerRef}
        abaAtiva={abaAtiva}
        setAbaAtiva={setAbaAtiva}
        abrirTutorial={() => setIsTutorialOpen(true)}
        temaAtual={tema}
        setTemaAtual={setTema}
        escalaFonte={escalaFonte}
        setEscalaFonte={setEscalaFonte}
      />

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '16px', width: '100%', boxSizing: 'border-box' }}>

        {erroPersistencia && (
          <div role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', backgroundColor: '#7f1d1d', color: '#fff', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.85rem' }}>
            <span>Não foi possível acessar ou salvar os dados neste navegador. Algumas alterações podem não persistir.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {erroPersistencia.temDadosPendentes && (
                <button
                  type="button"
                  onClick={exportarGravacoesPendentes}
                  style={{ background: '#fff', border: 'none', borderRadius: '5px', color: '#7f1d1d', cursor: 'pointer', padding: '5px 8px', fontWeight: 'bold' }}
                >
                  Baixar dados pendentes
                </button>
              )}
              <button
                type="button"
                onClick={() => setErroPersistencia(null)}
                aria-label="Fechar aviso de armazenamento"
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.1rem' }}
              >
                ×
              </button>
            </div>
          </div>
        )}
        
        {/* Banner PWA */}
        {!appInstalado && <div style={{ backgroundColor: 'var(--accent-color, #2563eb)', color: 'var(--text-on-accent, #fff)', padding: '8px 12px', borderRadius: '8px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
          <span>Quer usar como App no seu Celular/PC?</span>
          <button ref={installTriggerRef} type="button" onClick={instalarApp} style={{ backgroundColor: 'var(--bg-card, #fff)', color: 'var(--accent-text, #2563eb)', border: 'none', padding: '4px 10px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Download aria-hidden="true" size={14} /> Instalar
          </button>
        </div>}

        {mostrarAjudaInstalacao && (
          <AjudaInstalacaoModal
            onClose={() => setMostrarAjudaInstalacao(false)}
            focoAlternativoRef={installTriggerRef}
          />
        )}

        {/* NAVEGAÇÃO DE ABAS */}
        
        {abaAtiva === 'rotina' && (
           <RotinaEstudos cronograma={cronograma} setCronograma={setCronograma} />
        )}

        {abaAtiva === 'questoes' && <BancoQuestoes />}

        {abaAtiva === 'simulados' && <RegistroSimulados />}

        {abaAtiva === 'revisoes' && <SistemaRevisoes />}

        {abaAtiva === 'graficos' && <Graficos registrosEstudo={registrosEstudo} />}

      </main>

      <footer style={{ 
        textAlign: 'center', 
        padding: '20px 16px', 
        fontSize: '0.75rem', 
        color: 'var(--text-secondary, #64748b)',
        borderTop: '1px solid var(--border-color, #1e293b)',
        marginTop: 'auto'
      }}>
        <p style={{ margin: 0 }}>
          <strong style={{ color: 'var(--text-primary, #cbd5e1)' }}>ApexStudy v2.0</strong> • Desenvolvido por <span style={{ color: 'var(--accent-text, #60a5fa)', fontWeight: '600' }}>André Cunha</span>
        </p>
      </footer>

      {isTutorialOpen && (
        <CentralDuvidasModal
          abaAtiva={abaAtiva}
          onClose={() => setIsTutorialOpen(false)}
          focoAlternativoRef={tutorialTriggerRef}
        />
      )}
    </div>
  );
}

// Subcomponente Auxiliar: PWA Ajuda
function AjudaInstalacaoModal({ onClose, focoAlternativoRef }) {
  const dialogRef = useDialogAcessivel(true, onClose, focoAlternativoRef);

  return (
    <div
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onClose();
      }}
      style={{ position: 'fixed', inset: 0, zIndex: 1100, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', boxSizing: 'border-box' }}
    >
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="ajuda-instalacao-titulo" tabIndex={-1} onMouseDown={(evento) => evento.stopPropagation()} style={{ width: '100%', maxWidth: '440px', backgroundColor: 'var(--bg-card, #1e293b)', border: '1px solid var(--accent-color, #3b82f6)', padding: '20px', borderRadius: '10px', position: 'relative', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
        <button type="button" onClick={onClose} aria-label="Fechar ajuda de instalação" style={{ position: 'absolute', top: '8px', right: '8px', background: 'none', border: 'none', color: 'var(--text-secondary, #94a3b8)', cursor: 'pointer' }}><X aria-hidden="true" size={16} /></button>
        <h2 id="ajuda-instalacao-titulo" tabIndex={-1} data-dialog-initial-focus style={{ color: 'var(--accent-text, #60a5fa)', margin: '0 28px 10px 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}><HelpCircle aria-hidden="true" size={16} /> Instalar na Tela Inicial</h2>
        <ul style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)', paddingLeft: '20px', margin: 0 }}>
          <li><b>Android (Chrome):</b> toque em Instalar ou abra o menu ⋮ e escolha "Instalar aplicativo".</li>
          <li><b>Computador (Chrome/Edge):</b> toque em Instalar ou use o ícone de instalação na barra de endereço/menu.</li>
          <li><b>iPhone/iPad (Safari):</b> Compartilhar &rarr; "Adicionar à Tela de Início".</li>
        </ul>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)', margin: '10px 0 0' }}>A instalação automática depende de navegador compatível e conexão segura (HTTPS; localhost no desenvolvimento). Abra o ApexStudy uma vez com internet para que as telas principais possam ser usadas offline.</p>
      </section>
    </div>
  );
}

// Subcomponente Auxiliar: Central de Dúvidas
function CentralDuvidasModal({ abaAtiva, onClose, focoAlternativoRef }) {
  const dialogRef = useDialogAcessivel(true, onClose, focoAlternativoRef);

  return (
    <div onMouseDown={(evento) => {
      if (evento.target === evento.currentTarget) onClose();
    }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px', boxSizing: 'border-box' }}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="central-duvidas-titulo" tabIndex={-1} onMouseDown={(evento) => evento.stopPropagation()} style={{ backgroundColor: 'var(--bg-card, #1e293b)', borderRadius: '12px', border: '1px solid var(--border-color, #334155)', width: '100%', maxWidth: '440px', padding: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 id="central-duvidas-titulo" tabIndex={-1} data-dialog-initial-focus style={{ margin: 0, color: 'var(--accent-text, #60a5fa)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}><HelpCircle aria-hidden="true" size={20} /> Como usar esse módulo?</h2>
          <button type="button" onClick={onClose} aria-label="Fechar central de dúvidas" style={{ backgroundColor: 'transparent', border: 'none', color: 'var(--text-secondary, #94a3b8)', cursor: 'pointer' }}><X aria-hidden="true" size={18} /></button>
        </div>
        
        {abaAtiva === 'questoes' && <p style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)' }}>Cadastre suas resoluções de questões por matéria. O ApexStudy calcula sua taxa de acertos e identifica onde você precisa focar mais!</p>}
        {abaAtiva === 'rotina' && <p style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)' }}>Organize seu cronograma semanal, controle o tempo com o timer Pomodoro e acompanhe seu progresso de estudo por dia.</p>}
        {abaAtiva === 'simulados' && <p style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)' }}>Registre seus simulados prestados, escolha provas oficiais ou crie modelos customizados de cursinhos e acompanhe o aproveitamento detalhado por matéria.</p>}
        {abaAtiva === 'revisoes' && <p style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)' }}>Agende tópicos para revisar usando o método de repetição espaçada. O sistema lembra o que você precisa revisar hoje e gerencia as datas futuras!</p>}
        {abaAtiva === 'graficos' && <p style={{ fontSize: '0.85rem', color: 'var(--text-primary, #cbd5e1)' }}>Acompanhe gráficos visuais de desempenho, evolução temporal da sua taxa de acertos e distribuição por matéria.</p>}

        <button type="button" onClick={onClose} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: 'none', backgroundColor: 'var(--accent-color, #2563eb)', color: '#fff', fontWeight: 'bold', marginTop: '12px', cursor: 'pointer' }}>Entendi</button>
      </section>
    </div>
  );
}
