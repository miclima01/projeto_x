import crypto from 'crypto';

console.log('🔑 Gerando chaves para o Pague Zap...\n');

// Gerar chave de criptografia (32 caracteres)
const encryptionKey = crypto.randomBytes(16).toString('hex');
console.log('ENCRYPTION_KEY (adicione ao .env):');
console.log(encryptionKey);
console.log('');

// Gerar JWT secret
const jwtSecret = crypto.randomBytes(32).toString('hex');
console.log('JWT_SECRET (adicione ao .env):');
console.log(jwtSecret);
console.log('');

// Gerar Webhook Verify Token
const webhookToken = crypto.randomBytes(16).toString('hex');
console.log('WEBHOOK_VERIFY_TOKEN (adicione ao .env):');
console.log(webhookToken);
console.log('');

console.log('✅ Chaves geradas com sucesso!');
console.log('');
console.log('Copie as chaves acima e cole no seu arquivo .env');
