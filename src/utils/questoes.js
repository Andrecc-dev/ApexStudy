export function agregarQuestoesPorMateria(registros) {
  const agregados = new Map();

  registros.forEach((registro) => {
    const materia = registro.materia || 'Geral';
    const atual = agregados.get(materia) || { materia, total: 0, acertos: 0 };
    atual.total += Number(registro.total) || 0;
    atual.acertos += Number(registro.acertos) || 0;
    agregados.set(materia, atual);
  });

  return [...agregados.values()].map((item) => ({
    ...item,
    aproveitamento: item.total > 0 ? Math.round((item.acertos / item.total) * 100) : 0
  }));
}

export function calcularResumoQuestoes(registros) {
  const totais = registros.reduce((resumo, registro) => ({
    total: resumo.total + (Number(registro.total) || 0),
    acertos: resumo.acertos + (Number(registro.acertos) || 0)
  }), { total: 0, acertos: 0 });

  return {
    totalQuestoes: totais.total,
    totalAcertos: totais.acertos,
    aproveitamento: totais.total > 0 ? Math.round((totais.acertos / totais.total) * 100) : 0
  };
}
