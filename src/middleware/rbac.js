const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');

/**
 * Restricts access to the listed roles. Must run after `authenticate`.
 * Usage: authorize('ADMIN'), authorize('ADMIN', 'COMMITTEE')
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Role '${req.user.role}' is not permitted to perform this action`
        )
      );
    }
    next();
  };
}

/**
 * For actions Admins can always do, and Committee members can do
 * ONLY if their profile has canPublishAnnouncement = true.
 * (Used for announcement creation, per the spec.)
 */
const authorizeAnnouncementCreation = asyncHandler(async (req, res, next) => {
  if (req.user.role === 'ADMIN') return next();

  if (req.user.role === 'COMMITTEE') {
    const member = await prisma.committeeMember.findUnique({
      where: { userId: req.user.id },
      select: { canPublishAnnouncement: true },
    });
    if (member && member.canPublishAnnouncement) return next();
    throw ApiError.forbidden(
      'You do not have permission to publish announcements'
    );
  }

  throw ApiError.forbidden('Only Admin or authorized Committee members may publish announcements');
});

module.exports = { authorize, authorizeAnnouncementCreation };
