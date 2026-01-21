import { supabaseAdmin } from '../../config/supabase.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Processar webhook do WhatsApp
 */
export const handleWhatsAppWebhook = asyncHandler(async (req, res) => {
  const { entry, object } = req.body;

  console.log('WhatsApp Webhook:', JSON.stringify(req.body, null, 2));

  // Verificação do webhook (Meta envia GET para verificação)
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    // Verificar token (configure WEBHOOK_VERIFY_TOKEN no .env)
    if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
      console.log('WhatsApp webhook verified');
      return res.status(200).send(challenge);
    } else {
      return res.sendStatus(403);
    }
  }

  // Salvar log do webhook
  await supabaseAdmin.from('webhook_logs').insert({
    source: 'whatsapp',
    event_type: object,
    payload: req.body,
    processed: false,
  });

  // Responder imediatamente
  res.status(200).send('OK');

  // Processar eventos
  if (entry && entry.length > 0) {
    for (const e of entry) {
      if (e.changes && e.changes.length > 0) {
        for (const change of e.changes) {
          if (change.value && change.value.statuses) {
            await processStatusUpdates(change.value.statuses);
          }
        }
      }
    }
  }
});

/**
 * Processar atualizações de status de mensagens
 */
async function processStatusUpdates(statuses) {
  for (const status of statuses) {
    const { id: messageId, status: statusType, timestamp } = status;

    // Buscar cobrança pelo message_id
    const { data: charge } = await supabaseAdmin
      .from('charges')
      .select('*')
      .eq('whatsapp_message_id', messageId)
      .single();

    if (!charge) {
      console.log('Charge not found for message:', messageId);
      continue;
    }

    // Atualizar status da cobrança
    const updateData = {};

    switch (statusType) {
      case 'sent':
        updateData.status = 'sent';
        updateData.sent_at = new Date(parseInt(timestamp) * 1000).toISOString();
        break;

      case 'delivered':
        updateData.status = 'delivered';
        updateData.delivered_at = new Date(parseInt(timestamp) * 1000).toISOString();
        break;

      case 'read':
        updateData.status = 'read';
        updateData.read_at = new Date(parseInt(timestamp) * 1000).toISOString();
        break;

      case 'failed':
        updateData.status = 'failed';
        updateData.failed_reason = status.errors?.[0]?.message || 'Unknown error';
        break;

      default:
        continue;
    }

    await supabaseAdmin
      .from('charges')
      .update(updateData)
      .eq('id', charge.id);

    // Atualizar log do webhook
    await supabaseAdmin
      .from('webhook_logs')
      .update({ processed: true, charge_id: charge.id })
      .eq('payload->entry->0->changes->0->value->statuses->0->>id', messageId)
      .eq('source', 'whatsapp');

    console.log('Message status updated:', {
      chargeId: charge.id,
      messageId,
      status: statusType,
    });
  }
}
