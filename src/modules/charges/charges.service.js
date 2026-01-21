import { supabaseAdmin } from '../../config/supabase.js';
import { CHARGE_STATUS, CHARGE_TYPE, PAYMENT_METHOD } from '../../config/constants.js';
import {
  NotFoundError,
  ValidationError,
} from '../../utils/errors.js';
import customersService from '../customers/customers.service.js';
import productsService from '../products/products.service.js';
import templatesService from '../templates/templates.service.js';
import settingsService from '../settings/settings.service.js';
import mercadoPagoService from '../../integrations/mercadopago/mercadopago.service.js';
import whatsAppService from '../../integrations/whatsapp/whatsapp.service.js';
import { buildPaymentMessage } from '../../integrations/whatsapp/whatsapp.templates.js';

/**
 * Serviço de cobranças
 */
class ChargesService {
  /**
   * Listar cobranças do usuário
   */
  async list(userId, { page = 1, limit = 20, status = null, chargeType = null }) {
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('charges')
      .select('*, customers(name), products(name)', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);
    if (chargeType) query = query.eq('charge_type', chargeType);

    const { data, error, count } = await query;

    if (error) {
      throw new ValidationError('Failed to fetch charges');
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
   * Obter detalhes de uma cobrança
   */
  async getById(userId, chargeId) {
    const { data, error } = await supabaseAdmin
      .from('charges')
      .select('*')
      .eq('id', chargeId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundError('Charge not found');
    }

    return data;
  }

  /**
   * Criar nova cobrança
   */
  async create(userId, chargeData) {
    const {
      customerId,
      productId,
      messageTemplateId,
      paymentMethod,
      chargeType,
      scheduledDate,
      isRecurring,
      recurringDay,
      recurringTime,
    } = chargeData;

    // Buscar dados relacionados
    const customer = await customersService.getById(userId, customerId);
    const product = await productsService.getById(userId, productId);
    const template = await templatesService.getById(userId, messageTemplateId);
    const settings = await settingsService.get(userId);
    const profile = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // Validar configurações
    if (!settings.whatsapp.token || !settings.whatsapp.phoneId) {
      throw new ValidationError('WhatsApp not configured');
    }

    if (!settings.mercadoPago.accessToken) {
      throw new ValidationError('Mercado Pago not configured');
    }

    // Criar cobrança no banco
    const { data: charge, error } = await supabaseAdmin
      .from('charges')
      .insert({
        user_id: userId,
        customer_id: customerId,
        product_id: productId,
        message_template_id: messageTemplateId,
        customer_name: customer.name,
        customer_phone: customer.phone,
        product_name: product.name,
        product_price: product.price,
        product_description: product.description,
        product_image_url: product.image_url,
        payment_method: paymentMethod,
        charge_type: chargeType,
        scheduled_date: scheduledDate || null,
        is_recurring: isRecurring || false,
        recurring_day: recurringDay || null,
        recurring_time: recurringTime || null,
        status: chargeType === CHARGE_TYPE.SCHEDULED ? CHARGE_STATUS.SCHEDULED : CHARGE_STATUS.PENDING,
      })
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to create charge');
    }

    // Se for imediata, processar agora
    if (chargeType === CHARGE_TYPE.IMMEDIATE) {
      await this.processCharge(charge.id);
    }

    // Se for agendada, criar job
    if (chargeType === CHARGE_TYPE.SCHEDULED && scheduledDate) {
      await supabaseAdmin.from('scheduled_jobs').insert({
        charge_id: charge.id,
        scheduled_for: scheduledDate,
        job_type: 'send_charge',
        status: 'pending',
      });
    }

    return this.getById(userId, charge.id);
  }

  /**
   * Processar cobrança (gerar pagamento e enviar via WhatsApp)
   */
  async processCharge(chargeId) {
    const { data: charge } = await supabaseAdmin
      .from('charges')
      .select('*')
      .eq('id', chargeId)
      .single();

    if (!charge) {
      throw new NotFoundError('Charge not found');
    }

    // Atualizar status para processing
    await supabaseAdmin
      .from('charges')
      .update({ status: CHARGE_STATUS.PROCESSING })
      .eq('id', chargeId);

    try {
      const settings = await settingsService.get(charge.user_id);
      const template = await templatesService.getById(
        charge.user_id,
        charge.message_template_id
      );
      const profile = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', charge.user_id)
        .single();

      // Enriquecer charge com dados do profile
      const enrichedCharge = {
        ...charge,
        customer_email: charge.customer_email || null,
        customer_cpf: charge.customer_cpf || null,
      };

      // Buscar email e CPF do customer
      const { data: customer } = await supabaseAdmin
        .from('customers')
        .select('email, cpf')
        .eq('id', charge.customer_id)
        .single();

      if (customer) {
        enrichedCharge.customer_email = customer.email;
        enrichedCharge.customer_cpf = customer.cpf;
      }

      const updateData = {};

      // Gerar PIX
      if (
        charge.payment_method === PAYMENT_METHOD.PIX ||
        charge.payment_method === PAYMENT_METHOD.BOTH
      ) {
        const pixData = await mercadoPagoService.createPixPayment(
          settings.mercadoPago.accessToken,
          enrichedCharge
        );

        updateData.pix_code = pixData.pixCode;
        updateData.pix_qr_code = pixData.pixQrCode;
        updateData.mercadopago_payment_id = pixData.paymentId;
        updateData.expiration_date = pixData.expirationDate;
      }

      // Gerar Link
      if (
        charge.payment_method === PAYMENT_METHOD.LINK ||
        charge.payment_method === PAYMENT_METHOD.BOTH
      ) {
        const linkData = await mercadoPagoService.createPaymentLink(
          settings.mercadoPago.accessToken,
          enrichedCharge
        );

        updateData.payment_link = linkData.paymentLink;
        updateData.mercadopago_preference_id = linkData.preferenceId;

        if (!updateData.expiration_date) {
          updateData.expiration_date = linkData.expirationDate;
        }
      }

      // Atualizar cobrança com dados do pagamento
      await supabaseAdmin.from('charges').update(updateData).eq('id', chargeId);

      // Buscar cobrança atualizada
      const { data: updatedCharge } = await supabaseAdmin
        .from('charges')
        .select('*')
        .eq('id', chargeId)
        .single();

      // Enviar via WhatsApp
      const messagePayload = buildPaymentMessage(
        updatedCharge,
        template,
        profile.data
      );

      const whatsappResult = await whatsAppService.sendTemplateMessage(
        settings,
        messagePayload
      );

      // Atualizar com dados do envio
      await supabaseAdmin
        .from('charges')
        .update({
          whatsapp_message_id: whatsappResult.messageId,
          status: CHARGE_STATUS.SENT,
          sent_at: new Date().toISOString(),
        })
        .eq('id', chargeId);

      console.log('Charge processed successfully:', chargeId);
    } catch (error) {
      console.error('Error processing charge:', error);

      // Marcar como falha
      await supabaseAdmin
        .from('charges')
        .update({
          status: CHARGE_STATUS.FAILED,
          failed_reason: error.message,
        })
        .eq('id', chargeId);

      throw error;
    }
  }

  /**
   * Reenviar cobrança
   */
  async resend(userId, chargeId) {
    const charge = await this.getById(userId, chargeId);

    if (charge.status === CHARGE_STATUS.PAID) {
      throw new ValidationError('Cannot resend a paid charge');
    }

    if (charge.status === CHARGE_STATUS.CANCELLED) {
      throw new ValidationError('Cannot resend a cancelled charge');
    }

    await this.processCharge(chargeId);

    return this.getById(userId, chargeId);
  }

  /**
   * Cancelar cobrança
   */
  async cancel(userId, chargeId) {
    const charge = await this.getById(userId, chargeId);

    if (charge.status === CHARGE_STATUS.PAID) {
      throw new ValidationError('Cannot cancel a paid charge');
    }

    await supabaseAdmin
      .from('charges')
      .update({ status: CHARGE_STATUS.CANCELLED })
      .eq('id', chargeId)
      .eq('user_id', userId);

    return this.getById(userId, chargeId);
  }
}

export default new ChargesService();
