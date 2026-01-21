import chargeProcessor from './charge.processor.js';

/**
 * Serviço de agendamento de tarefas
 */
class SchedulerService {
  constructor() {
    this.intervals = [];
  }

  /**
   * Iniciar todos os schedulers
   */
  start() {
    console.log('Starting schedulers...');

    // Processar cobranças agendadas a cada minuto
    const scheduledInterval = setInterval(async () => {
      try {
        await chargeProcessor.processScheduledCharges();
      } catch (error) {
        console.error('Error in scheduled charges processor:', error);
      }
    }, 60 * 1000); // 1 minuto

    this.intervals.push(scheduledInterval);

    // Processar cobranças recorrentes a cada 5 minutos
    const recurringInterval = setInterval(async () => {
      try {
        await chargeProcessor.processRecurringCharges();
      } catch (error) {
        console.error('Error in recurring charges processor:', error);
      }
    }, 5 * 60 * 1000); // 5 minutos

    this.intervals.push(recurringInterval);

    // Marcar cobranças expiradas a cada 10 minutos
    const expiredInterval = setInterval(async () => {
      try {
        await chargeProcessor.markExpiredCharges();
      } catch (error) {
        console.error('Error in expired charges marker:', error);
      }
    }, 10 * 60 * 1000); // 10 minutos

    this.intervals.push(expiredInterval);

    // Executar uma vez ao iniciar
    setTimeout(() => {
      chargeProcessor.processScheduledCharges();
      chargeProcessor.processRecurringCharges();
      chargeProcessor.markExpiredCharges();
    }, 5000); // 5 segundos após iniciar

    console.log('Schedulers started successfully');
  }

  /**
   * Parar todos os schedulers
   */
  stop() {
    console.log('Stopping schedulers...');

    this.intervals.forEach((interval) => {
      clearInterval(interval);
    });

    this.intervals = [];

    console.log('Schedulers stopped');
  }
}

export default new SchedulerService();
