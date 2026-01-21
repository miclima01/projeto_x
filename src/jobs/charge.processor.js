import { supabaseAdmin } from '../config/supabase.js';
import { CHARGE_STATUS } from '../config/constants.js';
import chargesService from '../modules/charges/charges.service.js';

/**
 * Processador de cobranças agendadas
 */
class ChargeProcessor {
  /**
   * Processar cobranças agendadas que chegaram na hora
   */
  async processScheduledCharges() {
    const now = new Date().toISOString();

    // Buscar jobs pendentes que já chegaram na hora
    const { data: jobs } = await supabaseAdmin
      .from('scheduled_jobs')
      .select('*, charges(*)')
      .eq('status', 'pending')
      .eq('job_type', 'send_charge')
      .lte('scheduled_for', now);

    console.log(`Found ${jobs?.length || 0} scheduled jobs to process`);

    if (!jobs || jobs.length === 0) return;

    for (const job of jobs) {
      try {
        // Marcar job como processando
        await supabaseAdmin
          .from('scheduled_jobs')
          .update({ status: 'processing' })
          .eq('id', job.id);

        // Processar cobrança
        await chargesService.processCharge(job.charge_id);

        // Marcar job como completo
        await supabaseAdmin
          .from('scheduled_jobs')
          .update({
            status: 'completed',
            executed_at: new Date().toISOString(),
          })
          .eq('id', job.id);

        console.log(`Job ${job.id} processed successfully`);
      } catch (error) {
        console.error(`Error processing job ${job.id}:`, error);

        // Incrementar tentativas
        const attempts = job.attempts + 1;

        // Se excedeu o limite de tentativas, marcar como falha
        if (attempts >= 3) {
          await supabaseAdmin
            .from('scheduled_jobs')
            .update({
              status: 'failed',
              last_error: error.message,
              attempts,
            })
            .eq('id', job.id);
        } else {
          // Tentar novamente
          await supabaseAdmin
            .from('scheduled_jobs')
            .update({
              status: 'pending',
              last_error: error.message,
              attempts,
            })
            .eq('id', job.id);
        }
      }
    }
  }

  /**
   * Criar cobranças recorrentes mensais
   * Executa todo dia para verificar se há recorrências para processar
   */
  async processRecurringCharges() {
    const now = new Date();
    const currentDay = now.getDate();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // Buscar cobranças recorrentes que devem ser processadas hoje
    const { data: recurringCharges } = await supabaseAdmin
      .from('charges')
      .select('*')
      .eq('is_recurring', true)
      .eq('recurring_day', currentDay)
      .lte('recurring_time', currentTime);

    console.log(`Found ${recurringCharges?.length || 0} recurring charges to process`);

    if (!recurringCharges || recurringCharges.length === 0) return;

    for (const parentCharge of recurringCharges) {
      try {
        // Verificar se já foi criada uma cobrança recorrente este mês
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const { data: existingCharge } = await supabaseAdmin
          .from('charges')
          .select('id')
          .eq('parent_charge_id', parentCharge.id)
          .gte('created_at', firstDayOfMonth.toISOString())
          .single();

        if (existingCharge) {
          console.log(`Recurring charge already created this month for ${parentCharge.id}`);
          continue;
        }

        // Buscar dados relacionados atualizados
        const { data: customer } = await supabaseAdmin
          .from('customers')
          .select('*')
          .eq('id', parentCharge.customer_id)
          .single();

        const { data: product } = await supabaseAdmin
          .from('products')
          .select('*')
          .eq('id', parentCharge.product_id)
          .single();

        if (!customer || !product) {
          console.log(`Customer or product not found for ${parentCharge.id}`);
          continue;
        }

        // Criar nova cobrança (clone)
        const { data: newCharge } = await supabaseAdmin
          .from('charges')
          .insert({
            user_id: parentCharge.user_id,
            customer_id: parentCharge.customer_id,
            product_id: parentCharge.product_id,
            message_template_id: parentCharge.message_template_id,
            customer_name: customer.name,
            customer_phone: customer.phone,
            product_name: product.name,
            product_price: product.price,
            product_description: product.description,
            product_image_url: product.image_url,
            payment_method: parentCharge.payment_method,
            charge_type: 'scheduled',
            scheduled_date: now.toISOString(),
            parent_charge_id: parentCharge.id,
            status: CHARGE_STATUS.SCHEDULED,
          })
          .select()
          .single();

        // Criar job agendado para processar agora
        await supabaseAdmin.from('scheduled_jobs').insert({
          charge_id: newCharge.id,
          scheduled_for: now.toISOString(),
          job_type: 'recurring_charge',
          status: 'pending',
        });

        console.log(`Recurring charge created: ${newCharge.id} from ${parentCharge.id}`);
      } catch (error) {
        console.error(`Error creating recurring charge for ${parentCharge.id}:`, error);
      }
    }
  }

  /**
   * Marcar cobranças expiradas
   */
  async markExpiredCharges() {
    const now = new Date().toISOString();

    const { data: expiredCharges } = await supabaseAdmin
      .from('charges')
      .update({ status: CHARGE_STATUS.EXPIRED })
      .in('status', [
        CHARGE_STATUS.SENT,
        CHARGE_STATUS.DELIVERED,
        CHARGE_STATUS.READ,
        CHARGE_STATUS.PENDING,
      ])
      .lt('expiration_date', now)
      .select();

    if (expiredCharges && expiredCharges.length > 0) {
      console.log(`Marked ${expiredCharges.length} charges as expired`);
    }
  }
}

export default new ChargeProcessor();
