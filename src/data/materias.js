export const MATERIAS_ESTUDO = [
  'Matemática',
  'Português',
  'Redação',
  'Física',
  'Química',
  'Biologia',
  'História',
  'Geografia',
  'Filosofia/Sociologia',
  'Outro'
];

export const MATERIAS_SUGERIDAS_SIMULADOS = [
  ...MATERIAS_ESTUDO.filter((materia) => materia !== 'Outro'),
  'Inglês',
  'Espanhol',
  'Inglês/Espanhol',
  'Linguagens e Códigos',
  'Ciências Humanas',
  'Ciências da Natureza',
  'Conhecimentos Gerais',
  'Outro'
];

export const CORES_MATERIA = {
  Matemática: '#3b82f6',
  Português: '#ec4899',
  Redação: '#ef4444',
  Física: '#8b5cf6',
  Química: '#10b981',
  Biologia: '#22c55e',
  História: '#f59e0b',
  Geografia: '#d97706',
  'Filosofia/Sociologia': '#a855f7',
  'Revisão Geral': '#06b6d4',
  Outro: '#64748b'
};
