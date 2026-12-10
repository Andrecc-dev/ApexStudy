export const TEMAS_DISPONIVEIS = ['dark', 'light', 'high-contrast'];

export function normalizarTema(tema) {
  return TEMAS_DISPONIVEIS.includes(tema) ? tema : 'dark';
}

export function normalizarEscalaFonte(valor) {
  if (valor === null || String(valor).trim() === '') return 100;

  const escala = Number(valor);
  if (!Number.isFinite(escala)) return 100;

  const limitada = Math.min(125, Math.max(85, escala));
  return 85 + Math.round((limitada - 85) / 5) * 5;
}
