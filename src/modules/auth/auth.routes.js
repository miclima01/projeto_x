import { Router } from 'express';
import authController from './auth.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { authValidators } from './auth.validator.js';

const router = Router();

// Rotas públicas (sem autenticação)
router.post(
  '/register',
  validate(authValidators.register),
  authController.register
);

router.post('/login', validate(authValidators.login), authController.login);

router.post(
  '/refresh',
  validate(authValidators.refresh),
  authController.refresh
);

router.post(
  '/request-password-reset',
  validate(authValidators.requestPasswordReset),
  authController.requestPasswordReset
);

// Rotas protegidas (requerem autenticação)
router.use(authMiddleware);

router.post('/logout', authController.logout);

router.get('/me', authController.getMe);

router.put(
  '/profile',
  validate(authValidators.updateProfile),
  authController.updateProfile
);

router.post(
  '/update-password',
  validate(authValidators.updatePassword),
  authController.updatePassword
);

export default router;
