-- Tipos ENUM para cobranças
CREATE TYPE payment_method AS ENUM ('pix', 'link', 'both');
CREATE TYPE charge_type AS ENUM ('immediate', 'scheduled', 'recurring');
CREATE TYPE charge_status AS ENUM (
    'pending',      -- Aguardando processamento
    'scheduled',    -- Agendada para envio futuro
    'processing',   -- Gerando pagamento
    'sent',         -- Enviada via WhatsApp
    'delivered',    -- Entregue (confirmação WhatsApp)
    'read',         -- Lida pelo cliente
    'paid',         -- Paga
    'expired',      -- Expirada
    'failed',       -- Falha no envio ou geração
    'cancelled'     -- Cancelada
);

-- Tabela de cobranças (TABELA PRINCIPAL)
CREATE TABLE IF NOT EXISTS public.charges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    message_template_id UUID NOT NULL REFERENCES public.message_templates(id),

    -- Snapshot dos dados no momento da criação (para histórico)
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    product_name TEXT NOT NULL,
    product_price DECIMAL(10,2) NOT NULL,
    product_description TEXT,
    product_image_url TEXT,

    -- Configurações de pagamento
    payment_method payment_method NOT NULL,

    -- Tipo de cobrança e agendamento
    charge_type charge_type NOT NULL,
    scheduled_date TIMESTAMPTZ, -- Para agendadas
    recurring_day INTEGER CHECK (recurring_day >= 1 AND recurring_day <= 28), -- Dia do mês
    recurring_time TIME, -- Horário HH:MM
    is_recurring BOOLEAN DEFAULT FALSE,

    -- Dados do pagamento gerado (Mercado Pago)
    pix_code TEXT, -- Código PIX copia e cola
    pix_qr_code TEXT, -- QR Code em base64
    payment_link TEXT, -- Link de pagamento
    mercadopago_payment_id TEXT, -- ID do pagamento no MP
    mercadopago_preference_id TEXT, -- ID da preferência (para links)
    expiration_date TIMESTAMPTZ, -- Data de expiração

    -- Status e rastreamento
    status charge_status DEFAULT 'pending',
    whatsapp_message_id TEXT, -- ID da mensagem enviada
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    failed_reason TEXT,

    -- Para cobranças recorrentes (referência ao "pai")
    parent_charge_id UUID REFERENCES public.charges(id),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_charges_user_id ON public.charges(user_id);
CREATE INDEX IF NOT EXISTS idx_charges_customer_id ON public.charges(customer_id);
CREATE INDEX IF NOT EXISTS idx_charges_status ON public.charges(status);
CREATE INDEX IF NOT EXISTS idx_charges_charge_type ON public.charges(charge_type);
CREATE INDEX IF NOT EXISTS idx_charges_scheduled_date ON public.charges(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_charges_is_recurring ON public.charges(is_recurring);
CREATE INDEX IF NOT EXISTS idx_charges_parent_id ON public.charges(parent_charge_id);

-- RLS Policy
ALTER TABLE public.charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own charges" ON public.charges
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own charges" ON public.charges
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own charges" ON public.charges
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own charges" ON public.charges
    FOR DELETE USING (auth.uid() = user_id);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_charges_updated_at
    BEFORE UPDATE ON public.charges
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
