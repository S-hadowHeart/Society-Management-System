const prisma = require('../config/db');

/**
 * Records an entry in the audit log. Never throws - a logging
 * failure should never break the primary request flow.
 *
 * @param {object} params
 * @param {number|null} params.userId
 * @param {string} params.action    e.g. "CREATED_RESIDENT"
 * @param {string} params.module    e.g. "RESIDENT"
 * @param {string|null} params.ip
 */
async function recordAudit({ userId = null, action, module, ip = null }) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, module, ip },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to write audit log:', err.message);
  }
}

/**
 * Express middleware factory - attaches req.audit(action, module) for
 * convenient use inside controllers, auto-filling userId/ip from the request.
 */
function auditMiddleware(req, res, next) {
  req.audit = (action, module) =>
    recordAudit({
      userId: req.user ? req.user.id : null,
      action,
      module,
      ip: req.ip,
    });
  next();
}

module.exports = { recordAudit, auditMiddleware };
