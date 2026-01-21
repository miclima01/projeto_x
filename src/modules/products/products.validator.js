import Joi from 'joi';

/**
 * Validadores para produtos
 */
export const productsValidators = {
  // Listar (query params)
  list: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().max(100).optional().allow(''),
    activeOnly: Joi.string().valid('true', 'false').optional(),
  }),

  // Criar
  create: Joi.object({
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
      'any.required': 'Name is required',
    }),
    description: Joi.string().max(500).optional().allow('').messages({
      'string.max': 'Description must not exceed 500 characters',
    }),
    price: Joi.number().positive().precision(2).required().messages({
      'number.positive': 'Price must be a positive number',
      'any.required': 'Price is required',
    }),
    imageUrl: Joi.string().uri().optional().allow('').messages({
      'string.uri': 'Invalid image URL format',
    }),
  }),

  // Atualizar
  update: Joi.object({
    name: Joi.string().min(2).max(100).optional().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
    }),
    description: Joi.string().max(500).optional().allow('').messages({
      'string.max': 'Description must not exceed 500 characters',
    }),
    price: Joi.number().positive().precision(2).optional().messages({
      'number.positive': 'Price must be a positive number',
    }),
    imageUrl: Joi.string().uri().optional().allow('').messages({
      'string.uri': 'Invalid image URL format',
    }),
    active: Joi.boolean().optional(),
  }),
};
