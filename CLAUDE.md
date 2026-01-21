# CLAUDE.md - Guia de Desenvolvimento Pague Zap

## 🎯 VISÃO GERAL DO PROJETO

**Pague Zap** é um SaaS de gerenciamento e envio de cobranças via WhatsApp. O sistema permite criar cobranças imediatas, agendadas ou recorrentes, utilizando o Mercado Pago como gateway de pagamento e a API oficial do WhatsApp Business para envio de mensagens com templates de pagamento.

---

## 🛠️ STACK TECNOLÓGICA

```
Backend: Node.js com Antigravity Framework
Banco de Dados: Supabase (PostgreSQL)
Autenticação: Supabase Auth
Storage: Supabase Storage (imagens de produtos)
Gateway de Pagamento: Mercado Pago API
Mensageria: WhatsApp Business API (Cloud API)
Jobs/Scheduler: Node-cron + Supabase (para agendamentos)
```

---

## 📁 ESTRUTURA DO PROJETO

```
pague-zap/
├── src/
│   ├── config/
│   │   ├── supabase.js          # Cliente Supabase
│   │   ├── constants.js         # Constantes e enums
│   │   └── env.js               # Variáveis de ambiente
│   │
│   ├── modules/
│   │   ├── auth/                # Autenticação
│   │   ├── customers/           # Clientes
│   │   ├── products/            # Produtos
│   │   ├── templates/           # Modelos de mensagem
│   │   ├── charges/             # Cobranças (core)
│   │   ├── settings/            # Configurações
│   │   └── dashboard/           # Painel/métricas
│   │
│   ├── integrations/
│   │   ├── mercadopago/         # Integração Mercado Pago
│   │   └── whatsapp/            # Integração WhatsApp API
│   │
│   ├── jobs/
│   │   ├── scheduler.js         # Gerenciador de agendamentos
│   │   └── processors/          # Processadores de jobs
│   │
│   ├── utils/                   # Utilitários
│   ├── middlewares/             # Middlewares
│   └── app.js                   # Entry point
│
├── supabase/
│   └── migrations/              # SQL migrations
│
├── .env.example
├── package.json
└── README.md
```

---

## 📐 CONVENÇÕES DE CÓDIGO

### Nomenclatura

```javascript
// Arquivos: kebab-case
customers.controller.js
mercadopago.service.js

// Variáveis e funções: camelCase
const customerName = 'João';
function getCustomerById(id) {}

// Classes e tipos: PascalCase
class ChargeProcessor {}

// Constantes: UPPER_SNAKE_CASE
const MAX_RETRY_ATTEMPTS = 3;
const PAYMENT_METHODS = { PIX: 'pix', LINK: 'link', BOTH: 'both' };

// Tabelas no banco: snake_case
customers, message_templates, webhook_logs

// Colunas no banco: snake_case
customer_name, created_at, whatsapp_message_id
```

### Estrutura de Módulos

Cada módulo deve seguir este padrão:

```javascript
// module.controller.js - Handlers das rotas
// module.service.js - Lógica de negócio
// module.routes.js - Definição de rotas
// module.validator.js - Validações de input
```

### Padrão de Resposta da API

```javascript
// Sucesso
{
  success: true,
  data: { ... },
  message: 'Operação realizada com sucesso' // opcional
}

// Erro
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Descrição do erro',
    details: { ... } // opcional
  }
}

// Lista com paginação
{
  success: true,
  data: [ ... ],
  pagination: {
    page: 1,
    limit: 20,
    total: 150,
    totalPages: 8
  }
}
```

### Tratamento de Erros

```javascript
// Sempre usar try-catch em controllers
async function createCustomer(req, res) {
  try {
    const customer = await customerService.create(req.body, req.user.id);
    return res.status(201).json({ success: true, data: customer });
  } catch (error) {
    console.error('Erro ao criar cliente:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor'
      }
    });
  }
}
```

---

