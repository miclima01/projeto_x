import chargesService from './charges.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de cobranças
 */
class ChargesController {
  /**
   * GET /api/charges
   * Listar cobranças
   */
  list = asyncHandler(async (req, res) => {
    const { page, limit, status, chargeType } = req.query;

    const result = await chargesService.list(req.user.id, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      status: status || null,
      chargeType: chargeType || null,
    });

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  });

  /**
   * GET /api/charges/:id
   * Obter detalhes de uma cobrança
   */
  getById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const charge = await chargesService.getById(req.user.id, id);

    res.json({
      success: true,
      data: charge,
    });
  });

  /**
   * POST /api/charges
   * Criar nova cobrança
   */
  create = asyncHandler(async (req, res) => {
    const chargeData = req.body;

    const charge = await chargesService.create(req.user.id, chargeData);

    res.status(201).json({
      success: true,
      data: charge,
      message: 'Charge created successfully',
    });
  });

  /**
   * POST /api/charges/:id/resend
   * Reenviar cobrança
   */
  resend = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const charge = await chargesService.resend(req.user.id, id);

    res.json({
      success: true,
      data: charge,
      message: 'Charge resent successfully',
    });
  });

  /**
   * DELETE /api/charges/:id
   * Cancelar cobrança
   */
  cancel = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const charge = await chargesService.cancel(req.user.id, id);

    res.json({
      success: true,
      data: charge,
      message: 'Charge cancelled successfully',
    });
  });
}

export default new ChargesController();
