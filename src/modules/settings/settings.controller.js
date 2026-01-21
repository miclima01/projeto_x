import settingsService from './settings.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de configurações
 */
class SettingsController {
  /**
   * GET /api/settings
   * Obter configurações
   */
  get = asyncHandler(async (req, res) => {
    const settings = await settingsService.get(req.user.id);

    res.json({
      success: true,
      data: settings,
    });
  });

  /**
   * PUT /api/settings
   * Atualizar configurações
   */
  update = asyncHandler(async (req, res) => {
    const { whatsapp, mercadoPago } = req.body;

    const settings = await settingsService.update(req.user.id, {
      whatsapp,
      mercadoPago,
    });

    res.json({
      success: true,
      data: settings,
      message: 'Settings updated successfully',
    });
  });

  /**
   * POST /api/settings/test-whatsapp
   * Testar conexão WhatsApp
   */
  testWhatsApp = asyncHandler(async (req, res) => {
    const result = await settingsService.testWhatsApp(req.user.id);

    res.json({
      success: true,
      message: result.message,
      data: result.data,
    });
  });

  /**
   * POST /api/settings/test-mercadopago
   * Testar conexão Mercado Pago
   */
  testMercadoPago = asyncHandler(async (req, res) => {
    const result = await settingsService.testMercadoPago(req.user.id);

    res.json({
      success: true,
      message: result.message,
      data: result.data,
    });
  });
}

export default new SettingsController();
