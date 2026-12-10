import { Menu, HelpCircle } from 'lucide-react';

export default function Header({ onOpenMenu, onOpenTutorial, menuButtonRef, tutorialButtonRef }) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        backgroundColor: 'var(--bg-primary, #0f172a)',
        borderBottom: '1px solid var(--border-color, #334155)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        transition: 'background-color 0.3s, border-color 0.3s'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          ref={menuButtonRef}
          onClick={onOpenMenu}
          aria-label="Abrir menu de navegação"
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: 'var(--text-primary, #f8fafc)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <Menu aria-hidden="true" size={24} />
        </button>
        
        {/* LOGO ADICIONADA AQUI SUBSTITUINDO O TEXTO */}
        <img 
          src="/images/LogoOficial.png" 
          alt="ApexStudy" 
          style={{ height: '55px', objectFit: 'contain' }} 
        />
      </div>

      <button
        ref={tutorialButtonRef}
        onClick={onOpenTutorial}
        title="Dúvidas e Tutorial"
        aria-label="Abrir dúvidas e tutorial"
        style={{
          backgroundColor: 'var(--bg-card, #1e293b)',
          border: '1px solid var(--border-color, #334155)',
          borderRadius: '50%',
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent-text, #60a5fa)',
          cursor: 'pointer'
        }}
      >
        <HelpCircle aria-hidden="true" size={20} />
      </button>
    </header>
  );
}
