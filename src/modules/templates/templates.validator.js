import Joi from 'joi';
import { TEMPLATE_STATUS } from '../../config/constants.js';

/**
 * Validadores para templates
 */
export const templatesValidators = {
  // Listar (query params)
  list: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    status: Joi.string()
      .valid(...Object.values(TEMPLATE_STATUS))
      .optional(),
  }),

  // Criar
  create: Joi.object({
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
      'any.required': 'Name is required',
    }),
    templateName: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Template name must be at least 2 characters long',
      'string.max': 'Template name must not exceed 100 characters',
      'any.required': 'Template name is required',
    }),
    headerImageUrl: Joi.string().uri().required().messages({
      'string.uri': 'Invalid header image URL format',
      'any.required': 'Header image URL is required',
    }),
    bodyText: Joi.string().min(10).max(1000).required().messages({
      'string.min': 'Body text must be at least 10 characters long',
      'string.max': 'Body text must not exceed 1000 characters',
      'any.required': 'Body text is required',
    }),
    variables: Joi.array().items(Joi.string()).optional(),
    footerText: Joi.string().max(60).optional().allow('').messages({
      'string.max': 'Footer text must not exceed 60 characters',
    }),
  }),

  // Atualizar
  update: Joi.object({
    name: Joi.string().min(2).max(100).optional().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name must not exceed 100 characters',
    }),
    templateName: Joi.string().min(2).max(100).optional().messages({
      'string.min': 'Template name must be at least 2 characters long',
      'string.max': 'Template name must not exceed 100 characters',
    }),
    headerImageUrl: Joi.string().uri().optional().messages({
      'string.uri': 'Invalid header image URL format',
    }),
    bodyText: Joi.string().min(10).max(1000).optional().messages({
      'string.min': 'Body text must be at least 10 characters long',
      'string.max': 'Body text must not exceed 1000 characters',
    }),
    variables: Joi.array().items(Joi.string()).optional(),
    footerText: Joi.string().max(60).optional().allow('').messages({
      'string.max': 'Footer text must not exceed 60 characters',
    }),
    status: Joi.string()
      .valid(...Object.values(TEMPLATE_STATUS))
      .optional(),
  }),
};
