import { supabase, supabaseAdmin } from '../../config/supabase.js';
import {
  UnauthorizedError,
  ValidationError,
  ConflictError,
} from '../../utils/errors.js';

/**
 * Serviço de autenticação
 */
class AuthService {
  /**
   * Registro de novo usuário
   */
  async register({ email, password, name, companyName }) {
    // Criar usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        throw new ConflictError('Email already registered');
      }
      throw new ValidationError(authError.message);
    }

    if (!authData.user) {
      throw new ValidationError('Failed to create user');
    }

    // Criar profile do usuário
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: authData.user.id,
        email,
        name,
        company_name: companyName || null,
      });

    if (profileError) {
      // Se falhar ao criar profile, remove o usuário do auth
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw new ValidationError('Failed to create user profile');
    }

    return {
      user: authData.user,
      session: authData.session,
    };
  }

  /**
   * Login de usuário
   */
  async login({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!data.user || !data.session) {
      throw new UnauthorizedError('Failed to authenticate');
    }

    // Busca o profile do usuário
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    return {
      user: data.user,
      profile,
      session: data.session,
    };
  }

  /**
   * Logout de usuário
   */
  async logout(token) {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new UnauthorizedError('Failed to logout');
    }

    return { success: true };
  }

  /**
   * Refresh token
   */
  async refreshToken(refreshToken) {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    return {
      session: data.session,
    };
  }

  /**
   * Obter dados do usuário autenticado
   */
  async getMe(userId) {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      throw new UnauthorizedError('User not found');
    }

    return profile;
  }

  /**
   * Atualizar perfil do usuário
   */
  async updateProfile(userId, { name, companyName }) {
    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (companyName !== undefined) updateData.company_name = companyName;

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update(updateData)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new ValidationError('Failed to update profile');
    }

    return data;
  }

  /**
   * Solicitar reset de senha
   */
  async requestPasswordReset(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.FRONTEND_URL}/reset-password`,
    });

    if (error) {
      throw new ValidationError('Failed to send reset email');
    }

    return { success: true };
  }

  /**
   * Atualizar senha
   */
  async updatePassword(userId, { currentPassword, newPassword }) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new ValidationError('Failed to update password');
    }

    return { success: true };
  }
}

export default new AuthService();
