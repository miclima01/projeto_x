# 🚀 Deploy na Vercel - Pague Zap

Guia completo para fazer deploy do Pague Zap na Vercel.

## 📋 Pré-requisitos

- Conta na [Vercel](https://vercel.com)
- Conta no [Supabase](https://supabase.com)
- Credenciais do Mercado Pago e WhatsApp configuradas

## 🎯 Passo a Passo

### 1. Preparar o Projeto

O projeto já está configurado para Vercel com:
- ✅ `vercel.json` - Configurações de build e cron jobs
- ✅ `api/cron/` - Endpoints de cron jobs
- ✅ `.vercelignore` - Arquivos ignorados

### 2. Instalar Vercel CLI (opcional)

```bash
npm install -g vercel
```

### 3. Fazer Deploy

#### Opção A: Via Vercel Dashboard (Recomendado)

1. Acesse [vercel.com/new](https://vercel.com/new)
2. Importe seu repositório Git
3. Configure as variáveis de ambiente (veja abaixo)
4. Clique em **Deploy**

#### Opção B: Via CLI

```bash
# Login na Vercel
vercel login

# Deploy
vercel

# Deploy em produção
vercel --prod
```

### 4. Configurar Variáveis de Ambiente

No Vercel Dashboard, vá em **Settings > Environment Variables** e adicione:

```env
# Supabase (OBRIGATÓRIO)
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# API
API_URL=https://seu-app.vercel.app
FRONTEND_URL=https://seu-frontend.vercel.app
NODE_ENV=production

# Criptografia (gere com: npm run generate-keys)
ENCRYPTION_KEY=sua-chave-de-32-caracteres-aqui

# JWT
JWT_SECRET=seu-jwt-secret-aqui
JWT_EXPIRES_IN=7d

# Webhook Verify Token (para WhatsApp)
WEBHOOK_VERIFY_TOKEN=seu-token-secreto-webhook

# Cron Secret (para proteger endpoints de cron)
CRON_SECRET=seu-cron-secret-aqui
```

**Importante:** Marque todas as variáveis para os ambientes:
- ✅ Production
- ✅ Preview
- ✅ Development

### 5. Configurar Cron Jobs

Os Cron Jobs já estão configurados no `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/scheduled-charges",
      "schedule": "* * * * *"
    },
    {
      "path": "/api/cron/recurring-charges",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/cron/expired-charges",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

**Nota:** Cron Jobs na Vercel estão disponíveis apenas em planos **Pro** ou superiores.

### 6. Configurar Webhooks

Após o deploy, configure os webhooks:

#### Mercado Pago
1. Acesse [Mercado Pago Developers](https://developers.mercadopago.com)
2. Vá em **Suas Integrações > Webhooks**
3. Configure URL: `https://seu-app.vercel.app/api/webhooks/mercadopago`
4. Selecione eventos: `payment.created`, `payment.updated`

#### WhatsApp
1. Acesse [Meta for Developers](https://developers.facebook.com)
2. Vá em seu app WhatsApp > Configuração
3. Configure Webhook:
   - URL: `https://seu-app.vercel.app/api/webhooks/whatsapp`
   - Verify Token: (o mesmo do .env `WEBHOOK_VERIFY_TOKEN`)
   - Campos: `messages`, `message_status`

## 🔍 Verificar Deploy

### 1. Health Check

```bash
curl https://seu-app.vercel.app/health
```

### 2. Testar API

```bash
# Registrar usuário
curl -X POST https://seu-app.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teste@exemplo.com",
    "password": "senha123",
    "name": "Teste"
  }'
```

### 3. Ver Logs

```bash
# Via CLI
vercel logs

# Via Dashboard
# Settings > Logs
```

## ⚠️ Limitações da Vercel

### 1. Plano Free

- ❌ Sem Cron Jobs (requer plano Pro)
- ✅ Funciona para API REST
- ✅ 100GB de bandwidth/mês
- ✅ Execuções serverless ilimitadas

**Alternativas para Cron Jobs no plano Free:**
- Use [cron-job.org](https://cron-job.org) para chamar os endpoints `/api/cron/*`
- Use GitHub Actions
- Use serviços como EasyCron

### 2. Timeouts

- Plano Hobby: 10 segundos
- Plano Pro: 60 segundos
- Plano Enterprise: 900 segundos

**Solução:** O código já está otimizado para processar em lotes.

### 3. Cold Starts

Funções serverless podem ter "cold starts" (inicialização lenta).

**Solução:**
- Mantenha a API "quente" com ping regular
- Use Uptime Robot ou similar

## 🔧 Configuração de Domínio Customizado

1. No Vercel Dashboard, vá em **Settings > Domains**
2. Adicione seu domínio: `api.seudominio.com`
3. Configure DNS conforme instruções
4. Aguarde propagação (pode levar até 24h)

Depois atualize:
- `API_URL` no .env
- URLs dos webhooks (Mercado Pago e WhatsApp)

## 📊 Monitoramento

### Vercel Analytics

Ative em **Settings > Analytics** para:
- Monitorar performance
- Ver uso de banda
- Rastrear erros

### Logs

```bash
# Em tempo real
vercel logs --follow

# Filtrar por função
vercel logs --function=api/cron/scheduled-charges

# Por produção
vercel logs --prod
```

## 🐛 Troubleshooting

### Erro: "Function Execution Timeout"

**Causa:** Função levou mais de 10s (plano Free)

**Solução:**
- Upgrade para plano Pro
- Ou otimize o código para processar menos items por vez

### Cron Jobs não funcionam

**Causa:** Plano Free não suporta

**Solução:**
- Upgrade para Pro
- Ou use serviço externo de cron

### Variáveis de ambiente não carregam

**Solução:**
1. Verifique se adicionou em **todos** os ambientes
2. Re-deploy após adicionar variáveis
3. Verifique se não tem espaços extras

### Erro de conexão com Supabase

**Solução:**
1. Verifique se as credenciais estão corretas
2. Verifique se o IP da Vercel não está bloqueado no Supabase
3. Teste a conexão localmente primeiro

## 🚀 Scripts Úteis

```bash
# Deploy
npm run deploy              # Alias para vercel --prod

# Ver status
vercel inspect

# Ver domínios
vercel domains ls

# Ver ambiente
vercel env ls

# Adicionar variável
vercel env add NOME_VARIAVEL

# Remover projeto
vercel remove
```

## 📈 Otimizações

### 1. Reducir Cold Starts

Adicione ao `vercel.json`:

```json
{
  "functions": {
    "api/**/*.js": {
      "memory": 1024,
      "maxDuration": 30
    }
  }
}
```

### 2. Cache

A Vercel faz cache automático, mas você pode otimizar:

```javascript
// Em endpoints GET
res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
```

### 3. Regions

Configure região mais próxima dos usuários:

```json
{
  "regions": ["gru1"]
}
```

Regiões disponíveis:
- `gru1` - São Paulo, Brasil
- `iad1` - Washington, D.C., EUA
- `fra1` - Frankfurt, Alemanha

## 💰 Custos

### Plano Hobby (Free)
- ✅ Perfeito para testar
- ❌ Sem Cron Jobs
- Limite: 100GB bandwidth

### Plano Pro ($20/mês)
- ✅ Cron Jobs incluídos
- ✅ 1TB bandwidth
- ✅ Timeout de 60s
- ✅ Suporte prioritário

**Recomendação:** Comece com Free para testar, upgrade para Pro quando for para produção.

## 🎯 Checklist de Deploy

- [ ] Repositório Git configurado
- [ ] Migrations SQL executadas no Supabase
- [ ] Variáveis de ambiente configuradas na Vercel
- [ ] Deploy realizado com sucesso
- [ ] Health check funcionando
- [ ] Webhooks configurados (Mercado Pago + WhatsApp)
- [ ] Cron Jobs configurados (se plano Pro)
- [ ] Domínio customizado configurado (opcional)
- [ ] Monitoramento ativo
- [ ] Backup do Supabase configurado

## 📞 Suporte

- Vercel: [vercel.com/support](https://vercel.com/support)
- Docs: [vercel.com/docs](https://vercel.com/docs)
- Discord: [vercel.com/discord](https://vercel.com/discord)

---

**Pronto para produção!** 🚀

Próximo passo: [Testar o sistema](EXAMPLES.md)
