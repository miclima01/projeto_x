# 🚀 Pague Zap

Sistema SaaS completo de gerenciamento e envio de cobranças via WhatsApp utilizando a API oficial da Meta (WhatsApp Business API) com templates de pagamento e integração com o Mercado Pago.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/seu-usuario/pague-zap)

## 🛠️ Stack Tecnológica

- **Backend**: Node.js com Express
- **Banco de Dados**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth
- **Filas/Jobs**: Schedulers automáticos (local) ou Vercel Cron Jobs (produção)
- **Gateway de Pagamento**: Mercado Pago API
- **Mensageria**: WhatsApp Business API (Cloud API)
- **Storage**: Supabase Storage
- **Deploy**: Vercel (serverless)

## ✨ Funcionalidades

### 💳 Cobranças
- ✅ **Imediatas** - Envia na hora
- ✅ **Agendadas** - Agenda para data/hora específica
- ✅ **Recorrentes** - Cria automaticamente todo mês (mensalidades)

### 💰 Pagamentos
- ✅ PIX (QR Code + Copia e Cola)
- ✅ Links de pagamento
- ✅ Ambos no mesmo envio

### 📱 WhatsApp
- ✅ Templates com variáveis dinâmicas
- ✅ Botões interativos (Copiar PIX / Abrir Link)
- ✅ Imagens no header
- ✅ Status de entrega/leitura

### 📊 Dashboard
- ✅ Métricas em tempo real
- ✅ Taxa de conversão
- ✅ Gráficos de receita
- ✅ Histórico completo

## 🚀 Deploy Rápido

### Opção 1: Vercel (Recomendado)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/seu-usuario/pague-zap)

1. Clique no botão acima
2. Configure as variáveis de ambiente
3. Deploy! 🎉

[Guia completo de deploy na Vercel →](VERCEL_DEPLOY.md)

### Opção 2: Local

```bash
# 1. Clonar e instalar
git clone <repo-url>
cd pague-zap
npm install

# 2. Configurar .env
cp .env.example .env
# Edite .env com suas credenciais

# 3. Rodar
npm run dev
```

[Guia completo de instalação local →](SETUP.md)

## 📋 Pré-requisitos

