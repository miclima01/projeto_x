import Joi from 'joi';

/**
 * Validadores para clientes
 */
export const customersValidators = {
  // Listar (query params)
  list: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().max(100).optional().allow(''),
  }),

  // Criar
  create: Joi.object({
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
      'any.required': 'Name is required',
    }),
    phone: Joi.string()
      .pattern(/^[0-9]{10,13}$/)
      .required()
      .messages({
        'string.pattern.base':
          'Invalid phone number (must be 10-13 digits)',
        'any.required': 'Phone is required',
      }),
    email: Joi.string().email().optional().allow('').messages({
      'string.email': 'Invalid email format',
    }),
    cpf: Joi.string()
      .pattern(/^[0-9]{11}$/)
      .optional()
      .allow('')
      .messages({
        'string.pattern.base': 'Invalid CPF format (must be 11 digits)',
      }),
  }),

  // Atualizar
  update: Joi.object({
    name: Joi.string().min(2).max(100).optional().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
    }),
    phone: Joi.string()
      .pattern(/^[0-9]{10,13}$/)
      .optional()
      .messages({
        'string.pattern.base':
          'Invalid phone number (must be 10-13 digits)',
      }),
    email: Joi.string().email().optional().allow('').messages({
      'string.email': 'Invalid email format',
    }),
    cpf: Joi.string()
      .pattern(/^[0-9]{11}$/)
      .optional()
      .allow('')
      .messages({
        'string.pattern.base': 'Invalid CPF format (must be 11 digits)',
      }),
  }),
};
