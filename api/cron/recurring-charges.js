import chargeProcessor from '../../src/jobs/charge.processor.js';

/**
 * Vercel Cron Job - Processar cobranças recorrentes
 * Roda a cada 5 minutos
 */
export default async function handler(req, res) {
  // Verificar se é uma requisição de cron da Vercel
  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    console.log('[CRON] Processing recurring charges...');
    await chargeProcessor.processRecurringCharges();

    res.status(200).json({
      success: true,
      message: 'Recurring charges processed',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[CRON] Error processing recurring charges:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}
