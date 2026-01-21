import { supabaseAdmin } from '../../config/supabase.js';
import { PAGINATION } from '../../config/constants.js';
import {
  NotFoundError,
  ValidationError,
} from '../../utils/errors.js';

/**
 * Serviço de produtos
 */
class ProductsService {
  /**
   * Listar produtos do usuário
   */
  async list(userId, { page = 1, limit = 20, search = '', activeOnly = false }) {
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('products')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Filtrar por ativos apenas
    if (activeOnly) {
      query = query.eq('active', true);
    }

    // Busca por nome ou descrição
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new ValidationError('Failed to fetch products');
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
   * Obter detalhes de um produto
   */
  async getById(userId, productId) {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundError('Product not found');
    }

    return data;
  }

  /**
   * Criar novo produto
   */
  async create(userId, { name, description, price, imageUrl }) {
    // Validar preço
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      throw new ValidationError('Invalid price');
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .insert({
        user_id: userId,
        name,
        description: description || null,
        price: parsedPrice,
        image_url: imageUrl || null,
        active: true,
      })
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to create product');
    }

    return data;
  }

  /**
   * Atualizar produto
   */
  async update(userId, productId, { name, description, price, imageUrl, active }) {
    // Verificar se o produto existe e pertence ao usuário
    await this.getById(userId, productId);

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description || null;
    if (imageUrl !== undefined) updateData.image_url = imageUrl || null;
    if (active !== undefined) updateData.active = active;

    if (price !== undefined) {
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        throw new ValidationError('Invalid price');
      }
      updateData.price = parsedPrice;
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to update product');
    }

    return data;
  }

  /**
   * Deletar produto (soft delete)
   */
  async delete(userId, productId) {
    // Verificar se o produto existe e pertence ao usuário
    await this.getById(userId, productId);

    // Verificar se há cobranças associadas
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('id')
      .eq('product_id', productId)
      .limit(1);

    if (charges && charges.length > 0) {
      // Soft delete - apenas marca como inativo
      const { error } = await supabaseAdmin
        .from('products')
        .update({ active: false })
        .eq('id', productId)
        .eq('user_id', userId);

      if (error) {
        throw new ValidationError('Failed to deactivate product');
      }

      return { success: true, softDeleted: true };
    }

    // Hard delete - remove completamente
    const { error } = await supabaseAdmin
      .from('products')
      .delete()
      .eq('id', productId)
      .eq('user_id', userId);

    if (error) {
      throw new ValidationError('Failed to delete product');
    }

    return { success: true, softDeleted: false };
  }

  /**
   * Upload de imagem para o Supabase Storage
   */
  async uploadImage(userId, file) {
    const fileExt = file.originalname.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    const { data, error } = await supabaseAdmin.storage
      .from('products')
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new ValidationError('Failed to upload image');
    }

    // Obter URL pública
    const {
      data: { publicUrl },
    } = supabaseAdmin.storage.from('products').getPublicUrl(fileName);

    return { url: publicUrl, path: fileName };
  }

  /**
   * Deletar imagem do Supabase Storage
   */
  async deleteImage(userId, imagePath) {
    // Verificar se o path pertence ao usuário
    if (!imagePath.startsWith(`${userId}/`)) {
      throw new ValidationError('Unauthorized image deletion');
    }

    const { error } = await supabaseAdmin.storage
      .from('products')
      .remove([imagePath]);

    if (error) {
      console.error('Failed to delete image:', error);
      // Não lança erro, apenas loga
    }

    return { success: true };
  }
}

export default new ProductsService();
