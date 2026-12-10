import { X, Calendar, Target, FileText, RefreshCw, BarChart2, HelpCircle, Moon, Sun, Eye } from 'lucide-react';
import useDialogAcessivel from '../hooks/useDialogAcessivel';

export default function Sidebar({
  isOpen,
  onClose,
  focoAlternativoRef,
  abaAtiva,
  setAbaAtiva,
  abrirTutorial,
  temaAtual,
  setTemaAtual,
  escalaFonte,
  setEscalaFonte
}) {
  const dialogRef = useDialogAcessivel(isOpen, onClose, focoAlternativoRef);
  if (!isOpen) return null;

  const diminuirFonte = () => {
    if (escalaFonte > 85) setEscalaFonte(escalaFonte - 5);
  };

  const aumentarFonte = () => {
    if (escalaFonte < 125) setEscalaFonte(escalaFonte + 5);
  };

  const resetarFonte = () => {
    setEscalaFonte(100);
  };

  // Função criada para corrigir o erro de navegação
  const navegarPara = (aba) => {
    setAbaAtiva(aba);
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(3px)',
        zIndex: 999,
        display: 'flex'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '280px',
          height: '100%',
          backgroundColor: 'var(--bg-card, #1e293b)',
          borderRight: '1px solid var(--border-color, #334155)',
          padding: '20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '4px 0 20px rgba(0,0,0,0.3)',
          overflowY: 'auto'
        }}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação do ApexStudy"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {/* PARTE SUPERIOR: TÍTULO E MÓDULOS */}
        <div>
          {/* Header do Menu */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px'
            }}
          >
            {/* LOGO OFICIAL */}
            <img 
              src="/images/LogoOficial.png" 
              alt="ApexStudy" 
              style={{ height: '64px', objectFit: 'contain' }} 
            />
            
            <button
              type="button"
              data-dialog-initial-focus
              aria-label="Fechar menu de navegação"
              onClick={onClose}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                color: 'var(--text-secondary, #94a3b8)',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X aria-hidden="true" size={20} />
            </button>
          </div>

          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 'bold',
              color: 'var(--text-secondary, #64748b)',
              letterSpacing: '1px',
              display: 'block',
              marginBottom: '12px',
              textTransform: 'uppercase'
            }}
          >
            Módulos
          </span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              onClick={() => navegarPara('rotina')}
              className="sidebar-nav-button"
              aria-current={abaAtiva === 'rotina' ? 'page' : undefined}
            >
              <Calendar size={18} /> Rotina de Estudos
            </button>

            <button
              onClick={() => navegarPara('questoes')}
              className="sidebar-nav-button"
              aria-current={abaAtiva === 'questoes' ? 'page' : undefined}
            >
              <Target size={18} /> Banco de Questões
            </button>

            <button
              onClick={() => navegarPara('simulados')}
              className="sidebar-nav-button"
              aria-current={abaAtiva === 'simulados' ? 'page' : undefined}
            >
              <FileText size={18} /> Registro de Simulados
            </button>

            <button
              onClick={() => navegarPara('revisoes')}
              className="sidebar-nav-button"
              aria-current={abaAtiva === 'revisoes' ? 'page' : undefined}
            >
              <RefreshCw size={18} /> Sistema de Revisões
            </button>

            <button
              onClick={() => navegarPara('graficos')}
              className="sidebar-nav-button"
              aria-current={abaAtiva === 'graficos' ? 'page' : undefined}
            >
              <BarChart2 size={18} /> Gráficos e Desempenho
            </button>
          </div>
        </div>

        {/* PARTE INFERIOR: CONFIGURAÇÕES E TEMA */}
        <div style={{ marginTop: '24px' }}>
          <div
            style={{
              height: '1px',
              backgroundColor: 'var(--border-color, #334155)',
              marginBottom: '16px'
            }}
          />

          {/* Controle de Fonte */}
          <div style={{ marginBottom: '16px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px'
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 'bold',
                  color: 'var(--text-secondary, #64748b)',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase'
                }}
              >
                Tamanho do Texto
              </span>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  color: 'var(--accent-text, #60a5fa)'
                }}
              >
                {escalaFonte}%
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              <button
                onClick={diminuirFonte}
                className="sidebar-font-button"
              >
                A -
              </button>
              <button
                onClick={resetarFonte}
                className="sidebar-font-button sidebar-font-button--reset"
              >
                100%
              </button>
              <button
                onClick={aumentarFonte}
                className="sidebar-font-button"
              >
                A +
              </button>
            </div>
          </div>

          {/* Seleção de Tema */}
          <div style={{ marginBottom: '16px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 'bold',
                color: 'var(--text-secondary, #64748b)',
                letterSpacing: '0.5px',
                display: 'block',
                marginBottom: '8px',
                textTransform: 'uppercase'
              }}
            >
              Aparência / Tema
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              <button
                onClick={() => setTemaAtual('dark')}
                title="Tema Escuro"
                aria-label="Usar tema escuro"
                aria-pressed={temaAtual === 'dark'}
                className="sidebar-theme-button"
              >
                <Moon aria-hidden="true" size={16} />
              </button>

              <button
                onClick={() => setTemaAtual('light')}
                title="Tema Claro"
                aria-label="Usar tema claro"
                aria-pressed={temaAtual === 'light'}
                className="sidebar-theme-button"
              >
                <Sun aria-hidden="true" size={16} />
              </button>

              <button
                onClick={() => setTemaAtual('high-contrast')}
                title="Alto Contraste"
                aria-label="Usar tema de alto contraste"
                aria-pressed={temaAtual === 'high-contrast'}
                className="sidebar-theme-button"
              >
                <Eye aria-hidden="true" size={16} />
              </button>
            </div>
          </div>

          {/* Botão de Tutorial */}
          <button
            onClick={() => {
              abrirTutorial();
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--bg-primary, #0f172a)',
              color: 'var(--accent-text, #2563eb)',
              fontWeight: 'bold',
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            <HelpCircle size={16} /> Como usar este módulo?
          </button>

          {/* Créditos */}
          <div
            style={{
              height: '1px',
              backgroundColor: 'var(--border-color, #334155)',
              margin: '16px 0 12px 0'
            }}
          />
          <p
            style={{
              fontSize: '0.65rem',
              color: 'var(--text-secondary, #64748b)',
              textAlign: 'center',
              margin: 0
            }}
          >
            Desenvolvido por{' '}
            <strong style={{ color: 'var(--accent-text, #60a5fa)' }}>
              André Cunha
            </strong>
          </p>
        </div>
      </div>
    </div>
  );
}
