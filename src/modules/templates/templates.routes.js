import { Router } from 'express';
import templatesController from './templates.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { templatesValidators } from './templates.validator.js';

const router = Router();

// Todas as rotas de templates requerem autenticação
router.use(authMiddleware);

// Listar variáveis disponíveis (deve vir antes das rotas com :id)
router.get('/variables', templatesController.getVariables);

// Listar templates
router.get(
  '/',
  validate(templatesValidators.list, 'query'),
  templatesController.list
);

// Obter detalhes de um template
router.get('/:id', templatesController.getById);

// Preview do template
router.get('/:id/preview', templatesController.preview);

// Criar novo template
router.post(
  '/',
  validate(templatesValidators.create),
  templatesController.create
);

// Atualizar template
router.put(
  '/:id',
  validate(templatesValidators.update),
  templatesController.update
);

// Deletar template
router.delete('/:id', templatesController.delete);

export default router;
