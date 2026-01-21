import { AppError } from '../utils/errors.js';
import { config } from '../config/env.js';

/**
 * Middleware de tratamento de erros
 * Deve ser o último middleware registrado
 */
export function errorMiddleware(err, req, res, next) {
  // Define valores padrão
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let isOperational = err.isOperational || false;

  // Log do erro (em produção, enviar para serviço de monitoramento)
  if (config.api.env === 'development') {
    console.error('Error:', {
      message: err.message,
      stack: err.stack,
      statusCode,
      isOperational,
    });
  } else {
    console.error('Error:', {
      message: err.message,
      statusCode,
      isOperational,
    });
  }

  // Tratamento de erros específicos do Supabase
  if (err.code) {
    switch (err.code) {
      case '23505': // Unique violation
        statusCode = 409;
        message = 'Resource already exists';
        break;
      case '23503': // Foreign key violation
        statusCode = 400;
        message = 'Referenced resource not found';
        break;
      case '23502': // Not null violation
        statusCode = 400;
        message = 'Required field is missing';
        break;
    }
  }

  // Resposta de erro
  const response = {
    success: false,
    error: {
      message,
      statusCode,
    },
  };

  // Em desenvolvimento, inclui stack trace
  if (config.api.env === 'development' && err.stack) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

/**
 * Middleware para rotas não encontradas (404)
 */
export function notFoundMiddleware(req, res, next) {
  res.status(404).json({
    success: false,
    error: {
      message: 'Route not found',
      statusCode: 404,
    },
  });
}

/**
 * Wrapper para async handlers
 * Evita try/catch em todos os controllers
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
