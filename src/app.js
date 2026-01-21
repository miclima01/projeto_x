import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/env.js';
import {
  errorMiddleware,
  notFoundMiddleware,
} from './middlewares/error.middleware.js';

// Importar rotas
import authRoutes from './modules/auth/auth.routes.js';
import customersRoutes from './modules/customers/customers.routes.js';
import productsRoutes from './modules/products/products.routes.js';
import templatesRoutes from './modules/templates/templates.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import chargesRoutes from './modules/charges/charges.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';

// Importar webhooks
import { handleMercadoPagoWebhook } from './integrations/mercadopago/mercadopago.webhook.js';
import { handleWhatsAppWebhook } from './integrations/whatsapp/whatsapp.webhook.js';

// Importar scheduler
import schedulerService from './jobs/scheduler.service.js';

const app = express();

// Middlewares de segurança
app.use(helmet());
app.use(cors({
  origin: config.frontend.url,
  credentials: true,
}));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Limite de 100 requisições por IP
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Pague Zap API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/charges', chargesRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Webhooks (sem rate limiting e autenticação)
app.post('/api/webhooks/mercadopago', handleMercadoPagoWebhook);
app.post('/api/webhooks/whatsapp', handleWhatsAppWebhook);
app.get('/api/webhooks/whatsapp', handleWhatsAppWebhook); // Para verificação

// Rota não encontrada
app.use(notFoundMiddleware);

// Error handler
app.use(errorMiddleware);

// Iniciar servidor
const server = app.listen(config.api.port, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║           🚀 PAGUE ZAP API - STARTED                  ║
║                                                       ║
║  Environment: ${config.api.env.padEnd(15)}                   ║
║  Port:        ${String(config.api.port).padEnd(15)}                   ║
║  URL:         ${config.api.url.padEnd(15)}  ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);

  // Iniciar schedulers apenas em desenvolvimento (não na Vercel)
  if (config.api.env !== 'test' && !process.env.VERCEL) {
    schedulerService.start();
    console.log('✅ Schedulers started (local mode)');
  } else if (process.env.VERCEL) {
    console.log('ℹ️  Schedulers disabled (Vercel mode - using Cron Jobs)');
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  schedulerService.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  schedulerService.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
