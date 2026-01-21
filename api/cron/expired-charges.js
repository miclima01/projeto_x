import chargeProcessor from '../../src/jobs/charge.processor.js';

/**
 * Vercel Cron Job - Marcar cobranças expiradas
 * Roda a cada 10 minutos
 */
export default async function handler(req, res) {
  // Verificar se é uma requisição de cron da Vercel
  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    console.log('[CRON] Marking expired charges...');
    await chargeProcessor.markExpiredCharges();

    res.status(200).json({
      success: true,
      message: 'Expired charges marked',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[CRON] Error marking expired charges:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}
