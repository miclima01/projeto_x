import { supabaseAdmin } from '../../config/supabase.js';
import { SYSTEM_VARIABLES, TEMPLATE_STATUS } from '../../config/constants.js';
import {
  NotFoundError,
  ValidationError,
} from '../../utils/errors.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

/**
 * Serviço de templates de mensagem
 */
class TemplatesService {
  /**
   * Listar templates do usuário
   */
  async list(userId, { page = 1, limit = 20, status = null }) {
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('message_templates')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Filtrar por status
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new ValidationError('Failed to fetch templates');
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
   * Obter detalhes de um template
   */
  async getById(userId, templateId) {
    const { data, error } = await supabaseAdmin
      .from('message_templates')
      .select('*')
      .eq('id', templateId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundError('Template not found');
    }

    return data;
  }

  /**
   * Criar novo template
   */
  async create(
    userId,
    { name, templateName, headerImageUrl, bodyText, variables, footerText }
  ) {
    // Validar variáveis usadas no bodyText
    const usedVariables = this.extractVariables(bodyText);
    const invalidVariables = usedVariables.filter(
      (v) => !SYSTEM_VARIABLES[v]
    );

    if (invalidVariables.length > 0) {
      throw new ValidationError(
        `Invalid variables: ${invalidVariables.join(', ')}`
      );
    }

    // Converter templateName para snake_case
    const normalizedTemplateName = templateName
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '');

    const { data, error } = await supabaseAdmin
      .from('message_templates')
      .insert({
        user_id: userId,
        name,
        template_name: normalizedTemplateName,
        header_image_url: headerImageUrl,
        body_text: bodyText,
        variables: variables || usedVariables,
        footer_text: footerText || null,
        status: TEMPLATE_STATUS.DRAFT,
      })
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to create template');
    }

    return data;
  }

  /**
   * Atualizar template
   */
  async update(
    userId,
    templateId,
    { name, templateName, headerImageUrl, bodyText, variables, footerText, status }
  ) {
    // Verificar se o template existe e pertence ao usuário
    await this.getById(userId, templateId);

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (headerImageUrl !== undefined)
      updateData.header_image_url = headerImageUrl;
    if (footerText !== undefined) updateData.footer_text = footerText || null;
    if (status !== undefined) updateData.status = status;

    if (templateName !== undefined) {
      const normalizedTemplateName = templateName
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
      updateData.template_name = normalizedTemplateName;
    }

    if (bodyText !== undefined) {
      // Validar variáveis
      const usedVariables = this.extractVariables(bodyText);
      const invalidVariables = usedVariables.filter(
        (v) => !SYSTEM_VARIABLES[v]
      );

      if (invalidVariables.length > 0) {
        throw new ValidationError(
          `Invalid variables: ${invalidVariables.join(', ')}`
        );
      }

      updateData.body_text = bodyText;
      updateData.variables = variables || usedVariables;
    }

    const { data, error } = await supabaseAdmin
      .from('message_templates')
      .update(updateData)
      .eq('id', templateId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to update template');
    }

    return data;
  }

  /**
   * Deletar template
   */
  async delete(userId, templateId) {
    // Verificar se o template existe e pertence ao usuário
    await this.getById(userId, templateId);

    // Verificar se há cobranças associadas
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('id')
      .eq('message_template_id', templateId)
      .limit(1);

    if (charges && charges.length > 0) {
      throw new ValidationError(
        'Cannot delete template with associated charges'
      );
    }

    const { error } = await supabaseAdmin
      .from('message_templates')
      .delete()
      .eq('id', templateId)
      .eq('user_id', userId);

    if (error) {
      throw new ValidationError('Failed to delete template');
    }

    return { success: true };
  }

  /**
   * Gerar preview do template com dados de exemplo
   */
  async generatePreview(userId, templateId) {
    const template = await this.getById(userId, templateId);

    // Dados de exemplo
    const sampleData = {
      '{{name}}': 'João Silva',
      '{{product_name}}': 'Plano Premium',
      '{{product_price}}': formatCurrency(149.9),
      '{{product_description}}': 'Acesso ilimitado por 30 dias',
      '{{company_name}}': 'Minha Empresa',
      '{{due_date}}': formatDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
    };

    // Substituir variáveis no body
    let previewText = template.body_text;
    Object.entries(sampleData).forEach(([variable, value]) => {
      previewText = previewText.replace(new RegExp(variable, 'g'), value);
    });

    return {
      header: {
        imageUrl: template.header_image_url,
      },
      body: previewText,
      footer: template.footer_text,
      buttons: ['📋 Copiar PIX', '💳 Pagar com Link'],
    };
  }

  /**
   * Listar variáveis disponíveis do sistema
   */
  getSystemVariables() {
    return Object.entries(SYSTEM_VARIABLES).map(([variable, info]) => ({
      variable,
      label: info.label,
      description: info.description,
    }));
  }

  /**
   * Extrair variáveis usadas em um texto
   */
  extractVariables(text) {
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = [];
    let match;

    while ((match = regex.exec(text)) !== null) {
      const variable = `{{${match[1]}}}`;
      if (!matches.includes(variable)) {
        matches.push(variable);
      }
    }

    return matches;
  }
}

export default new TemplatesService();
