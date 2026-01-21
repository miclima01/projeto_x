# 📝 Exemplos de Uso - Pague Zap

Exemplos práticos de como usar o Pague Zap em diferentes cenários.

## 📚 Índice

- [Fluxo Completo](#fluxo-completo)
- [Cobrança Imediata](#cobrança-imediata)
- [Cobrança Agendada](#cobrança-agendada)
- [Cobrança Recorrente](#cobrança-recorrente)
- [Webhooks](#webhooks)

---

## Fluxo Completo

### 1. Criar Conta e Login

```bash
# Registrar
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "empresa@exemplo.com",
    "password": "senha123",
    "name": "João Empresário",
    "companyName": "Minha Empresa Ltda"
  }'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "empresa@exemplo.com",
    "password": "senha123"
  }'

# Copie o access_token retornado
export TOKEN="seu-token-aqui"
```

### 2. Configurar Credenciais

```bash
curl -X PUT http://localhost:3000/api/settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "whatsapp": {
      "phoneId": "123456789",
      "wabaId": "987654321",
      "token": "EAAG..."
    },
    "mercadoPago": {
      "accessToken": "APP_USR-...",
      "publicKey": "APP_USR-..."
    }
  }'

# Testar conexões
curl -X POST http://localhost:3000/api/settings/test-whatsapp \
  -H "Authorization: Bearer $TOKEN"

curl -X POST http://localhost:3000/api/settings/test-mercadopago \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Cadastrar Cliente

```bash
curl -X POST http://localhost:3000/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Maria Silva",
    "phone": "11999887766",
    "email": "maria@exemplo.com",
    "cpf": "12345678901"
  }'

# Copie o ID do cliente retornado
export CUSTOMER_ID="uuid-do-cliente"
```

### 4. Cadastrar Produto

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Plano Premium",
    "description": "Acesso completo por 30 dias",
    "price": 149.90,
    "imageUrl": "https://exemplo.com/premium.jpg"
  }'

# Copie o ID do produto retornado
export PRODUCT_ID="uuid-do-produto"
```

### 5. Criar Template de Mensagem

```bash
curl -X POST http://localhost:3000/api/templates \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Cobrança Padrão",
    "templateName": "cobranca_padrao",
    "headerImageUrl": "https://exemplo.com/logo.jpg",
    "bodyText": "Olá {{name}}!\n\n💰 Sua cobrança de {{product_name}} foi gerada.\n\nValor: {{product_price}}\n\n{{product_description}}\n\nPague usando PIX ou link abaixo.\n\nAtenciosamente,\n{{company_name}}",
    "footerText": "Pague Zap - Pagamentos Simplificados"
  }'

# Visualizar preview
curl -X GET "http://localhost:3000/api/templates/$TEMPLATE_ID/preview" \
  -H "Authorization: Bearer $TOKEN"

# Copie o ID do template retornado
export TEMPLATE_ID="uuid-do-template"
```

---

## Cobrança Imediata

Envia a cobrança imediatamente via WhatsApp.

```bash
curl -X POST http://localhost:3000/api/charges \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "customerId": "'$CUSTOMER_ID'",
    "productId": "'$PRODUCT_ID'",
    "messageTemplateId": "'$TEMPLATE_ID'",
    "paymentMethod": "both",
    "chargeType": "immediate"
  }'
```

**Resultado:**
1. Sistema gera PIX e Link de pagamento no Mercado Pago
2. Monta a mensagem com o template
3. Envia via WhatsApp imediatamente
4. Cliente recebe com botões para copiar PIX e abrir link

---

## Cobrança Agendada

Agenda uma cobrança para ser enviada em uma data/hora específica.

```bash
curl -X POST http://localhost:3000/api/charges \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "customerId": "'$CUSTOMER_ID'",
    "productId": "'$PRODUCT_ID'",
    "messageTemplateId": "'$TEMPLATE_ID'",
    "paymentMethod": "both",
    "chargeType": "scheduled",
    "scheduledDate": "2024-04-20T10:00:00Z"
  }'
```

**Resultado:**
1. Cobrança salva com status `scheduled`
2. Job agendado criado na tabela `scheduled_jobs`
3. No horário especificado, o scheduler processa automaticamente:
   - Gera PIX e Link
   - Envia via WhatsApp
   - Atualiza status

---

## Cobrança Recorrente

Cria cobranças automaticamente todo mês no mesmo dia e horário.

```bash
curl -X POST http://localhost:3000/api/charges \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "customerId": "'$CUSTOMER_ID'",
    "productId": "'$PRODUCT_ID'",
    "messageTemplateId": "'$TEMPLATE_ID'",
    "paymentMethod": "both",
    "chargeType": "scheduled",
    "scheduledDate": "2024-04-05T10:00:00Z",
    "isRecurring": true,
    "recurringDay": 5,
    "recurringTime": "10:00"
  }'
```

**Resultado:**
1. Primeira cobrança enviada no `scheduledDate`
2. Todo dia 5 de cada mês às 10:00, o sistema:
   - Cria uma nova cobrança (clone da original)
   - Agenda para envio imediato
   - Processa automaticamente

**Exemplo de uso:** Mensalidades, assinaturas, planos recorrentes

---

## Webhooks

### Webhook do Mercado Pago

Quando um pagamento é realizado:

```json
// POST /api/webhooks/mercadopago
{
  "type": "payment",
  "data": {
    "id": "123456789"
  }
}
```

**O que acontece:**
1. Sistema busca a cobrança pelo `payment_id`
2. Consulta status no Mercado Pago
3. Atualiza status da cobrança para `paid`
4. Registra `paid_at` timestamp

### Webhook do WhatsApp

Quando uma mensagem é entregue/lida:

```json
// POST /api/webhooks/whatsapp
{
  "entry": [
    {
      "changes": [
        {
          "value": {
            "statuses": [
              {
                "id": "wamid.xxx",
                "status": "read",
                "timestamp": "1234567890"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

**O que acontece:**
1. Sistema busca a cobrança pelo `message_id`
2. Atualiza status:
   - `sent` → mensagem enviada
   - `delivered` → mensagem entregue
   - `read` → mensagem lida
3. Registra timestamps correspondentes

---

## Dashboard

### Ver Resumo

```bash
curl -X GET http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer $TOKEN"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "totalCharges": 150,
    "pendingCharges": 23,
    "sentCharges": 45,
    "paidCharges": 72,
    "expiredCharges": 8,
    "failedCharges": 2,
    "totalRevenue": 15750.00,
    "pendingRevenue": 3420.00,
    "revenueThisMonth": 4500.00,
    "conversionRate": 76.5
  }
}
```

### Ver Gráfico de Receita

```bash
curl -X GET http://localhost:3000/api/dashboard/revenue-chart \
  -H "Authorization: Bearer $TOKEN"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    { "month": "2024-01", "revenue": 3200.00 },
    { "month": "2024-02", "revenue": 4100.00 },
    { "month": "2024-03", "revenue": 4500.00 }
  ]
}
```

---

## Cenários de Uso

### 1. Academia/Gym

```javascript
// Mensalidade recorrente
{
  "chargeType": "scheduled",
  "isRecurring": true,
  "recurringDay": 5,
  "recurringTime": "08:00"
}
```

### 2. E-commerce

```javascript
// Cobrança imediata após pedido
{
  "chargeType": "immediate",
  "paymentMethod": "both"
}
```

### 3. Freelancer

```javascript
// Enviar orçamento agendado
{
  "chargeType": "scheduled",
  "scheduledDate": "2024-04-15T14:00:00Z"
}
```

### 4. SaaS

```javascript
// Renovação mensal
{
  "chargeType": "scheduled",
  "isRecurring": true,
  "recurringDay": 1,
  "recurringTime": "09:00"
}
```

---

## Dicas

### Reenviar Cobrança

Se o cliente não pagou, você pode reenviar:

```bash
curl -X POST http://localhost:3000/api/charges/$CHARGE_ID/resend \
  -H "Authorization: Bearer $TOKEN"
```

### Cancelar Cobrança

```bash
curl -X DELETE http://localhost:3000/api/charges/$CHARGE_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Listar Cobranças por Status

```bash
# Pendentes
curl -X GET "http://localhost:3000/api/charges?status=sent" \
  -H "Authorization: Bearer $TOKEN"

# Pagas
curl -X GET "http://localhost:3000/api/charges?status=paid" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Próximos Passos

- Integre com seu frontend
- Configure domínio personalizado para webhooks
- Monitore logs de erros
- Configure backup automático do Supabase
- Implemente testes automatizados

**Documentação Completa:** [README.md](README.md) | [SETUP.md](SETUP.md)
