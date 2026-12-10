import { dataIsoLocalValida, formatarDataLocal } from './datas';

export function validarModeloSimulado(modelo) {
  if (!modelo || typeof modelo !== 'object') return 'Modelo de simulado inválido.';
  if (typeof modelo.nome !== 'string' || !modelo.nome.trim()) return 'Informe o nome do simulado.';
  if (modelo.banca !== undefined && typeof modelo.banca !== 'string') return 'A banca do modelo é inválida.';
  if (typeof modelo.temRedacao !== 'boolean') return 'Informe se o modelo terá redação.';
  if (!Array.isArray(modelo.materias) || modelo.materias.length === 0) {
    return 'O modelo precisa ter pelo menos uma matéria.';
  }

  const nomesNormalizados = new Set();
  let totalQuestoes = 0;

  for (const materia of modelo.materias) {
    if (!materia || typeof materia.nome !== 'string' || !materia.nome.trim()) {
      return 'Todas as matérias precisam ter um nome.';
    }

    const nomeNormalizado = materia.nome.trim().toLocaleLowerCase('pt-BR');
    if (nomesNormalizados.has(nomeNormalizado)) {
      return `A matéria "${materia.nome.trim()}" está duplicada no modelo.`;
    }
    nomesNormalizados.add(nomeNormalizado);

    const quantidade = Number(materia.questoes);
    if (!Number.isSafeInteger(quantidade) || quantidade <= 0 || quantidade > 200) {
      return `A quantidade de questões de "${materia.nome.trim()}" deve ser um inteiro entre 1 e 200.`;
    }

    totalQuestoes += quantidade;
    if (!Number.isSafeInteger(totalQuestoes)) return 'O total de questões do modelo é muito alto.';
  }

  return totalQuestoes > 0 ? null : 'O modelo precisa ter questões.';
}

export function dataDeProvaValida(data) {
  return dataIsoLocalValida(data) && data >= '2000-01-01' && data <= formatarDataLocal();
}

export function normalizarTempoSimulado(tempo) {
  if (tempo === '') return { valor: 'Não informado' };
  if (typeof tempo !== 'string') return { erro: 'Informe o tempo no formato HH:MM ou em minutos.' };

  if (/^\d{1,2}$/.test(tempo)) {
    const totalMinutos = Number(tempo);
    if (totalMinutos <= 0) return { erro: 'O tempo informado deve ser maior que zero.' };
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;
    return { valor: `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}` };
  }

  const partes = tempo.match(/^(\d{1,2}):(\d{2})$/);
  if (!partes) return { erro: 'Informe o tempo no formato HH:MM ou em minutos.' };

  const horas = Number(partes[1]);
  const minutos = Number(partes[2]);
  if (horas > 23 || minutos > 59 || (horas === 0 && minutos === 0)) {
    return { erro: 'O tempo deve ficar entre 00:01 e 23:59.' };
  }

  return { valor: `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}` };
}

export function calcularResultadoSimulado(modelo, respostas, notaRedacao) {
  const erroModelo = validarModeloSimulado(modelo);
  if (erroModelo) return { erro: `Não é possível registrar este simulado: ${erroModelo}` };
  if (!respostas || typeof respostas !== 'object' || Array.isArray(respostas)) {
    return { erro: 'As respostas do simulado estão inválidas. Revise os acertos por matéria.' };
  }

  const nomesMaterias = new Set(modelo.materias.map((materia) => materia.nome));
  if (Object.keys(respostas).some((nome) => !nomesMaterias.has(nome))) {
    return { erro: 'Há respostas associadas a matérias que não pertencem a este modelo. Revise os acertos.' };
  }

  let totalQuestoes = 0;
  let totalAcertos = 0;
  const detalhesMaterias = [];

  for (const materia of modelo.materias) {
    const quantidade = Number(materia.questoes);
    const respostaInformada = respostas[materia.nome] ?? 0;
    const acertos = respostaInformada === '' ? 0 : Number(respostaInformada);
    if (!Number.isSafeInteger(acertos) || acertos < 0 || acertos > quantidade) {
      return { erro: `Os acertos de "${materia.nome}" devem ser um inteiro entre 0 e ${quantidade}.` };
    }

    totalQuestoes += quantidade;
    totalAcertos += acertos;
    detalhesMaterias.push({ materia: materia.nome, questoes: quantidade, acertos });
  }

  if (!Number.isSafeInteger(totalQuestoes) || totalQuestoes <= 0 || totalAcertos > totalQuestoes) {
    return { erro: 'O total de questões ou de acertos do simulado é inválido.' };
  }

  let notaNormalizada = null;
  if (modelo.temRedacao) {
    const notaInformada = notaRedacao === '' ? 0 : Number(notaRedacao);
    if (!Number.isInteger(notaInformada) || notaInformada < 0 || notaInformada > 1000) {
      return { erro: 'A nota da redação deve ser um inteiro entre 0 e 1000.' };
    }
    notaNormalizada = notaInformada;
  }

  return {
    resultado: {
      totalQuestoes,
      totalAcertos,
      aproveitamento: Math.round((totalAcertos / totalQuestoes) * 100),
      notaRedacao: notaNormalizada,
      detalhesMaterias
    }
  };
}
