import CryptoJS from 'crypto-js';
import { config } from '../config/env.js';

/**
 * Criptografa um texto usando AES
 * @param {string} text - Texto a ser criptografado
 * @returns {string} - Texto criptografado
 */
export function encrypt(text) {
  if (!text) return null;

  try {
    const encrypted = CryptoJS.AES.encrypt(
      text,
      config.encryption.key
    ).toString();
    return encrypted;
  } catch (error) {
    console.error('Error encrypting text:', error);
    throw new Error('Encryption failed');
  }
}

/**
 * Descriptografa um texto usando AES
 * @param {string} encryptedText - Texto criptografado
 * @returns {string} - Texto descriptografado
 */
export function decrypt(encryptedText) {
  if (!encryptedText) return null;

  try {
    const decrypted = CryptoJS.AES.decrypt(
      encryptedText,
      config.encryption.key
    );
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Error decrypting text:', error);
    throw new Error('Decryption failed');
  }
}
