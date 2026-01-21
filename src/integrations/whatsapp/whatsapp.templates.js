import { SYSTEM_VARIABLES } from '../../config/constants.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

/**
 * Montar payload de template para WhatsApp
 */
export function buildPaymentMessage(charge, template, settings) {
  const components = [];

  // Header com imagem
  components.push({
    type: 'header',
    parameters: [
      {
        type: 'image',
        image: {
          link: charge.product_image_url || template.header_image_url,
        },
      },
    ],
  });

  // Body com variáveis
  const bodyParams = [];

  // Mapear cada variável do template
  if (template.variables && Array.isArray(template.variables)) {
    template.variables.forEach((variable) => {
      let value = '';

      switch (variable) {
        case '{{name}}':
          value = charge.customer_name;
          break;
        case '{{product_name}}':
          value = charge.product_name;
          break;
        case '{{product_price}}':
          value = formatCurrency(charge.product_price);
          break;
        case '{{product_description}}':
          value = charge.product_description || '';
          break;
        case '{{due_date}}':
          value = formatDate(charge.expiration_date);
          break;
        case '{{company_name}}':
          value = settings.company_name || '';
          break;
        default:
          value = '';
      }

      bodyParams.push({ type: 'text', text: value });
    });
  }

  components.push({
    type: 'body',
    parameters: bodyParams,
  });

  // Botões de ação (pagamento)
  const buttons = [];

  // Botão PIX (copy_code)
  if (
    (charge.payment_method === 'pix' || charge.payment_method === 'both') &&
    charge.pix_code
  ) {
    buttons.push({
      type: 'button',
      sub_type: 'copy_code',
      index: buttons.length,
      parameters: [
        {
          type: 'coupon_code',
          coupon_code: charge.pix_code,
        },
      ],
    });
  }

  // Botão Link (url)
  if (
    (charge.payment_method === 'link' || charge.payment_method === 'both') &&
    charge.payment_link
  ) {
    buttons.push({
      type: 'button',
      sub_type: 'url',
      index: buttons.length,
      parameters: [
        {
          type: 'text',
          text: charge.payment_link,
        },
      ],
    });
  }

  if (buttons.length > 0) {
    components.push(...buttons);
  }

  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: charge.customer_phone,
    type: 'template',
    template: {
      name: template.template_name,
      language: { code: 'pt_BR' },
      components,
    },
  };
}

/**
 * Substituir variáveis em texto
 */
export function replaceVariables(text, charge, settings) {
  const replacements = {
    '{{name}}': charge.customer_name,
    '{{product_name}}': charge.product_name,
    '{{product_price}}': formatCurrency(charge.product_price),
    '{{product_description}}': charge.product_description || '',
    '{{due_date}}': formatDate(charge.expiration_date),
    '{{company_name}}': settings.company_name || '',
  };

  let result = text;
  Object.entries(replacements).forEach(([variable, value]) => {
    result = result.replace(new RegExp(variable, 'g'), value);
  });

  return result;
}
