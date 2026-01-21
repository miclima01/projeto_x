import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

console.log('🔍 Verificando configuração do Pague Zap...\n');

let errors = 0;
let warnings = 0;

// Verificar variáveis de ambiente obrigatórias
const requiredEnvVars = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'ENCRYPTION_KEY',
];

console.log('1. Verificando variáveis de ambiente obrigatórias:');
requiredEnvVars.forEach((envVar) => {
  if (process.env[envVar]) {
    console.log(`   ✅ ${envVar}`);
  } else {
    console.log(`   ❌ ${envVar} - FALTANDO!`);
    errors++;
  }
});
console.log('');

// Verificar variáveis opcionais
const optionalEnvVars = [
  'JWT_SECRET',
  'WEBHOOK_VERIFY_TOKEN',
  'PORT',
  'NODE_ENV',
];

console.log('2. Verificando variáveis de ambiente opcionais:');
optionalEnvVars.forEach((envVar) => {
  if (process.env[envVar]) {
    console.log(`   ✅ ${envVar}`);
  } else {
    console.log(`   ⚠️  ${envVar} - Opcional (usando padrão)`);
    warnings++;
  }
});
console.log('');

// Verificar conexão com Supabase
if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
  console.log('3. Verificando conexão com Supabase:');
  try {
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );

    // Tentar fazer uma query simples
    const { error } = await supabase.from('profiles').select('count').limit(0);

    if (error && error.code === 'PGRST204') {
      // Tabela vazia - OK
      console.log('   ✅ Conexão com Supabase estabelecida');
      console.log('   ℹ️  Tabelas criadas (vazio é normal)');
    } else if (error && error.code === '42P01') {
      // Tabela não existe
      console.log('   ⚠️  Conexão OK, mas tabelas não encontradas');
      console.log('   ℹ️  Execute as migrations SQL no Supabase Dashboard');
      warnings++;
    } else if (error) {
      console.log(`   ❌ Erro ao conectar: ${error.message}`);
      errors++;
    } else {
      console.log('   ✅ Conexão com Supabase estabelecida');
      console.log('   ✅ Tabelas criadas e acessíveis');
    }
  } catch (error) {
    console.log(`   ❌ Erro ao verificar Supabase: ${error.message}`);
    errors++;
  }
  console.log('');
} else {
  console.log('3. ⏭️  Pulando verificação do Supabase (credenciais faltando)\n');
}

// Verificar tamanho da chave de criptografia
if (process.env.ENCRYPTION_KEY) {
  console.log('4. Verificando chave de criptografia:');
  if (process.env.ENCRYPTION_KEY.length === 32) {
    console.log('   ✅ Chave de criptografia com tamanho correto (32 chars)');
  } else {
    console.log(`   ❌ Chave de criptografia deve ter 32 caracteres (atual: ${process.env.ENCRYPTION_KEY.length})`);
    console.log('   ℹ️  Execute: node scripts/generate-keys.js');
    errors++;
  }
  console.log('');
}

// Resumo
console.log('═'.repeat(50));
console.log('RESUMO:');
if (errors === 0 && warnings === 0) {
  console.log('✅ Tudo configurado corretamente!');
  console.log('');
  console.log('Próximos passos:');
  console.log('1. Configure as credenciais do Mercado Pago e WhatsApp');
  console.log('2. Inicie o servidor: npm run dev');
  console.log('3. Acesse: http://localhost:3000/health');
} else {
  if (errors > 0) {
    console.log(`❌ ${errors} erro(s) encontrado(s) - CORRIJA ANTES DE CONTINUAR`);
  }
  if (warnings > 0) {
    console.log(`⚠️  ${warnings} aviso(s) - Opcional, mas recomendado configurar`);
  }
  console.log('');
  console.log('Veja SETUP.md para mais detalhes sobre a configuração.');
}
console.log('═'.repeat(50));

process.exit(errors > 0 ? 1 : 0);
