/** Retorna uma data no formato YYYY-MM-DD usando o fuso local do navegador. */
export function formatarDataLocal(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${ano}-${mes}-${dia}`;
}

/** Confirma que uma string YYYY-MM-DD representa uma data real no calendário local. */
export function dataIsoLocalValida(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

  const [ano, mes, dia] = valor.split('-').map(Number);
  const data = new Date(0);
  data.setFullYear(ano, mes - 1, dia);
  data.setHours(0, 0, 0, 0);
  return formatarDataLocal(data) === valor;
}

/** Soma dias no calendário local e retorna YYYY-MM-DD, inclusive em viradas de mês/ano. */
export function somarDiasNaDataLocal(data, quantidadeDias) {
  const resultado = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate() + quantidadeDias
  );

  return formatarDataLocal(resultado);
}
