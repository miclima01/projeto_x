import { supabase } from '../config/supabase.js';
import { UnauthorizedError } from '../utils/errors.js';

/**
 * Middleware de autenticação
 * Verifica se o usuário está autenticado via token JWT do Supabase
 */
export async function authMiddleware(req, res, next) {
  try {
    // Extrai o token do header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.substring(7); // Remove "Bearer "

    // Verifica o token com o Supabase
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      throw new UnauthorizedError('Invalid or expired token');
    }

    // Adiciona o usuário e o token ao request
    req.user = user;
    req.token = token;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware opcional de autenticação
 * Não bloqueia se não houver token, apenas adiciona user ao req se houver
 */
export async function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);

      const {
        data: { user },
      } = await supabase.auth.getUser(token);

      if (user) {
        req.user = user;
        req.token = token;
      }
    }

    next();
  } catch (error) {
    // Em caso de erro, apenas continue sem autenticação
    next();
  }
}