## 🗄️ BANCO DE DADOS (SUPABASE)

### Tabelas Principais

| Tabela | Descrição |
|--------|-----------|
| `profiles` | Extensão do auth.users com dados do usuário |
| `settings` | Credenciais WhatsApp e Mercado Pago |
| `customers` | Clientes (nome, telefone, email, cpf) |
| `products` | Produtos (nome, valor, descrição, imagem) |
| `message_templates` | Templates de mensagem WhatsApp |
| `charges` | Cobranças (tabela principal) |
| `webhook_logs` | Logs de webhooks recebidos |
| `scheduled_jobs` | Controle de jobs agendados |

### Enums Importantes

```sql
-- Status do template
template_status: 'draft', 'pending_approval', 'approved', 'rejected'

-- Método de pagamento
payment_method: 'pix', 'link', 'both'

-- Tipo de cobrança
charge_type: 'immediate', 'scheduled', 'recurring'

-- Status da cobrança
charge_status: 'pending', 'scheduled', 'processing', 'sent', 
               'delivered', 'read', 'paid', 'expired', 'failed', 'cancelled'
```

### Row Level Security (RLS)

Todas as tabelas devem ter RLS habilitado. Padrão:

```sql
-- Usuário só acessa seus próprios dados
CREATE POLICY "Users can manage own data" ON public.table_name
    FOR ALL USING (auth.uid() = user_id);
```

---

## 🔌 INTEGRAÇÕES

### Mercado Pago

**Endpoints utilizados:**
- `POST /v1/payments` - Criar pagamento PIX
- `POST /checkout/preferences` - Criar link de pagamento
- `GET /v1/payments/:id` - Consultar status

**Webhook IPN:**
- Recebe notificações de pagamento em `/api/webhooks/mercadopago`
- Atualiza status da cobrança para `paid` quando confirmado

### WhatsApp Business API

**Endpoints utilizados:**
- `POST /{phone_id}/messages` - Enviar mensagem
- `GET /{waba_id}/message_templates` - Listar templates

**Webhook:**
- Recebe status de entrega em `/api/webhooks/whatsapp`
- Atualiza `delivered_at`, `read_at` na cobrança

---

## 📝 VARIÁVEIS DE TEMPLATE

Variáveis disponíveis para uso nos templates de mensagem:

| Variável | Descrição | Origem |
|----------|-----------|--------|
| `{{name}}` | Nome do cliente | customer.name |
| `{{product_name}}` | Nome do produto | product.name |
| `{{product_price}}` | Valor formatado (R$ X,XX) | product.price |
| `{{product_description}}` | Descrição do produto | product.description |
| `{{due_date}}` | Data de vencimento | charge.expiration_date |
| `{{company_name}}` | Nome da empresa | profile.company_name |

---

## 🔄 FLUXOS DE COBRANÇA

### 1. Cobrança Imediata
```
Usuário cria → Gera pagamento (MP) → Monta mensagem → Envia WhatsApp → Atualiza status
```

### 2. Cobrança Agendada
```
Usuário cria → Salva status 'scheduled' → [Cron verifica] → Processa na data/hora → Fluxo imediato
```

### 3. Cobrança Recorrente
```
Usuário cria → Salva is_recurring=true → [Cron mensal] → Cria clone → Agenda para horário → Processa
```

---

## ✅ VALIDAÇÕES IMPORTANTES

### Telefone
```javascript
// Aceitar: 11999999999 ou 5511999999999
// Sempre armazenar: 5511999999999 (com código do país)
function formatPhone(phone) {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 11 ? `55${cleaned}` : cleaned;
}
```

### CPF (opcional)
```javascript
// Validar dígitos verificadores quando preenchido
// Aceitar: 12345678900 ou 123.456.789-00
// Armazenar apenas números
```

### Preço
```javascript
// Sempre em decimal com 2 casas: 99.90
// Mínimo: 0.01
// Máximo: 999999.99
```

