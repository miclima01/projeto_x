import axios from 'axios';
import { WHATSAPP } from '../../config/constants.js';
import { IntegrationError } from '../../utils/errors.js';

/**
 * Serviço de integração com WhatsApp Business API
 */
class WhatsAppService {
  /**
   * Enviar mensagem usando template
   */
  async sendTemplateMessage(settings, messagePayload) {
    try {
      const url = `${WHATSAPP.BASE_URL}/${WHATSAPP.API_VERSION}/${settings.whatsapp.phoneId}/messages`;

      const response = await axios.post(url, messagePayload, {
        headers: {
          Authorization: `Bearer ${settings.whatsapp.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.data.error) {
        throw new Error(response.data.error.message);
      }

      return {
        messageId: response.data.messages[0].id,
        status: 'sent',
      };
    } catch (error) {
      console.error('WhatsApp Send Error:', error.response?.data || error);
      const message =
        error.response?.data?.error?.message ||
        error.message ||
        'Failed to send message';
      throw new IntegrationError('WhatsApp', message);
    }
  }

  /**
   * Enviar mensagem de texto simples (para testes)
   */
  async sendTextMessage(settings, to, text) {
    try {
      const url = `${WHATSAPP.BASE_URL}/${WHATSAPP.API_VERSION}/${settings.whatsapp.phoneId}/messages`;

      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: {
          body: text,
        },
      };

      const response = await axios.post(url, payload, {
        headers: {
          Authorization: `Bearer ${settings.whatsapp.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.data.error) {
        throw new Error(response.data.error.message);
      }

      return {
        messageId: response.data.messages[0].id,
        status: 'sent',
      };
    } catch (error) {
      console.error('WhatsApp Send Error:', error.response?.data || error);
      const message =
        error.response?.data?.error?.message ||
        error.message ||
        'Failed to send message';
      throw new IntegrationError('WhatsApp', message);
    }
  }

  /**
   * Obter informações do número de telefone
   */
  async getPhoneInfo(settings) {
    try {
      const url = `${WHATSAPP.BASE_URL}/${WHATSAPP.API_VERSION}/${settings.whatsapp.phoneId}`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${settings.whatsapp.token}`,
        },
      });

      return {
        phoneNumber: response.data.display_phone_number,
        verifiedName: response.data.verified_name,
        qualityRating: response.data.quality_rating,
      };
    } catch (error) {
      console.error('WhatsApp Get Phone Error:', error.response?.data || error);
      const message =
        error.response?.data?.error?.message ||
        error.message ||
        'Failed to get phone info';
      throw new IntegrationError('WhatsApp', message);
    }
  }
}

export default new WhatsAppService();
