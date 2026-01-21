/**
 * Formata um valor em reais
 * @param {number} value - Valor numérico
 * @returns {string} - Valor formatado (ex: R$ 99,90)
 */
export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

/**
 * Formata uma data
 * @param {Date|string} date - Data
 * @param {string} format - Formato desejado ('short' | 'long' | 'iso')
 * @returns {string} - Data formatada
 */
export function formatDate(date, format = 'short') {
  const d = new Date(date);

  if (format === 'iso') {
    return d.toISOString();
  }

  if (format === 'long') {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(d);
  }

  // short (padrão): 20/04/2024
  return new Intl.DateTimeFormat('pt-BR').format(d);
}

/**
 * Formata um número de telefone
 * @param {string} phone - Número de telefone
 * @param {boolean} withCountryCode - Se deve incluir código do país
 * @returns {string} - Telefone formatado
 */
export function formatPhone(phone, withCountryCode = false) {
  if (!phone) return '';

  // Remove caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');

  // 5511999999999 -> (11) 99999-9999
  if (cleaned.length === 13) {
    const country = cleaned.substring(0, 2);
    const ddd = cleaned.substring(2, 4);
    const firstPart = cleaned.substring(4, 9);
    const secondPart = cleaned.substring(9, 13);

    if (withCountryCode) {
      return `+${country} (${ddd}) ${firstPart}-${secondPart}`;
    }
    return `(${ddd}) ${firstPart}-${secondPart}`;
  }

  // 11999999999 -> (11) 99999-9999
  if (cleaned.length === 11) {
    const ddd = cleaned.substring(0, 2);
    const firstPart = cleaned.substring(2, 7);
    const secondPart = cleaned.substring(7, 11);
    return `(${ddd}) ${firstPart}-${secondPart}`;
  }

  return phone;
}

/**
 * Remove formatação do telefone, retornando apenas números
 * @param {string} phone - Telefone formatado
 * @returns {string} - Telefone sem formatação
 */
export function unformatPhone(phone) {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

/**
 * Formata um CPF
 * @param {string} cpf - CPF
 * @returns {string} - CPF formatado (xxx.xxx.xxx-xx)
 */
export function formatCPF(cpf) {
  if (!cpf) return '';

  const cleaned = cpf.replace(/\D/g, '');

  if (cleaned.length !== 11) return cpf;

  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/**
 * Remove formatação do CPF
 * @param {string} cpf - CPF formatado
 * @returns {string} - CPF sem formatação
 */
export function unformatCPF(cpf) {
  if (!cpf) return '';
  return cpf.replace(/\D/g, '');
}
