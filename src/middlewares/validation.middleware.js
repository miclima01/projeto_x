import Joi from 'joi';
import { ValidationError } from '../utils/errors.js';

/**
 * Middleware de validação usando Joi
 * @param {Object} schema - Schema de validação Joi
 * @param {string} source - Fonte dos dados ('body', 'query', 'params')
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const data = req[source];

    const { error, value } = schema.validate(data, {
      abortEarly: false, // Retorna todos os erros
      stripUnknown: true, // Remove campos não especificados no schema
    });

    if (error) {
      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(', ');
      return next(new ValidationError(errorMessage));
    }

    // Substitui os dados validados
    req[source] = value;
    next();
  };
}

/**
 * Schemas de validação comuns
 */
export const commonSchemas = {
  // UUID
  uuid: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.guid': 'Invalid UUID format',
      'any.required': 'UUID is required',
    }),

  // Paginação
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),

  // Telefone
  phone: Joi.string()
    .pattern(/^[0-9]{10,13}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid phone number format',
      'any.required': 'Phone is required',
    }),

  // Email
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Invalid email format',
      'any.required': 'Email is required',
    }),

  // CPF
  cpf: Joi.string()
    .pattern(/^[0-9]{11}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid CPF format (must be 11 digits)',
    }),

  // Data
  date: Joi.date().iso().messages({
    'date.format': 'Invalid date format (must be ISO 8601)',
  }),
};