### Dia Recorrente
```javascript
// Apenas 1-28 (evitar problemas com meses curtos)
```

---

## 🚀 COMANDOS ÚTEIS

```bash
# Iniciar desenvolvimento
npm run dev

# Rodar migrations (Supabase CLI)
supabase db push

# Gerar tipos TypeScript do Supabase
supabase gen types typescript --local > src/types/database.ts

# Testar webhooks localmente (usar ngrok)
ngrok http 3000
```

---

## 📋 CHECKLIST POR FEATURE

### Ao criar um novo módulo:
- [ ] Criar arquivos: controller, service, routes, validator
- [ ] Registrar rotas no app.js
- [ ] Criar/atualizar tabela no Supabase
- [ ] Adicionar RLS policy
- [ ] Implementar validações
- [ ] Tratar erros adequadamente
- [ ] Documentar endpoints

### Ao criar endpoint:
- [ ] Validar input
- [ ] Verificar autenticação
- [ ] Implementar lógica no service
- [ ] Retornar resposta padronizada
- [ ] Tratar erros
- [ ] Testar manualmente

---

## ⚠️ REGRAS DE NEGÓCIO CRÍTICAS

1. **Credenciais criptografadas**: Tokens do WhatsApp e Mercado Pago devem ser criptografados antes de salvar no banco.

2. **Snapshot de dados**: Ao criar cobrança, salvar cópia dos dados do cliente/produto (customer_name, product_price, etc.) para histórico.

3. **Cobranças agendadas**: Só podem ser editadas/canceladas enquanto status = 'scheduled'.

4. **Recorrência**: 
   - Cobrança pai tem `is_recurring = true`
   - Cobranças filhas têm `parent_charge_id` preenchido
   - Para cancelar: atualizar `is_recurring = false` na pai

5. **Webhooks**: Sempre logar payload recebido antes de processar.

6. **Rate limiting**: Respeitar limites das APIs externas:
   - WhatsApp: ~80 mensagens/segundo
   - Mercado Pago: ~1000 requests/minuto

---

## 🔐 SEGURANÇA

- Nunca expor tokens em logs ou respostas
- Validar assinatura dos webhooks
- Usar HTTPS em produção
- Sanitizar inputs do usuário
- RLS em todas as tabelas
- Variáveis sensíveis apenas em .env

---

## 📚 REFERÊNCIAS

- [Supabase Docs](https://supabase.com/docs)
- [Mercado Pago API](https://www.mercadopago.com.br/developers/pt/reference)
- [WhatsApp Business API](https://developers.facebook.com/docs/whatsapp/cloud-api)
- [Antigravity Docs](https://antigravity.dev/docs)

---

## 🎯 PRIORIDADE DE DESENVOLVIMENTO

1. **Setup inicial** - Configurar projeto, Supabase, autenticação
2. **CRUD básico** - Clientes, Produtos, Configurações
3. **Templates** - Sistema de variáveis e preview
4. **Integrações** - Mercado Pago e WhatsApp
5. **Cobranças** - Imediata → Agendada → Recorrente
6. **Dashboard** - Métricas e relatórios
7. **Polimento** - Testes, logs, documentação

---

## 💡 DICAS PARA O DESENVOLVIMENTO

1. **Comece simples**: Implemente cobrança imediata primeiro, depois adicione agendamento e recorrência.

2. **Teste integrações cedo**: Configure webhooks com ngrok para testar Mercado Pago e WhatsApp localmente.

3. **Use transações**: Operações que envolvem múltiplas tabelas devem usar transações do Supabase.

4. **Logs são importantes**: Logue eventos importantes para debug (criação de cobrança, envio, pagamento).

5. **Preview antes de enviar**: Sempre mostrar preview da mensagem antes de confirmar envio.

6. **Feedback ao usuário**: Mostrar status em tempo real (enviando, enviado, entregue, pago).

---

*Este documento deve ser atualizado conforme o projeto evolui.*