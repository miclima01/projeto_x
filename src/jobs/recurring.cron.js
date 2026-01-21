import chargeProcessor from './charge.processor.js';

/**
 * Cron job para processar cobranças recorrentes
 * Este arquivo pode ser executado via cron externo ou dentro do scheduler.service.js
 */
async function runRecurringCron() {
  console.log('Running recurring charges cron...');

  try {
    await chargeProcessor.processRecurringCharges();
    console.log('Recurring charges cron completed successfully');
  } catch (error) {
    console.error('Error in recurring charges cron:', error);
    process.exit(1);
  }
}

// Se executado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  runRecurringCron()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export default runRecurringCron;
