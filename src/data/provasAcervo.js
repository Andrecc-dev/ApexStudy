export const PROVAS_OFICIAIS = [
  {
    id: "ENEM_2025_DIA1",
    nome: "ENEM 2025 - Dia 1",
    banca: "INEP",
    ano: 2025,
    categoria: "OFICIAL",
    pesoDificuldade: 1.0,
    matriz: [
      { materia: "Linguagens e Códigos", totalQuestoes: 45 },
      { materia: "Ciências Humanas", totalQuestoes: 45 }
    ],
    temRedacao: true
  },
  {
    id: "ENEM_2025_DIA2",
    nome: "ENEM 2025 - Dia 2",
    banca: "INEP",
    ano: 2025,
    categoria: "OFICIAL",
    pesoDificuldade: 1.0,
    matriz: [
      { materia: "Matemática", totalQuestoes: 45 },
      { materia: "Física", totalQuestoes: 15 },
      { materia: "Química", totalQuestoes: 15 },
      { materia: "Biologia", totalQuestoes: 15 }
    ],
    temRedacao: false
  },
  {
    id: "FUVEST_2025_FASE1",
    nome: "FUVEST 2025 - 1ª Fase",
    banca: "FUVEST",
    ano: 2025,
    categoria: "OFICIAL",
    pesoDificuldade: 1.2,
    matriz: [
      { materia: "Português", totalQuestoes: 18 },
      { materia: "Matemática", totalQuestoes: 12 },
      { materia: "História", totalQuestoes: 10 },
      { materia: "Geografia", totalQuestoes: 10 },
      { materia: "Física", totalQuestoes: 10 },
      { materia: "Química", totalQuestoes: 10 },
      { materia: "Biologia", totalQuestoes: 10 },
      { materia: "Inglês", totalQuestoes: 10 }
    ],
    temRedacao: false
  }
];

export const BANCAS_SUGERIDAS = [
  'ENEM', 'Cebraspe (CESPE)', 'Vunesp', 'FGV', 'FCC', 'IBFC', 'Instituto AOCP', 'Outra'
];

export const IDS_LEGADOS_PROVAS_OFICIAIS = {
  enem_dia1: 'ENEM_2025_DIA1',
  enem_dia2: 'ENEM_2025_DIA2',
  fuvest_fase1: 'FUVEST_2025_FASE1'
};

// Adapta o acervo para o formato usado pelo módulo de registro de simulados.
export const MODELOS_PROVAS_OFICIAIS = PROVAS_OFICIAIS.map((prova) => ({
  id: prova.id,
  nome: prova.nome,
  banca: prova.banca,
  ano: prova.ano,
  categoria: prova.categoria,
  pesoDificuldade: prova.pesoDificuldade,
  materias: prova.matriz.map(({ materia, totalQuestoes }) => ({
    nome: materia,
    questoes: totalQuestoes
  })),
  temRedacao: prova.temRedacao
}));
