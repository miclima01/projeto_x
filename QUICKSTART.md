# ⚡ Quick Start - Pague Zap

Guia rápido para colocar o Pague Zap rodando em 5 minutos!

## 1. Instalar Dependências

```bash
npm install
```

## 2. Configurar Supabase

1. Crie uma conta em [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Copie as credenciais (Project URL, anon key, service_role key)
4. Execute as migrations SQL (veja [SETUP.md](SETUP.md))

## 3. Configurar .env

Edite o arquivo `.env` com suas credenciais:

```env
# Supabase (OBRIGATÓRIO)
SUPABASE_URL=sua-url-aqui
SUPABASE_ANON_KEY=sua-anon-key-aqui
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key-aqui

# API
PORT=3000
NODE_ENV=development

# Criptografia (pode deixar o padrão para testes)
ENCRYPTION_KEY=01234567890123456789012345678901
```

## 4. Rodar o Servidor

```bash
npm run dev
```

Pronto! API rodando em `http://localhost:3000` ✅

## 5. Testar

```bash
# Health check
curl http://localhost:3000/health

# Registrar usuário
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teste@exemplo.com",
    "password": "senha123",
    "name": "Usuário Teste"
  }'
```

## ⚠️ Próximos Passos

Para usar o sistema completamente, você precisa:

1. **Configurar Mercado Pago** (para gerar PIX/Links)
2. **Configurar WhatsApp Business API** (para enviar mensagens)

Veja o guia completo em [SETUP.md](SETUP.md)

## 🎯 Fluxo Completo

1. Login → `/api/auth/login`
2. Configurar credenciais → `/api/settings`
3. Criar cliente → `/api/customers`
4. Criar produto → `/api/products`
5. Criar template → `/api/templates`
6. Criar cobrança → `/api/charges`

## 📚 Documentação

- [README.md](README.md) - Visão geral e API endpoints
- [SETUP.md](SETUP.md) - Guia completo de configuração
- [CLAUDE.md](CLAUDE.md) - Documentação técnica completa
