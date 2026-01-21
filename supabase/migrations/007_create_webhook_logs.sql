-- Tabela de logs de webhooks
CREATE TABLE IF NOT EXISTS public.webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT NOT NULL, -- 'mercadopago' ou 'whatsapp'
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed BOOLEAN DEFAULT FALSE,
    charge_id UUID REFERENCES public.charges(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_webhook_logs_source ON public.webhook_logs(source);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_processed ON public.webhook_logs(processed);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_charge_id ON public.webhook_logs(charge_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON public.webhook_logs(created_at);

-- RLS desabilitado para webhooks (acessados por serviços externos)
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

-- Policy para admin apenas (service role key)
CREATE POLICY "Only service role can access webhook logs" ON public.webhook_logs
    USING (auth.jwt() ->> 'role' = 'service_role');
