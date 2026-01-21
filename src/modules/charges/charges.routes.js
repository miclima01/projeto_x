import { Router } from 'express';
import chargesController from './charges.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { chargesValidators } from './charges.validator.js';

const router = Router();

// Todas as rotas de cobranças requerem autenticação
router.use(authMiddleware);

// Listar cobranças
router.get(
  '/',
  validate(chargesValidators.list, 'query'),
  chargesController.list
);

// Obter detalhes de uma cobrança
router.get('/:id', chargesController.getById);

// Criar nova cobrança
router.post(
  '/',
  validate(chargesValidators.create),
  chargesController.create
);

// Reenviar cobrança
router.post('/:id/resend', chargesController.resend);

// Cancelar cobrança
router.delete('/:id', chargesController.cancel);

export default router;
