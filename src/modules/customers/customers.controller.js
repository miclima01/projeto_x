import customersService from './customers.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de clientes
 */
class CustomersController {
  /**
   * GET /api/customers
   * Listar clientes
   */
  list = asyncHandler(async (req, res) => {
    const { page, limit, search } = req.query;

    const result = await customersService.list(req.user.id, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      search: search || '',
    });

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  });

  /**
   * GET /api/customers/:id
   * Obter detalhes de um cliente
   */
  getById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const customer = await customersService.getById(req.user.id, id);

    res.json({
      success: true,
      data: customer,
    });
  });

  /**
   * POST /api/customers
   * Criar novo cliente
   */
  create = asyncHandler(async (req, res) => {
    const { name, phone, email, cpf } = req.body;

    const customer = await customersService.create(req.user.id, {
      name,
      phone,
      email,
      cpf,
    });

    res.status(201).json({
      success: true,
      data: customer,
      message: 'Customer created successfully',
    });
  });

  /**
   * PUT /api/customers/:id
   * Atualizar cliente
   */
  update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, phone, email, cpf } = req.body;

    const customer = await customersService.update(req.user.id, id, {
      name,
      phone,
      email,
      cpf,
    });

    res.json({
      success: true,
      data: customer,
      message: 'Customer updated successfully',
    });
  });

  /**
   * DELETE /api/customers/:id
   * Deletar cliente
   */
  delete = asyncHandler(async (req, res) => {
    const { id } = req.params;

    await customersService.delete(req.user.id, id);

    res.json({
      success: true,
      message: 'Customer deleted successfully',
    });
  });
}

export default new CustomersController();
