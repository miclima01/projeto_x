import templatesService from './templates.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de templates
 */
class TemplatesController {
  /**
   * GET /api/templates
   * Listar templates
   */
  list = asyncHandler(async (req, res) => {
    const { page, limit, status } = req.query;

    const result = await templatesService.list(req.user.id, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      status: status || null,
    });

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  });

  /**
   * GET /api/templates/:id
   * Obter detalhes de um template
   */
  getById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const template = await templatesService.getById(req.user.id, id);

    res.json({
      success: true,
      data: template,
    });
  });

  /**
   * POST /api/templates
   * Criar novo template
   */
  create = asyncHandler(async (req, res) => {
    const { name, templateName, headerImageUrl, bodyText, variables, footerText } =
      req.body;

    const template = await templatesService.create(req.user.id, {
      name,
      templateName,
      headerImageUrl,
      bodyText,
      variables,
      footerText,
    });

    res.status(201).json({
      success: true,
      data: template,
      message: 'Template created successfully',
    });
  });

  /**
   * PUT /api/templates/:id
   * Atualizar template
   */
  update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const {
      name,
      templateName,
      headerImageUrl,
      bodyText,
      variables,
      footerText,
      status,
    } = req.body;

    const template = await templatesService.update(req.user.id, id, {
      name,
      templateName,
      headerImageUrl,
      bodyText,
      variables,
      footerText,
      status,
    });

    res.json({
      success: true,
      data: template,
      message: 'Template updated successfully',
    });
  });

  /**
   * DELETE /api/templates/:id
   * Deletar template
   */
  delete = asyncHandler(async (req, res) => {
    const { id } = req.params;

    await templatesService.delete(req.user.id, id);

    res.json({
      success: true,
      message: 'Template deleted successfully',
    });
  });

  /**
   * GET /api/templates/:id/preview
   * Gerar preview do template
   */
  preview = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const preview = await templatesService.generatePreview(req.user.id, id);

    res.json({
      success: true,
      data: preview,
    });
  });

  /**
   * GET /api/templates/variables
   * Listar variáveis disponíveis
   */
  getVariables = asyncHandler(async (req, res) => {
    const variables = templatesService.getSystemVariables();

    res.json({
      success: true,
      data: variables,
    });
  });
}

export default new TemplatesController();
