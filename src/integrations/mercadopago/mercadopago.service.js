import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import { config } from '../../config/env.js';
import { MERCADO_PAGO } from '../../config/constants.js';
import { IntegrationError } from '../../utils/errors.js';

/**
 * Serviço de integração com Mercado Pago
 */
class MercadoPagoService {
  /**
   * Criar cliente Mercado Pago
   */
  createClient(accessToken) {
    return new MercadoPagoConfig({
      accessToken,
      options: {
        timeout: 5000,
      },
    });
  }

  /**
   * Gerar pagamento PIX
   */
  async createPixPayment(accessToken, charge) {
    try {
      const client = this.createClient(accessToken);
      const payment = new Payment(client);

      const expirationDate = new Date();
      expirationDate.setMinutes(
        expirationDate.getMinutes() + MERCADO_PAGO.PIX_EXPIRATION_MINUTES
      );

      const paymentData = {
        transaction_amount: parseFloat(charge.product_price),
        description: charge.product_name,
        payment_method_id: 'pix',
        payer: {
          email: charge.customer_email || 'cliente@email.com',
          first_name: charge.customer_name.split(' ')[0],
          last_name: charge.customer_name.split(' ').slice(1).join(' ') || '-',
        },
        notification_url: `${config.api.url}/api/webhooks/mercadopago`,
        external_reference: charge.id,
        date_of_expiration: expirationDate.toISOString(),
      };

      // Adicionar CPF se disponível
      if (charge.customer_cpf) {
        paymentData.payer.identification = {
          type: 'CPF',
          number: charge.customer_cpf,
        };
      }

      const result = await payment.create({ body: paymentData });

      return {
        paymentId: result.id,
        pixCode: result.point_of_interaction.transaction_data.qr_code,
        pixQrCode: result.point_of_interaction.transaction_data.qr_code_base64,
        expirationDate: result.date_of_expiration,
      };
    } catch (error) {
      console.error('Mercado Pago PIX Error:', error);
      const message = error.message || 'Failed to create PIX payment';
      throw new IntegrationError('Mercado Pago', message);
    }
  }

  /**
   * Gerar link de pagamento
   */
  async createPaymentLink(accessToken, charge) {
    try {
      const client = this.createClient(accessToken);
      const preference = new Preference(client);

      const expirationDate = new Date();
      expirationDate.setDate(
        expirationDate.getDate() + MERCADO_PAGO.LINK_EXPIRATION_DAYS
      );

      const preferenceData = {
        items: [
          {
            title: charge.product_name,
            description: charge.product_description || charge.product_name,
            picture_url: charge.product_image_url || undefined,
            quantity: 1,
            currency_id: 'BRL',
            unit_price: parseFloat(charge.product_price),
          },
        ],
        payer: {
          name: charge.customer_name,
          email: charge.customer_email || 'cliente@email.com',
          phone: {
            number: charge.customer_phone,
          },
        },
        back_urls: {
          success: `${config.frontend.url}/payment/success`,
          failure: `${config.frontend.url}/payment/failure`,
          pending: `${config.frontend.url}/payment/pending`,
        },
        notification_url: `${config.api.url}/api/webhooks/mercadopago`,
        external_reference: charge.id,
        expires: true,
        expiration_date_to: expirationDate.toISOString(),
      };

      const result = await preference.create({ body: preferenceData });

      return {
        preferenceId: result.id,
        paymentLink: result.init_point,
        expirationDate: result.expiration_date_to,
      };
    } catch (error) {
      console.error('Mercado Pago Link Error:', error);
      const message = error.message || 'Failed to create payment link';
      throw new IntegrationError('Mercado Pago', message);
    }
  }

  /**
   * Obter informações de um pagamento
   */
  async getPayment(accessToken, paymentId) {
    try {
      const client = this.createClient(accessToken);
      const payment = new Payment(client);

      const result = await payment.get({ id: paymentId });

      return {
        id: result.id,
        status: result.status,
        statusDetail: result.status_detail,
        transactionAmount: result.transaction_amount,
        paidAmount: result.transaction_amount_refunded || 0,
        dateCreated: result.date_created,
        dateApproved: result.date_approved,
        externalReference: result.external_reference,
      };
    } catch (error) {
      console.error('Mercado Pago Get Payment Error:', error);
      const message = error.message || 'Failed to get payment info';
      throw new IntegrationError('Mercado Pago', message);
    }
  }

  /**
   * Mapear status do Mercado Pago para status da cobrança
   */
  mapPaymentStatus(mpStatus) {
    const statusMap = {
      pending: 'sent',
      approved: 'paid',
      authorized: 'paid',
      in_process: 'processing',
      in_mediation: 'processing',
      rejected: 'failed',
      cancelled: 'cancelled',
      refunded: 'cancelled',
      charged_back: 'cancelled',
    };

    return statusMap[mpStatus] || 'pending';
  }
}

export default new MercadoPagoService();
