import { Router } from 'express';
import customersController from './customers.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { customersValidators } from './customers.validator.js';
import { commonSchemas } from '../../middlewares/validation.middleware.js';

const router = Router();

// Todas as rotas de clientes requerem autenticação
router.use(authMiddleware);

// Listar clientes
router.get(
  '/',
  validate(customersValidators.list, 'query'),
  customersController.list
);

// Obter detalhes de um cliente
router.get('/:id', customersController.getById);

// Criar novo cliente
router.post(
  '/',
  validate(customersValidators.create),
  customersController.create
);

// Atualizar cliente
router.put(
  '/:id',
  validate(customersValidators.update),
  customersController.update
);

// Deletar cliente
router.delete('/:id', customersController.delete);

export default router;