- Conta no [Supabase](https://supabase.com) (Free tier funciona)
- Conta no [Mercado Pago](https://mercadopago.com) (credenciais de teste ou produção)
- WhatsApp Business API configurada ([Meta for Developers](https://developers.facebook.com))
- Conta na [Vercel](https://vercel.com) (opcional, para deploy)

## 🔑 Variáveis de Ambiente

```env
# Supabase (OBRIGATÓRIO)
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# API
API_URL=https://seu-app.vercel.app
FRONTEND_URL=https://seu-frontend.vercel.app

# Criptografia
ENCRYPTION_KEY=              # Gere com: npm run generate-keys

# Segurança
JWT_SECRET=
WEBHOOK_VERIFY_TOKEN=
CRON_SECRET=                 # Para Vercel Cron Jobs
```

[Ver todas as variáveis →](.env.example)

## 📖 Documentação

- [README.md](README.md) - Este arquivo (visão geral)
- [QUICKSTART.md](QUICKSTART.md) - Início rápido (5 minutos)
- [SETUP.md](SETUP.md) - Guia completo de instalação local
- [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md) - Deploy na Vercel
- [EXAMPLES.md](EXAMPLES.md) - Exemplos práticos de uso
- [CLAUDE.md](CLAUDE.md) - Especificação técnica completa
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) - Estrutura do projeto

## 🎯 Endpoints da API

### Autenticação
```
POST   /api/auth/register        # Criar conta
POST   /api/auth/login           # Login
POST   /api/auth/logout          # Logout
GET    /api/auth/me              # Dados do usuário
```

### Clientes
```
GET    /api/customers            # Listar
POST   /api/customers            # Criar
PUT    /api/customers/:id        # Atualizar
DELETE /api/customers/:id        # Remover
```

### Produtos
```
GET    /api/products             # Listar
POST   /api/products             # Criar
POST   /api/products/upload      # Upload de imagem
PUT    /api/products/:id         # Atualizar
DELETE /api/products/:id         # Soft delete
```

### Templates
```
GET    /api/templates            # Listar
POST   /api/templates            # Criar
GET    /api/templates/:id/preview    # Preview
GET    /api/templates/variables      # Variáveis disponíveis
```

### Configurações
```
GET    /api/settings             # Obter configurações
PUT    /api/settings             # Atualizar
POST   /api/settings/test-whatsapp   # Testar WhatsApp
POST   /api/settings/test-mercadopago # Testar Mercado Pago
```

### Cobranças
```
GET    /api/charges              # Listar
POST   /api/charges              # Criar
POST   /api/charges/:id/resend   # Reenviar
DELETE /api/charges/:id          # Cancelar
```

### Dashboard
```
GET    /api/dashboard/summary           # Resumo financeiro
GET    /api/dashboard/charges-by-status # Por status
GET    /api/dashboard/revenue-chart     # Gráfico receita
GET    /api/dashboard/recent-charges    # Recentes
```

### Webhooks
```
POST   /api/webhooks/mercadopago    # IPN Mercado Pago
POST   /api/webhooks/whatsapp       # Callbacks WhatsApp
```

[Collection do Postman →](postman_collection.json)

## 🧪 Testando

```bash
# Health check
curl https://seu-app.vercel.app/health

# Registrar usuário
curl -X POST https://seu-app.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teste@exemplo.com",
    "password": "senha123",
    "name": "Teste"
  }'
```

[Mais exemplos →](EXAMPLES.md)

## 📊 Estrutura do Banco

```
8 tabelas criadas:
├── profiles              # Perfis de usuário
├── settings              # Configurações (credenciais)
├── customers             # Clientes
├── products              # Produtos
├── message_templates     # Templates de mensagem
├── charges              # Cobranças (PRINCIPAL)
├── webhook_logs          # Logs de webhooks
└── scheduled_jobs        # Jobs agendados
```

[Ver schema completo →](CLAUDE.md#modelo-de-dados)

## 🔐 Segurança

- ✅ Autenticação JWT via Supabase
- ✅ Row Level Security (RLS) em todas as tabelas
- ✅ Tokens criptografados (AES-256)
- ✅ Rate limiting (100 req/15min)
- ✅ Helmet.js para headers de segurança
- ✅ CORS configurado
- ✅ Validação de inputs (Joi)
- ✅ Webhooks com verificação de assinatura

## 🎨 Variáveis de Template

Sistema de variáveis dinâmicas para personalizar mensagens:

- `{{name}}` - Nome do cliente
- `{{product_name}}` - Nome do produto
- `{{product_price}}` - Valor formatado (R$ 99,90)
- `{{product_description}}` - Descrição do produto
- `{{due_date}}` - Data de vencimento
- `{{company_name}}` - Nome da empresa

## 💡 Exemplos de Uso

### Cobrança Imediata

```javascript
POST /api/charges
{
  "customerId": "uuid-do-cliente",
  "productId": "uuid-do-produto",
  "messageTemplateId": "uuid-do-template",
  "paymentMethod": "both",
  "chargeType": "immediate"
}
```

### Cobrança Recorrente (Mensalidade)

```javascript
POST /api/charges
{
  "customerId": "uuid-do-cliente",
  "productId": "uuid-do-produto",
  "messageTemplateId": "uuid-do-template",
  "paymentMethod": "both",
  "chargeType": "scheduled",
  "scheduledDate": "2024-04-05T10:00:00Z",
  "isRecurring": true,
  "recurringDay": 5,
  "recurringTime": "10:00"
}
```

[Mais exemplos →](EXAMPLES.md)

## 🔧 Scripts Disponíveis

```bash
npm run dev              # Desenvolvimento (com watch)
npm start                # Produção
npm run generate-keys    # Gerar chaves de criptografia
npm run check-setup      # Verificar configuração
npm run deploy           # Deploy na Vercel
```

## 🐛 Troubleshooting

### Erro: "Missing required environment variables"
- Configure todas as variáveis em `.env`
- Na Vercel: Settings > Environment Variables

### Cobranças agendadas não processam
- **Local**: Servidor deve estar rodando continuamente
- **Vercel**: Requer plano Pro para Cron Jobs (ou use serviço externo)

### Erro de conexão com Supabase
- Verifique credenciais
- Execute as migrations SQL
- Verifique RLS policies

[Mais troubleshooting →](SETUP.md#troubleshooting)

## 📈 Roadmap

- [ ] Frontend React/Next.js
- [ ] Testes automatizados
- [ ] Multi-tenancy avançado
- [ ] Relatórios em PDF
- [ ] Notificações por email
- [ ] 2FA
- [ ] API de analytics

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## 📝 Licença

ISC

## 🙏 Agradecimentos

- [Supabase](https://supabase.com) - Backend as a Service
- [Vercel](https://vercel.com) - Deploy e hosting
- [Mercado Pago](https://mercadopago.com) - Gateway de pagamentos
- [Meta](https://developers.facebook.com) - WhatsApp Business API

---

**Desenvolvido com ❤️ usando Claude Code**

[Começar agora →](QUICKSTART.md)
