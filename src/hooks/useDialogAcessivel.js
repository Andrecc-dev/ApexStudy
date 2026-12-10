import { useEffect, useRef } from 'react';

const SELETOR_FOCAVEIS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

export default function useDialogAcessivel(aberto, onClose, focoAlternativoRef) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!aberto) return undefined;

    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const focoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;
    const obterFocaveis = () => [...dialog.querySelectorAll(SELETOR_FOCAVEIS)]
      .filter((elemento) => elemento.getClientRects().length > 0);

    document.body.style.overflow = 'hidden';
    const focoInicial = dialog.querySelector('[data-dialog-initial-focus]') || obterFocaveis()[0] || dialog;
    focoInicial.focus();

    const tratarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        onCloseRef.current();
        return;
      }

      if (evento.key !== 'Tab') return;
      const focaveis = obterFocaveis();
      if (focaveis.length === 0) {
        evento.preventDefault();
        dialog.focus();
        return;
      }

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const focoAtual = document.activeElement;
      if (!focaveis.includes(focoAtual)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primeiro).focus();
      } else if (evento.shiftKey && focoAtual === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && focoAtual === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener('keydown', tratarTeclado);
    return () => {
      document.removeEventListener('keydown', tratarTeclado);
      document.body.style.overflow = overflowAnterior;

      if (focoAlternativoRef?.current?.isConnected) {
        focoAlternativoRef.current.focus();
      } else if (focoAnterior?.isConnected) {
        focoAnterior.focus();
      }
    };
  }, [aberto, focoAlternativoRef]);

  return dialogRef;
}
