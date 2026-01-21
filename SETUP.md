# 🛠️ Setup - Pague Zap

Guia completo de configuração e instalação do Pague Zap.

## 📋 Pré-requisitos

- Node.js >= 18
- npm ou yarn
- Conta no Supabase
- Conta no Mercado Pago (com credenciais de produção ou teste)
- WhatsApp Business API configurada (Meta Business)
- Redis (opcional, para filas - não implementado no código atual mas pode ser adicionado)

## 🚀 Instalação

### 1. Clone e instale dependências

```bash
cd pague-zap
npm install
```

### 2. Configure o Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto
2. Vá em **Project Settings > API**
3. Copie as credenciais:
   - Project URL
   - anon public key
   - service_role key (⚠️ NUNCA exponha esta chave no frontend)

### 3. Execute as Migrations SQL

1. Acesse o Supabase Dashboard
2. Vá em **SQL Editor**
3. Execute os arquivos SQL na ordem, da pasta `supabase/migrations/`:
   - `001_create_profiles.sql`
   - `002_create_settings.sql`
   - `003_create_customers.sql`
   - `004_create_products.sql`
   - `005_create_message_templates.sql`
   - `006_create_charges.sql`
   - `007_create_webhook_logs.sql`
   - `008_create_scheduled_jobs.sql`

### 4. Configure o Storage (para imagens de produtos)

1. No Supabase Dashboard, vá em **Storage**
2. Crie um bucket chamado `products`
3. Configure como público:
   ```sql
   -- No SQL Editor, execute:
   UPDATE storage.buckets
   SET public = true
   WHERE id = 'products';
   ```

4. Configure as políticas de acesso:
   ```sql
   -- Permitir upload apenas para usuários autenticados
   CREATE POLICY "Authenticated users can upload images"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (bucket_id = 'products');

   -- Permitir leitura pública
   CREATE POLICY "Public can view images"
   ON storage.objects FOR SELECT
   TO public
   USING (bucket_id = 'products');

   -- Permitir delete apenas para o dono
   CREATE POLICY "Users can delete own images"
   ON storage.objects FOR DELETE
   TO authenticated
   USING (bucket_id = 'products' AND owner = auth.uid());
   ```

### 5. Configure o Mercado Pago

1. Acesse [developers.mercadopago.com](https://developers.mercadopago.com)
2. Vá em **Suas integrações**
3. Crie uma aplicação
4. Copie o **Access Token** (produção ou teste)
5. Copie a **Public Key**

### 6. Configure o WhatsApp Business API

1. Acesse [developers.facebook.com](https://developers.facebook.com)
2. Crie um app com produto **WhatsApp**
3. Configure o WhatsApp Business API
4. Copie:
   - **Phone Number ID**
   - **WhatsApp Business Account ID (WABA ID)**
   - **Access Token permanente**

5. Configure o webhook:
   - URL: `https://seu-dominio.com/api/webhooks/whatsapp`
   - Verify Token: (crie um token secreto qualquer)
   - Campos: Marque `messages` e `message_status`

### 7. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
# Supabase
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# API
API_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3001
PORT=3000
NODE_ENV=development

# Redis (opcional - para filas)
REDIS_URL=redis://localhost:6379

# Criptografia (gere uma chave de 32 caracteres)
ENCRYPTION_KEY=sua-chave-de-32-caracteres-aqui

# JWT
JWT_SECRET=seu-jwt-secret-aqui
JWT_EXPIRES_IN=7d

# Webhook Verify Token (para WhatsApp)
WEBHOOK_VERIFY_TOKEN=seu-token-secreto-aqui
```

**Gerar chave de criptografia:**
```bash
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

### 8. Inicie o servidor

```bash
# Desenvolvimento (com watch mode)
npm run dev

# Produção
npm start
```

O servidor estará rodando em `http://localhost:3000`

## 🧪 Testando a API

### Health Check

```bash
curl http://localhost:3000/health
```

### Registrar usuário

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teste@exemplo.com",
    "password": "senha123",
    "name": "Usuário Teste",
    "companyName": "Minha Empresa"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teste@exemplo.com",
    "password": "senha123"
  }'
```

Guarde o `access_token` retornado para usar nas próximas requisições.

### Configurar credenciais (WhatsApp e Mercado Pago)

```bash
curl -X PUT http://localhost:3000/api/settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN" \
  -d '{
    "whatsapp": {
      "phoneId": "seu-phone-id",
      "wabaId": "seu-waba-id",
      "token": "seu-whatsapp-token"
    },
    "mercadoPago": {
      "accessToken": "seu-mercadopago-access-token",
      "publicKey": "sua-public-key"
    }
  }'
```

### Testar conexões

```bash
# Testar WhatsApp
curl -X POST http://localhost:3000/api/settings/test-whatsapp \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN"

# Testar Mercado Pago
curl -X POST http://localhost:3000/api/settings/test-mercadopago \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN"
```

## 📝 Próximos passos

1. **Criar clientes**: `POST /api/customers`
2. **Criar produtos**: `POST /api/products`
3. **Criar templates**: `POST /api/templates`
4. **Criar cobranças**: `POST /api/charges`

## 🔧 Configurações Avançadas

### Scheduler de Cobranças

O sistema executa automaticamente:

- **A cada 1 minuto**: Processa cobranças agendadas
- **A cada 5 minutos**: Cria cobranças recorrentes
- **A cada 10 minutos**: Marca cobranças expiradas

Você pode ajustar esses intervalos em [src/jobs/scheduler.service.js](src/jobs/scheduler.service.js).

### Webhooks

#### Mercado Pago (IPN)

Configure a URL de notificação nas suas aplicações do Mercado Pago:
- URL: `https://seu-dominio.com/api/webhooks/mercadopago`
- Eventos: `payment.created`, `payment.updated`

#### WhatsApp

Já configurado no passo 6 do setup.

## 🐛 Troubleshooting

### Erro: "Missing required environment variables"

- Verifique se o arquivo `.env` existe e contém todas as variáveis necessárias
- Reinicie o servidor após criar/modificar o `.env`

### Erro: "WhatsApp not configured" ao criar cobrança

- Configure as credenciais do WhatsApp em `/api/settings`
- Teste a conexão com `/api/settings/test-whatsapp`

### Erro: "Mercado Pago not configured" ao criar cobrança

- Configure as credenciais do Mercado Pago em `/api/settings`
- Teste a conexão com `/api/settings/test-mercadopago`

### Cobranças agendadas não estão sendo processadas

- Verifique se o servidor está rodando continuamente
- Verifique os logs do console para ver se o scheduler está ativo
- Verifique a tabela `scheduled_jobs` no Supabase

## 📚 Documentação da API

Veja todos os endpoints disponíveis em [README.md](README.md).

## 🤝 Suporte

Para dúvidas ou problemas, abra uma issue no repositório.
