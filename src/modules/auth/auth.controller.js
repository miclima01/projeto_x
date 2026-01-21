import authService from './auth.service.js';
import { asyncHandler } from '../../middlewares/error.middleware.js';

/**
 * Controller de autenticação
 */
class AuthController {
  /**
   * POST /api/auth/register
   * Registro de novo usuário
   */
  register = asyncHandler(async (req, res) => {
    const { email, password, name, companyName } = req.body;

    const result = await authService.register({
      email,
      password,
      name,
      companyName,
    });

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
        },
        session: result.session,
      },
      message: 'User registered successfully',
    });
  });

  /**
   * POST /api/auth/login
   * Login de usuário
   */
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const result = await authService.login({ email, password });

    res.json({
      success: true,
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
        },
        profile: result.profile,
        session: result.session,
      },
      message: 'Login successful',
    });
  });

  /**
   * POST /api/auth/logout
   * Logout de usuário
   */
  logout = asyncHandler(async (req, res) => {
    await authService.logout(req.token);

    res.json({
      success: true,
      message: 'Logout successful',
    });
  });

  /**
   * POST /api/auth/refresh
   * Refresh token
   */
  refresh = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    const result = await authService.refreshToken(refreshToken);

    res.json({
      success: true,
      data: {
        session: result.session,
      },
      message: 'Token refreshed successfully',
    });
  });

  /**
   * GET /api/auth/me
   * Obter dados do usuário autenticado
   */
  getMe = asyncHandler(async (req, res) => {
    const profile = await authService.getMe(req.user.id);

    res.json({
      success: true,
      data: profile,
    });
  });

  /**
   * PUT /api/auth/profile
   * Atualizar perfil do usuário
   */
  updateProfile = asyncHandler(async (req, res) => {
    const { name, companyName } = req.body;

    const profile = await authService.updateProfile(req.user.id, {
      name,
      companyName,
    });

    res.json({
      success: true,
      data: profile,
      message: 'Profile updated successfully',
    });
  });

  /**
   * POST /api/auth/request-password-reset
   * Solicitar reset de senha
   */
  requestPasswordReset = asyncHandler(async (req, res) => {
    const { email } = req.body;

    await authService.requestPasswordReset(email);

    res.json({
      success: true,
      message: 'Password reset email sent',
    });
  });

  /**
   * POST /api/auth/update-password
   * Atualizar senha
   */
  updatePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    await authService.updatePassword(req.user.id, {
      currentPassword,
      newPassword,
    });

    res.json({
      success: true,
      message: 'Password updated successfully',
    });
  });
}

export default new AuthController();
