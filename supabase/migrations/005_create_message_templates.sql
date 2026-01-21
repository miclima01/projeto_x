-- Tipo ENUM para status de template
CREATE TYPE template_status AS ENUM ('draft', 'pending_approval', 'approved', 'rejected');

-- Tabela de templates de mensagem
CREATE TABLE IF NOT EXISTS public.message_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

    name TEXT NOT NULL, -- Nome interno para identificação
    template_name TEXT NOT NULL, -- Nome do template na Meta (snake_case)
    header_image_url TEXT NOT NULL, -- URL da imagem padrão do header
    body_text TEXT NOT NULL, -- Texto com variáveis {{variable}}
    variables JSONB DEFAULT '[]'::jsonb, -- Array de variáveis: ["name", "product_name", "price"]
    footer_text TEXT,

    status template_status DEFAULT 'draft',
    meta_template_id TEXT, -- ID após aprovação na Meta

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_templates_user_id ON public.message_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_status ON public.message_templates(status);

-- RLS Policy
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own templates" ON public.message_templates
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own templates" ON public.message_templates
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates" ON public.message_templates
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates" ON public.message_templates
    FOR DELETE USING (auth.uid() = user_id);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_message_templates_updated_at
    BEFORE UPDATE ON public.message_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
