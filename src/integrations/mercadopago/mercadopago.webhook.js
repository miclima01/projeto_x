import { supabaseAdmin } from '../../config/supabase.js';
import mercadoPagoService from './mercadopago.service.js';
import settingsService from '../../modules/settings/settings.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Processar webhook do Mercado Pago (IPN)
 */
export const handleMercadoPagoWebhook = asyncHandler(async (req, res) => {
  const { type, data, action } = req.body;

  console.log('Mercado Pago Webhook:', { type, data, action });

  // Salvar log do webhook
  await supabaseAdmin.from('webhook_logs').insert({
    source: 'mercadopago',
    event_type: type || action,
    payload: req.body,
    processed: false,
  });

  // Responder imediatamente para o Mercado Pago
  res.status(200).send('OK');

  // Processar apenas eventos de payment
  if (type === 'payment' || action === 'payment.updated') {
    try {
      await processPaymentUpdate(data.id);
    } catch (error) {
      console.error('Error processing payment update:', error);
    }
  }
});

/**
 * Processar atualização de pagamento
 */
async function processPaymentUpdate(paymentId) {
  // Buscar cobrança pelo payment_id
  const { data: charge } = await supabaseAdmin
    .from('charges')
    .select('*')
    .eq('mercadopago_payment_id', paymentId)
    .single();

  if (!charge) {
    console.log('Charge not found for payment:', paymentId);
    return;
  }

  // Buscar configurações do usuário
  const settings = await settingsService.get(charge.user_id);

  if (!settings.mercadoPago.accessToken) {
    console.error('Mercado Pago not configured for user:', charge.user_id);
    return;
  }

  // Obter informações do pagamento
  const paymentInfo = await mercadoPagoService.getPayment(
    settings.mercadoPago.accessToken,
    paymentId
  );

  // Mapear status
  const newStatus = mercadoPagoService.mapPaymentStatus(paymentInfo.status);

  // Atualizar cobrança
  const updateData = {
    status: newStatus,
  };

  if (newStatus === 'paid') {
    updateData.paid_at = new Date().toISOString();
  }

  if (newStatus === 'failed') {
    updateData.failed_reason = paymentInfo.statusDetail;
  }

  await supabaseAdmin
    .from('charges')
    .update(updateData)
    .eq('id', charge.id);

  // Atualizar log do webhook
  await supabaseAdmin
    .from('webhook_logs')
    .update({ processed: true, charge_id: charge.id })
    .eq('payload->data->>id', paymentId)
    .eq('source', 'mercadopago');

  console.log('Payment updated:', {
    chargeId: charge.id,
    paymentId,
    status: newStatus,
  });
}
