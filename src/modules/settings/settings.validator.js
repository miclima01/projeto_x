import Joi from 'joi';

/**
 * Validadores para configurações
 */
export const settingsValidators = {
  // Atualizar
  update: Joi.object({
    whatsapp: Joi.object({
      phoneId: Joi.string().optional().allow(''),
      wabaId: Joi.string().optional().allow(''),
      token: Joi.string().optional().allow(''),
    }).optional(),
    mercadoPago: Joi.object({
      accessToken: Joi.string().optional().allow(''),
      publicKey: Joi.string().optional().allow(''),
    }).optional(),
  }),
};
