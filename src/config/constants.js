// Variáveis do sistema para templates de mensagem
export const SYSTEM_VARIABLES = {
  '{{name}}': {
    label: 'Nome do Cliente',
    description: 'Nome completo do cliente',
    source: 'customer.name',
  },
  '{{product_name}}': {
    label: 'Nome do Produto',
    description: 'Nome do produto/serviço',
    source: 'product.name',
  },
  '{{product_price}}': {
    label: 'Valor do Produto',
    description: 'Valor formatado em reais (ex: R$ 99,90)',
    source: 'product.price',
    formatter: 'currency',
  },
  '{{product_description}}': {
    label: 'Descrição do Produto',
    description: 'Descrição do produto/serviço',
    source: 'product.description',
  },
  '{{due_date}}': {
    label: 'Data de Vencimento',
    description: 'Data de vencimento do pagamento',
    source: 'charge.expiration_date',
    formatter: 'date',
  },
  '{{company_name}}': {
    label: 'Nome da Empresa',
    description: 'Nome da sua empresa',
    source: 'profile.company_name',
  },
};

// Status de cobranças
export const CHARGE_STATUS = {
  PENDING: 'pending',
  SCHEDULED: 'scheduled',
  PROCESSING: 'processing',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  PAID: 'paid',
  EXPIRED: 'expired',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
};

// Tipos de cobrança
export const CHARGE_TYPE = {
  IMMEDIATE: 'immediate',
  SCHEDULED: 'scheduled',
  RECURRING: 'recurring',
};

// Métodos de pagamento
export const PAYMENT_METHOD = {
  PIX: 'pix',
  LINK: 'link',
  BOTH: 'both',
};

// Status de templates
export const TEMPLATE_STATUS = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

// Configurações de paginação
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
};

// Configurações de WhatsApp
export const WHATSAPP = {
  API_VERSION: 'v18.0',
  BASE_URL: 'https://graph.facebook.com',
};

// Configurações de Mercado Pago
export const MERCADO_PAGO = {
  PIX_EXPIRATION_MINUTES: 30,
  LINK_EXPIRATION_DAYS: 7,
};
