import { dataIsoLocalValida } from './datas';

const objetoValido = (valor) =>
  valor !== null && typeof valor === 'object' && !Array.isArray(valor);

const numeroFinito = (valor) => Number.isFinite(Number(valor));
const chavesSemCopiaDeRecuperacao = new Set();
const gravacoesPendentes = new Map();
let ultimoErroArmazenamento = null;

function reportarFalhaArmazenamento(operacao, key, erro) {
  ultimoErroArmazenamento = {
    operacao,
    key,
    mensagem: erro?.message || String(erro),
    temDadosPendentes: gravacoesPendentes.size > 0
  };
  console.error(`Falha ao ${operacao} dados de "${key}".`, erro);

  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    const detalhe = ultimoErroArmazenamento;
    queueMicrotask(() => {
      window.dispatchEvent(new CustomEvent('apexstudy-storage-error', { detail: detalhe }));
    });
  }
}

export function obterUltimoErroArmazenamento() {
  return ultimoErroArmazenamento;
}

export function exportarGravacoesPendentes() {
  if (gravacoesPendentes.size === 0) return false;

  try {
    const arquivo = new Blob(
      [JSON.stringify(Object.fromEntries(gravacoesPendentes), null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apexstudy-dados-pendentes.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (erro) {
    reportarFalhaArmazenamento('exportar', 'dados pendentes', erro);
    return false;
  }
}

/** Lê uma preferência simples do armazenamento local com fallback em caso de falha. */
export function lerValorSeguro(key, fallback) {
  try {
    const valor = localStorage.getItem(key);
    return valor === null ? fallback : valor;
  } catch (erro) {
    reportarFalhaArmazenamento('ler', key, erro);
    return fallback;
  }
}

/** Salva uma preferência simples e informa falhas sem interromper a interface. */
export function gravarValorSeguro(key, valor) {
  try {
    localStorage.setItem(key, String(valor));
    gravacoesPendentes.delete(key);
    return true;
  } catch (erro) {
    gravacoesPendentes.set(key, String(valor));
    reportarFalhaArmazenamento('salvar', key, erro);
    return false;
  }
}

const validarTarefaRotina = (tarefa, incluiConclusao) =>
  objetoValido(tarefa) &&
  (typeof tarefa.id === 'string' || typeof tarefa.id === 'number') &&
  typeof tarefa.materia === 'string' &&
  (tarefa.bloco === undefined || typeof tarefa.bloco === 'string') &&
  (tarefa.tempo === undefined || numeroFinito(tarefa.tempo)) &&
  (!incluiConclusao || typeof tarefa.concluido === 'boolean');

const validarRotinaSemanal = (valor, incluiConclusao = false) =>
  objetoValido(valor) && Object.values(valor).every((tarefas) =>
    Array.isArray(tarefas) && tarefas.every((tarefa) =>
      validarTarefaRotina(tarefa, incluiConclusao)
    )
  );

export const validarCronograma = (valor) =>
  objetoValido(valor) &&
  valor.versao === 2 &&
  validarRotinaSemanal(valor.rotinaSemanal) &&
  objetoValido(valor.conclusoesPorData) &&
  Object.entries(valor.conclusoesPorData).every(([data, tarefas]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    Array.isArray(tarefas) && tarefas.every((tarefa) => validarTarefaRotina(tarefa, false))
  ) &&
  Array.isArray(valor.historicoLegadoSemData) &&
  valor.historicoLegadoSemData.every((registro) =>
    objetoValido(registro) &&
    typeof registro.dia === 'string' &&
    validarTarefaRotina(registro, false)
  );

const validarCronogramaLegado = (valor) =>
  objetoValido(valor) && validarRotinaSemanal(valor, true);

export function migrarCronogramaLegado(valor) {
  const rotinaSemanal = Object.fromEntries(
    Object.entries(valor).map(([dia, tarefas]) => [
      dia,
      tarefas.map(({ concluido, ...tarefa }) => tarefa)
    ])
  );
  const historicoLegadoSemData = Object.entries(valor).flatMap(([dia, tarefas]) =>
    tarefas
      .filter((tarefa) => tarefa.concluido)
      .map(({ concluido, ...tarefa }) => ({ dia, ...tarefa }))
  );

  return {
    versao: 2,
    rotinaSemanal,
    conclusoesPorData: {},
    historicoLegadoSemData
  };
}

export function lerCronogramaSeguro(key, fallback) {
  const valor = lerJSONSeguro(key, null, (dado) =>
    validarCronograma(dado) || validarCronogramaLegado(dado)
  );

  if (valor === null) return fallback;
  return validarCronograma(valor) ? valor : migrarCronogramaLegado(valor);
}

export const validarQuestoes = (valor) =>
  Array.isArray(valor) && valor.every((registro) =>
    objetoValido(registro) &&
    (typeof registro.id === 'string' || typeof registro.id === 'number') &&
    typeof registro.materia === 'string' &&
    (registro.data === undefined || typeof registro.data === 'string') &&
    (registro.topico === undefined || typeof registro.topico === 'string') &&
    numeroFinito(registro.total) &&
    numeroFinito(registro.acertos)
  );

export const validarModelosSimulados = (valor) =>
  Array.isArray(valor) && valor.every((modelo) =>
    objetoValido(modelo) &&
    (typeof modelo.id === 'string' || typeof modelo.id === 'number') &&
    typeof modelo.nome === 'string' &&
    typeof modelo.banca === 'string' &&
    typeof modelo.temRedacao === 'boolean' &&
    Array.isArray(modelo.materias) && modelo.materias.length > 0 &&
    modelo.materias.every((materia) =>
      objetoValido(materia) &&
      typeof materia.nome === 'string' &&
      numeroFinito(materia.questoes)
    )
  );

export const validarHistoricoSimulados = (valor) =>
  Array.isArray(valor) && valor.every((registro) =>
    objetoValido(registro) &&
    (typeof registro.id === 'string' || typeof registro.id === 'number') &&
    typeof registro.nomeSimulado === 'string' &&
    typeof registro.data === 'string' &&
    (registro.aproveitamento === undefined || numeroFinito(registro.aproveitamento)) &&
    (registro.notaRedacao === undefined || registro.notaRedacao === null || numeroFinito(registro.notaRedacao)) &&
    numeroFinito(registro.totalQuestoes) &&
    numeroFinito(registro.totalAcertos) &&
    Array.isArray(registro.detalhesMaterias) &&
    registro.detalhesMaterias.every((materia) =>
      objetoValido(materia) &&
      typeof materia.materia === 'string' &&
      numeroFinito(materia.questoes) &&
      numeroFinito(materia.acertos)
    )
  );

export const validarRevisoes = (valor) =>
  Array.isArray(valor) && valor.every((revisao) =>
    objetoValido(revisao) &&
    (typeof revisao.id === 'string' || typeof revisao.id === 'number') &&
    typeof revisao.materia === 'string' &&
    typeof revisao.topico === 'string' &&
    (revisao.tipo === undefined || typeof revisao.tipo === 'string') &&
    (revisao.anotacao === undefined || typeof revisao.anotacao === 'string') &&
    (revisao.linkQuestao === undefined || typeof revisao.linkQuestao === 'string') &&
    (revisao.imagemUrl === undefined || typeof revisao.imagemUrl === 'string') &&
    dataIsoLocalValida(revisao.dataCriacao) &&
    dataIsoLocalValida(revisao.proximaRevisao) &&
    Array.isArray(revisao.historicoConclusoes) &&
    revisao.historicoConclusoes.every(dataIsoLocalValida)
  );

function preservarOriginal(key, conteudo) {
  try {
    const chaveBase = `${key}.recovery`;
    const chaveBackup = localStorage.getItem(chaveBase) === null
      ? chaveBase
      : `${chaveBase}.${Date.now()}`;
    localStorage.setItem(chaveBackup, conteudo);
    console.warn(`Dados inválidos em "${key}" foram preservados em "${chaveBackup}".`);
    return true;
  } catch (erro) {
    chavesSemCopiaDeRecuperacao.add(key);
    reportarFalhaArmazenamento('criar cópia de recuperação para', key, erro);
    return false;
  }
}

/** Lê e valida JSON sem remover o conteúdo inválido; tenta criar uma cópia de recuperação. */
export function lerJSONSeguro(key, fallback, validar = () => true) {
  let conteudo;

  try {
    conteudo = localStorage.getItem(key);
    if (conteudo === null) return fallback;

    const valor = JSON.parse(conteudo);
    if (validar(valor)) return valor;

    preservarOriginal(key, conteudo);
    return fallback;
  } catch (erro) {
    if (conteudo !== undefined && conteudo !== null) preservarOriginal(key, conteudo);
    reportarFalhaArmazenamento('ler', key, erro);
    return fallback;
  }
}

/** Grava JSON sem deixar falhas de armazenamento interromperem a interface. */
export function gravarJSONSeguro(key, valor) {
  if (chavesSemCopiaDeRecuperacao.has(key)) {
    reportarFalhaArmazenamento(
      'salvar',
      key,
      new Error('Gravação bloqueada para preservar o conteúdo original sem cópia de recuperação.')
    );
    return false;
  }

  try {
    localStorage.setItem(key, JSON.stringify(valor));
    gravacoesPendentes.delete(key);
    return true;
  } catch (erro) {
    gravacoesPendentes.set(key, valor);
    reportarFalhaArmazenamento('salvar', key, erro);
    return false;
  }
}
