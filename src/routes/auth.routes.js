const express = require('express');
const router = express.Router();

const {
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
} = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} = require('../validators/auth.validator');

router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/logout', authenticate, logout);
router.post('/refresh-token', authLimiter, refreshToken);
router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), resetPassword);
router.post('/change-password', authenticate, validate({ body: changePasswordSchema }), changePassword);
router.get('/me', authenticate, getMe);

module.exports = router;
