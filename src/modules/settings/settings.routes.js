import { Router } from 'express';
import settingsController from './settings.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { settingsValidators } from './settings.validator.js';

const router = Router();

// Todas as rotas de configurações requerem autenticação
router.use(authMiddleware);

// Obter configurações
router.get('/', settingsController.get);

// Atualizar configurações
router.put(
  '/',
  validate(settingsValidators.update),
  settingsController.update
);

// Testar WhatsApp
router.post('/test-whatsapp', settingsController.testWhatsApp);

// Testar Mercado Pago
router.post('/test-mercadopago', settingsController.testMercadoPago);

export default router;
