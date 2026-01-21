# 🤖 Prompt para Gemini (Antigravity MCP) - Setup Supabase

Use este prompt para configurar o Supabase automaticamente via MCP do Antigravity.

---

## 📋 Prompt para o Gemini

```
Olá! Preciso que você configure um projeto Supabase para mim usando o MCP do Supabase.

### PROJETO: Pague Zap
Sistema SaaS de cobranças via WhatsApp com integração Mercado Pago.

### TAREFAS:

1. **Criar/Conectar ao Projeto Supabase**
   - Nome: "pague-zap" (ou similar disponível)
   - Região: South America (São Paulo) se possível
   - Plano: Free tier

2. **Executar as 8 migrations SQL** na ordem:

#### Migration 1: Profiles
```sql
-- Extensão da tabela auth.users com dados adicionais
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    company_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 2: Settings
```sql
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    whatsapp_phone_id TEXT,
    whatsapp_waba_id TEXT,
    whatsapp_token TEXT,
    mercadopago_access_token TEXT,
    mercadopago_public_key TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings" ON public.settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON public.settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON public.settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own settings" ON public.settings
    FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_settings_updated_at
    BEFORE UPDATE ON public.settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 3: Customers
```sql
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    cpf TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own customers" ON public.customers
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customers" ON public.customers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own customers" ON public.customers
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own customers" ON public.customers
    FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_customers_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 4: Products
```sql
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image_url TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(active);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own products" ON public.products
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own products" ON public.products
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own products" ON public.products
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own products" ON public.products
    FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 5: Message Templates
```sql
CREATE TYPE template_status AS ENUM ('draft', 'pending_approval', 'approved', 'rejected');

CREATE TABLE IF NOT EXISTS public.message_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    template_name TEXT NOT NULL,
    header_image_url TEXT NOT NULL,
    body_text TEXT NOT NULL,
    variables JSONB DEFAULT '[]'::jsonb,
    footer_text TEXT,
    status template_status DEFAULT 'draft',
    meta_template_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_templates_user_id ON public.message_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_status ON public.message_templates(status);

ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own templates" ON public.message_templates
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own templates" ON public.message_templates
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates" ON public.message_templates
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates" ON public.message_templates
    FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_message_templates_updated_at
    BEFORE UPDATE ON public.message_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 6: Charges
```sql
CREATE TYPE payment_method AS ENUM ('pix', 'link', 'both');
CREATE TYPE charge_type AS ENUM ('immediate', 'scheduled', 'recurring');
CREATE TYPE charge_status AS ENUM (
    'pending', 'scheduled', 'processing', 'sent', 'delivered',
    'read', 'paid', 'expired', 'failed', 'cancelled'
);

CREATE TABLE IF NOT EXISTS public.charges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    message_template_id UUID NOT NULL REFERENCES public.message_templates(id),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    product_name TEXT NOT NULL,
    product_price DECIMAL(10,2) NOT NULL,
    product_description TEXT,
    product_image_url TEXT,
    payment_method payment_method NOT NULL,
    charge_type charge_type NOT NULL,
    scheduled_date TIMESTAMPTZ,
    recurring_day INTEGER CHECK (recurring_day >= 1 AND recurring_day <= 28),
    recurring_time TIME,
    is_recurring BOOLEAN DEFAULT FALSE,
    pix_code TEXT,
    pix_qr_code TEXT,
    payment_link TEXT,
    mercadopago_payment_id TEXT,
    mercadopago_preference_id TEXT,
    expiration_date TIMESTAMPTZ,
    status charge_status DEFAULT 'pending',
    whatsapp_message_id TEXT,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    failed_reason TEXT,
    parent_charge_id UUID REFERENCES public.charges(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_charges_user_id ON public.charges(user_id);
CREATE INDEX IF NOT EXISTS idx_charges_customer_id ON public.charges(customer_id);
CREATE INDEX IF NOT EXISTS idx_charges_status ON public.charges(status);
CREATE INDEX IF NOT EXISTS idx_charges_charge_type ON public.charges(charge_type);
CREATE INDEX IF NOT EXISTS idx_charges_scheduled_date ON public.charges(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_charges_is_recurring ON public.charges(is_recurring);
CREATE INDEX IF NOT EXISTS idx_charges_parent_id ON public.charges(parent_charge_id);

ALTER TABLE public.charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own charges" ON public.charges
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own charges" ON public.charges
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own charges" ON public.charges
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own charges" ON public.charges
    FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_charges_updated_at
    BEFORE UPDATE ON public.charges
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Migration 7: Webhook Logs
```sql
CREATE TABLE IF NOT EXISTS public.webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed BOOLEAN DEFAULT FALSE,
    charge_id UUID REFERENCES public.charges(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_source ON public.webhook_logs(source);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_processed ON public.webhook_logs(processed);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_charge_id ON public.webhook_logs(charge_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON public.webhook_logs(created_at);

ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only service role can access webhook logs" ON public.webhook_logs
    USING (auth.jwt() ->> 'role' = 'service_role');
```

#### Migration 8: Scheduled Jobs
```sql
CREATE TABLE IF NOT EXISTS public.scheduled_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    charge_id UUID NOT NULL REFERENCES public.charges(id) ON DELETE CASCADE,
    scheduled_for TIMESTAMPTZ NOT NULL,
    job_type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    attempts INTEGER DEFAULT 0,
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    executed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_pending
    ON public.scheduled_jobs(scheduled_for, status)
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_charge_id ON public.scheduled_jobs(charge_id);

ALTER TABLE public.scheduled_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only service role can access scheduled jobs" ON public.scheduled_jobs
    USING (auth.jwt() ->> 'role' = 'service_role');
```

3. **Criar Storage Bucket para imagens de produtos**
   - Nome: `products`
   - Público: Sim
   - Configurar policies:
     - Upload: Apenas usuários autenticados
     - Read: Público
     - Delete: Apenas dono do arquivo

4. **Após configuração, me forneça:**
   - SUPABASE_URL
   - SUPABASE_ANON_KEY
   - SUPABASE_SERVICE_ROLE_KEY

Essas credenciais serão usadas no arquivo .env do projeto.

Obrigado!
```

---

## 📝 Notas

- O Gemini usará o MCP do Supabase para executar tudo automaticamente
- Ele deve retornar as 3 credenciais necessárias
- Copie e cole essas credenciais no seu arquivo `.env`

## ✅ Após receber as credenciais:

1. Atualize o arquivo `.env`:
```bash
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

2. Gere as chaves de segurança:
```bash
npm run generate-keys
```

3. Teste a conexão:
```bash
npm run check-setup
```

4. Inicie o servidor:
```bash
npm run dev
```

---

**Caminho do arquivo das migrations (caso o Gemini precise):**
`c:\Users\Michael Lima\projeto-x\supabase\migrations\`
