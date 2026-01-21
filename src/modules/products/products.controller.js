import productsService from './products.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de produtos
 */
class ProductsController {
  /**
   * GET /api/products
   * Listar produtos
   */
  list = asyncHandler(async (req, res) => {
    const { page, limit, search, activeOnly } = req.query;

    const result = await productsService.list(req.user.id, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      search: search || '',
      activeOnly: activeOnly === 'true',
    });

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  });

  /**
   * GET /api/products/:id
   * Obter detalhes de um produto
   */
  getById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const product = await productsService.getById(req.user.id, id);

    res.json({
      success: true,
      data: product,
    });
  });

  /**
   * POST /api/products
   * Criar novo produto
   */
  create = asyncHandler(async (req, res) => {
    const { name, description, price, imageUrl } = req.body;

    const product = await productsService.create(req.user.id, {
      name,
      description,
      price,
      imageUrl,
    });

    res.status(201).json({
      success: true,
      data: product,
      message: 'Product created successfully',
    });
  });

  /**
   * PUT /api/products/:id
   * Atualizar produto
   */
  update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, description, price, imageUrl, active } = req.body;

    const product = await productsService.update(req.user.id, id, {
      name,
      description,
      price,
      imageUrl,
      active,
    });

    res.json({
      success: true,
      data: product,
      message: 'Product updated successfully',
    });
  });

  /**
   * DELETE /api/products/:id
   * Deletar produto
   */
  delete = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await productsService.delete(req.user.id, id);

    res.json({
      success: true,
      message: result.softDeleted
        ? 'Product deactivated (has associated charges)'
        : 'Product deleted successfully',
      softDeleted: result.softDeleted,
    });
  });

  /**
   * POST /api/products/upload
   * Upload de imagem
   */
  uploadImage = asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file provided' },
      });
    }

    const result = await productsService.uploadImage(req.user.id, req.file);

    res.json({
      success: true,
      data: result,
      message: 'Image uploaded successfully',
    });
  });
}

export default new ProductsController();
