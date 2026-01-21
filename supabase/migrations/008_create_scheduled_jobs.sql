-- Tabela de controle de jobs agendados
CREATE TABLE IF NOT EXISTS public.scheduled_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    charge_id UUID NOT NULL REFERENCES public.charges(id) ON DELETE CASCADE,
    scheduled_for TIMESTAMPTZ NOT NULL,
    job_type TEXT NOT NULL, -- 'send_charge', 'recurring_charge'
    status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    attempts INTEGER DEFAULT 0,
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    executed_at TIMESTAMPTZ
);

-- Índice para buscar jobs pendentes
CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_pending
    ON public.scheduled_jobs(scheduled_for, status)
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_charge_id ON public.scheduled_jobs(charge_id);

-- RLS Policy
ALTER TABLE public.scheduled_jobs ENABLE ROW LEVEL SECURITY;

-- Policy para admin apenas (service role key)
CREATE POLICY "Only service role can access scheduled jobs" ON public.scheduled_jobs
    USING (auth.jwt() ->> 'role' = 'service_role');
