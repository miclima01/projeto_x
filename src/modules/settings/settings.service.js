import { supabaseAdmin } from '../../config/supabase.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import {
  NotFoundError,
  ValidationError,
  IntegrationError,
} from '../../utils/errors.js';
import axios from 'axios';
import { WHATSAPP } from '../../config/constants.js';

/**
 * Serviço de configurações
 */
class SettingsService {
  /**
   * Obter configurações do usuário
   */
  async get(userId) {
    const { data, error } = await supabaseAdmin
      .from('settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    // Se não existir, retorna vazio
    if (error && error.code === 'PGRST116') {
      return {
        whatsapp: {
          phoneId: null,
          wabaId: null,
          token: null,
        },
        mercadoPago: {
          accessToken: null,
          publicKey: null,
        },
      };
    }

    if (error) {
      throw new ValidationError('Failed to fetch settings');
    }

    // Descriptografar tokens
    return {
      id: data.id,
      whatsapp: {
        phoneId: data.whatsapp_phone_id,
        wabaId: data.whatsapp_waba_id,
        token: data.whatsapp_token ? decrypt(data.whatsapp_token) : null,
      },
      mercadoPago: {
        accessToken: data.mercadopago_access_token
          ? decrypt(data.mercadopago_access_token)
          : null,
        publicKey: data.mercadopago_public_key,
      },
    };
  }

  /**
   * Atualizar configurações
   */
  async update(userId, { whatsapp, mercadoPago }) {
    // Buscar settings existente
    const { data: existing } = await supabaseAdmin
      .from('settings')
      .select('id')
      .eq('user_id', userId)
      .single();

    const updateData = {};

    // WhatsApp
    if (whatsapp) {
      if (whatsapp.phoneId !== undefined)
        updateData.whatsapp_phone_id = whatsapp.phoneId || null;
      if (whatsapp.wabaId !== undefined)
        updateData.whatsapp_waba_id = whatsapp.wabaId || null;
      if (whatsapp.token !== undefined)
        updateData.whatsapp_token = whatsapp.token
          ? encrypt(whatsapp.token)
          : null;
    }

    // Mercado Pago
    if (mercadoPago) {
      if (mercadoPago.accessToken !== undefined)
        updateData.mercadopago_access_token = mercadoPago.accessToken
          ? encrypt(mercadoPago.accessToken)
          : null;
      if (mercadoPago.publicKey !== undefined)
        updateData.mercadopago_public_key = mercadoPago.publicKey || null;
    }

    let result;

    if (existing) {
      // Update
      const { data, error } = await supabaseAdmin
        .from('settings')
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        throw new ValidationError('Failed to update settings');
      }
      result = data;
    } else {
      // Insert
      const { data, error } = await supabaseAdmin
        .from('settings')
        .insert({
          user_id: userId,
          ...updateData,
        })
        .select()
        .single();

      if (error) {
        throw new ValidationError('Failed to create settings');
      }
      result = data;
    }

    // Retornar dados descriptografados
    return {
      id: result.id,
      whatsapp: {
        phoneId: result.whatsapp_phone_id,
        wabaId: result.whatsapp_waba_id,
        token: result.whatsapp_token ? decrypt(result.whatsapp_token) : null,
      },
      mercadoPago: {
        accessToken: result.mercadopago_access_token
          ? decrypt(result.mercadopago_access_token)
          : null,
        publicKey: result.mercadopago_public_key,
      },
    };
  }

  /**
   * Testar conexão WhatsApp
   */
  async testWhatsApp(userId) {
    const settings = await this.get(userId);

    if (!settings.whatsapp.phoneId || !settings.whatsapp.token) {
      throw new ValidationError(
        'WhatsApp credentials not configured'
      );
    }

    try {
      // Testa obtendo informações do phone number
      const response = await axios.get(
        `${WHATSAPP.BASE_URL}/${WHATSAPP.API_VERSION}/${settings.whatsapp.phoneId}`,
        {
          headers: {
            Authorization: `Bearer ${settings.whatsapp.token}`,
          },
        }
      );

      return {
        success: true,
        message: 'WhatsApp connection successful',
        data: {
          phoneNumber: response.data.display_phone_number,
          verifiedName: response.data.verified_name,
        },
      };
    } catch (error) {
      const message =
        error.response?.data?.error?.message || error.message;
      throw new IntegrationError('WhatsApp', message);
    }
  }

  /**
   * Testar conexão Mercado Pago
   */
  async testMercadoPago(userId) {
    const settings = await this.get(userId);

    if (!settings.mercadoPago.accessToken) {
      throw new ValidationError(
        'Mercado Pago credentials not configured'
      );
    }

    try {
      // Testa obtendo informações do usuário
      const response = await axios.get(
        'https://api.mercadopago.com/users/me',
        {
          headers: {
            Authorization: `Bearer ${settings.mercadoPago.accessToken}`,
          },
        }
      );

      return {
        success: true,
        message: 'Mercado Pago connection successful',
        data: {
          id: response.data.id,
          email: response.data.email,
          nickname: response.data.nickname,
        },
      };
    } catch (error) {
      const message =
        error.response?.data?.message || error.message;
      throw new IntegrationError('Mercado Pago', message);
    }
  }
}

export default new SettingsService();
