/**
 * Valida um número de telefone brasileiro
 * @param {string} phone - Número de telefone
 * @returns {boolean} - True se válido
 */
export function validatePhone(phone) {
  if (!phone) return false;

  // Remove caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');

  // Deve ter 10 ou 11 dígitos (com DDD) ou 12-13 (com código do país)
  if (cleaned.length < 10 || cleaned.length > 13) {
    return false;
  }

  // Se tem 13 dígitos, deve começar com 55 (Brasil)
  if (cleaned.length === 13 && !cleaned.startsWith('55')) {
    return false;
  }

  return true;
}

/**
 * Normaliza um telefone para o formato internacional (5511999999999)
 * @param {string} phone - Número de telefone
 * @returns {string} - Telefone normalizado
 */
export function normalizePhone(phone) {
  if (!phone) return '';

  // Remove caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');

  // Se já tem 13 dígitos e começa com 55, retorna como está
  if (cleaned.length === 13 && cleaned.startsWith('55')) {
    return cleaned;
  }

  // Se tem 11 dígitos (DDD + número), adiciona o código do Brasil (55)
  if (cleaned.length === 11) {
    return `55${cleaned}`;
  }

  // Se tem 12 dígitos e não começa com 55, adiciona 55
  if (cleaned.length === 12) {
    return `55${cleaned}`;
  }

  // Se tem 10 dígitos (DDD + número sem 9), adiciona 55 e 9
  if (cleaned.length === 10) {
    const ddd = cleaned.substring(0, 2);
    const number = cleaned.substring(2);
    return `55${ddd}9${number}`;
  }

  return cleaned;
}

/**
 * Extrai o DDD de um telefone
 * @param {string} phone - Número de telefone
 * @returns {string} - DDD
 */
export function extractDDD(phone) {
  const cleaned = phone.replace(/\D/g, '');

  if (cleaned.length === 13) {
    return cleaned.substring(2, 4);
  }

  if (cleaned.length === 11 || cleaned.length === 10) {
    return cleaned.substring(0, 2);
  }

  return '';
}
