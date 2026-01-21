import Joi from 'joi';
import { CHARGE_STATUS, CHARGE_TYPE, PAYMENT_METHOD } from '../../config/constants.js';

/**
 * Validadores para cobranças
 */
export const chargesValidators = {
  // Listar (query params)
  list: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    status: Joi.string()
      .valid(...Object.values(CHARGE_STATUS))
      .optional(),
    chargeType: Joi.string()
      .valid(...Object.values(CHARGE_TYPE))
      .optional(),
  }),

  // Criar
  create: Joi.object({
    customerId: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid customer ID',
      'any.required': 'Customer ID is required',
    }),
    productId: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid product ID',
      'any.required': 'Product ID is required',
    }),
    messageTemplateId: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid template ID',
      'any.required': 'Template ID is required',
    }),
    paymentMethod: Joi.string()
      .valid(...Object.values(PAYMENT_METHOD))
      .required()
      .messages({
        'any.only': 'Invalid payment method',
        'any.required': 'Payment method is required',
      }),
    chargeType: Joi.string()
      .valid(...Object.values(CHARGE_TYPE))
      .required()
      .messages({
        'any.only': 'Invalid charge type',
        'any.required': 'Charge type is required',
      }),
    scheduledDate: Joi.when('chargeType', {
      is: CHARGE_TYPE.SCHEDULED,
      then: Joi.date().iso().required().messages({
        'date.format': 'Invalid scheduled date format',
        'any.required': 'Scheduled date is required for scheduled charges',
      }),
      otherwise: Joi.optional(),
    }),
    isRecurring: Joi.boolean().optional().default(false),
    recurringDay: Joi.when('isRecurring', {
      is: true,
      then: Joi.number().integer().min(1).max(28).required().messages({
        'number.min': 'Recurring day must be between 1 and 28',
        'number.max': 'Recurring day must be between 1 and 28',
        'any.required': 'Recurring day is required for recurring charges',
      }),
      otherwise: Joi.optional(),
    }),
    recurringTime: Joi.when('isRecurring', {
      is: true,
      then: Joi.string()
        .pattern(/^([01][0-9]|2[0-3]):[0-5][0-9]$/)
        .required()
        .messages({
          'string.pattern.base': 'Invalid time format (must be HH:MM)',
          'any.required': 'Recurring time is required for recurring charges',
        }),
      otherwise: Joi.optional(),
    }),
  }),
};
