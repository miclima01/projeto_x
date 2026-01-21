import dashboardService from './dashboard.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de dashboard
 */
class DashboardController {
  /**
   * GET /api/dashboard/summary
   * Obter resumo geral
   */
  getSummary = asyncHandler(async (req, res) => {
    const summary = await dashboardService.getSummary(req.user.id);

    res.json({
      success: true,
      data: summary,
    });
  });

  /**
   * GET /api/dashboard/charges-by-status
   * Obter cobranças por status
   */
  getChargesByStatus = asyncHandler(async (req, res) => {
    const data = await dashboardService.getChargesByStatus(req.user.id);

    res.json({
      success: true,
      data,
    });
  });

  /**
   * GET /api/dashboard/revenue-chart
   * Obter gráfico de receita
   */
  getRevenueChart = asyncHandler(async (req, res) => {
    const data = await dashboardService.getRevenueChart(req.user.id);

    res.json({
      success: true,
      data,
    });
  });

  /**
   * GET /api/dashboard/recent-charges
   * Obter cobranças recentes
   */
  getRecentCharges = asyncHandler(async (req, res) => {
    const data = await dashboardService.getRecentCharges(req.user.id);

    res.json({
      success: true,
      data,
    });
  });
}

export default new DashboardController();
