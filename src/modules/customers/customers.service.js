import { supabaseAdmin, createAuthenticatedClient } from '../../config/supabase.js';
import { PAGINATION } from '../../config/constants.js';
import {
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../../utils/errors.js';
import { normalizePhone, validatePhone } from '../../utils/phone.js';
import { validateCPF, normalizeCPF } from '../../utils/cpf.js';

/**
 * Serviço de clientes
 */
class CustomersService {
  /**
   * Listar clientes do usuário
   */
  async list(userId, { page = 1, limit = 20, search = '' }) {
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('customers')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Busca por nome ou telefone
    if (search) {
      query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new ValidationError('Failed to fetch customers');
    }

    return {
      data,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  /**
   * Obter detalhes de um cliente
   */
  async getById(userId, customerId) {
    const { data, error } = await supabaseAdmin
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundError('Customer not found');
    }

    return data;
  }

  /**
   * Criar novo cliente
   */
  async create(userId, { name, phone, email, cpf }) {
    // Validar telefone
    if (!validatePhone(phone)) {
      throw new ValidationError('Invalid phone number');
    }

    // Normalizar telefone
    const normalizedPhone = normalizePhone(phone);

    // Validar CPF se fornecido
    let normalizedCPF = null;
    if (cpf) {
      if (!validateCPF(cpf)) {
        throw new ValidationError('Invalid CPF');
      }
      normalizedCPF = normalizeCPF(cpf);
    }

    // Verificar se já existe cliente com mesmo telefone
    const { data: existing } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('user_id', userId)
      .eq('phone', normalizedPhone)
      .single();

    if (existing) {
      throw new ConflictError('Customer with this phone already exists');
    }

    // Criar cliente
    const { data, error } = await supabaseAdmin
      .from('customers')
      .insert({
        user_id: userId,
        name,
        phone: normalizedPhone,
        email: email || null,
        cpf: normalizedCPF,
      })
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to create customer');
    }

    return data;
  }

  /**
   * Atualizar cliente
   */
  async update(userId, customerId, { name, phone, email, cpf }) {
    // Verificar se o cliente existe e pertence ao usuário
    await this.getById(userId, customerId);

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email || null;

    // Atualizar telefone se fornecido
    if (phone !== undefined) {
      if (!validatePhone(phone)) {
        throw new ValidationError('Invalid phone number');
      }
      const normalizedPhone = normalizePhone(phone);

      // Verificar se já existe outro cliente com esse telefone
      const { data: existing } = await supabaseAdmin
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .eq('phone', normalizedPhone)
        .neq('id', customerId)
        .single();

      if (existing) {
        throw new ConflictError('Another customer with this phone already exists');
      }

      updateData.phone = normalizedPhone;
    }

    // Atualizar CPF se fornecido
    if (cpf !== undefined) {
      if (cpf && !validateCPF(cpf)) {
        throw new ValidationError('Invalid CPF');
      }
      updateData.cpf = cpf ? normalizeCPF(cpf) : null;
    }

    const { data, error } = await supabaseAdmin
      .from('customers')
      .update(updateData)
      .eq('id', customerId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to update customer');
    }

    return data;
  }

  /**
   * Deletar cliente
   */
  async delete(userId, customerId) {
    // Verificar se o cliente existe e pertence ao usuário
    await this.getById(userId, customerId);

    // Verificar se há cobranças associadas
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('id')
      .eq('customer_id', customerId)
      .limit(1);

    if (charges && charges.length > 0) {
      throw new ValidationError(
        'Cannot delete customer with associated charges'
      );
    }

    const { error } = await supabaseAdmin
      .from('customers')
      .delete()
      .eq('id', customerId)
      .eq('user_id', userId);

    if (error) {
      throw new ValidationError('Failed to delete customer');
    }

    return { success: true };
  }
}

export default new CustomersService();
