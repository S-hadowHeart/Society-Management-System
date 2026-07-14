const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

/**
 * Sends an email. Failures are logged but do not throw, so that
 * (for example) a password-reset request doesn't 500 just because
 * SMTP is temporarily unavailable.
 */
async function sendMail({ to, subject, html }) {
  try {
    await getTransporter().sendMail({
      from: `"Society Management" <${env.smtp.user}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to send email:', err.message);
  }
}

module.exports = { sendMail };
