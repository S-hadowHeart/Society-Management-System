const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/token');
const { sendMail } = require('../utils/mailer');
const env = require('../config/env');

const REFRESH_COOKIE = 'refreshToken';
const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

function buildTokens(user) {
  const payload = { sub: user.id, role: user.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

// POST /auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const { accessToken, refreshToken } = buildTokens(user);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: await bcrypt.hash(refreshToken, 10) },
  });

  await req.audit('LOGIN', 'AUTH');

  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
  return new ApiResponse(200, {
    accessToken,
    user: { id: user.id, email: user.email, role: user.role },
  }, 'Logged in successfully').send(res);
});

// POST /auth/logout
const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { refreshToken: null },
    });
    await req.audit('LOGOUT', 'AUTH');
  }
  res.clearCookie(REFRESH_COOKIE, cookieOptions);
  return new ApiResponse(200, null, 'Logged out successfully').send(res);
});

// POST /auth/refresh-token
const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] || req.body.refreshToken;
  if (!token) throw ApiError.unauthorized('Refresh token missing');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user || !user.isActive || !user.refreshToken) {
    throw ApiError.unauthorized('Session no longer valid');
  }

  const isSameToken = await bcrypt.compare(token, user.refreshToken);
  if (!isSameToken) {
    // Possible token reuse / theft - invalidate the stored token defensively.
    await prisma.user.update({ where: { id: user.id }, data: { refreshToken: null } });
    throw ApiError.unauthorized('Session no longer valid, please log in again');
  }

  const tokens = buildTokens(user);
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: await bcrypt.hash(tokens.refreshToken, 10) },
  });

  res.cookie(REFRESH_COOKIE, tokens.refreshToken, cookieOptions);
  return new ApiResponse(200, { accessToken: tokens.accessToken }, 'Token refreshed').send(res);
});

// POST /auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // Always respond the same way to avoid leaking which emails are registered.
  const genericResponse = () =>
    new ApiResponse(200, null, 'If that email is registered, a reset link has been sent').send(res);

  if (!user) return genericResponse();

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    },
  });

  const resetUrl = `${env.frontendUrl}/reset-password?token=${rawToken}`;
  await sendMail({
    to: user.email,
    subject: 'Password Reset Request',
    html: `<p>You requested a password reset.</p><p><a href="${resetUrl}">Click here to reset your password</a>. This link expires in 1 hour.</p><p>If you did not request this, you can ignore this email.</p>`,
  });

  return genericResponse();
});

// POST /auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await prisma.user.findFirst({
    where: {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { gt: new Date() },
    },
  });

  if (!user) throw ApiError.badRequest('Reset token is invalid or has expired');

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      refreshToken: null, // force re-login everywhere
    },
  });

  return new ApiResponse(200, null, 'Password has been reset successfully').send(res);
});

// POST /auth/change-password (authenticated)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) throw ApiError.badRequest('Current password is incorrect');

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword, refreshToken: null },
  });

  await req.audit('CHANGED_PASSWORD', 'AUTH');
  return new ApiResponse(200, null, 'Password changed successfully').send(res);
});

// GET /auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      resident: true,
      committeeMember: true,
    },
  });
  return new ApiResponse(200, user).send(res);
});

module.exports = {
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
};
