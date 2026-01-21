import { Router } from 'express';
import dashboardController from './dashboard.controller.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';

const router = Router();

// Todas as rotas de dashboard requerem autenticação
router.use(authMiddleware);

// Resumo geral
router.get('/summary', dashboardController.getSummary);

// Cobranças por status
router.get('/charges-by-status', dashboardController.getChargesByStatus);

// Gráfico de receita
router.get('/revenue-chart', dashboardController.getRevenueChart);

// Cobranças recentes
router.get('/recent-charges', dashboardController.getRecentCharges);

export default router;
