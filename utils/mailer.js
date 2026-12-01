/**
 * Email utility — Singleton transporter with security hardening.
 * 
 * Security features:
 * - Single transporter instance (connection pooling)
 * - TLS certificate validation enforced
 * - Connection and greeting timeouts
 * - Email header injection prevention
 * 
 * For production at scale, consider migrating to a dedicated service:
 * - Resend (https://resend.com)
 * - Amazon SES
 * - SendGrid
 * Gmail has daily sending limits (~500/day) which may be hit by a busy hotel.
 * 
 * DNS Records (configure with your domain registrar):
 * - SPF: Add TXT record: v=spf1 include:_spf.google.com ~all
 * - DKIM: Follow Gmail/Google Workspace DKIM setup
 * - DMARC: Add TXT record: v=DMARC1; p=quarantine; rua=mailto:your@email.com
 */

const nodemailer = require('nodemailer');

const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL;

// Singleton transporter — created once, reused for all emails
let _transporter = null;

function getMailTransporter() {
  if (_transporter) return _transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    _transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: true // Enforce valid TLS certificates
      },
      connectionTimeout: 10000, // 10s connection timeout
      greetingTimeout: 10000,   // 10s greeting timeout
      socketTimeout: 30000,     // 30s socket timeout
      pool: true,               // Use connection pooling
      maxConnections: 3,        // Limit concurrent connections
      maxMessages: 50           // Messages per connection before reconnect
    });
    return _transporter;
  }
  return null;
}

function getFromAddress() {
  return process.env.SMTP_FROM || process.env.SMTP_USER;
}

/**
 * Sanitize a string for use in email headers to prevent header injection attacks.
 * Strips carriage returns, newlines, and null bytes that could inject additional headers.
 * @param {string} value - The header value to sanitize
 * @returns {string} Sanitized header value
 */
function sanitizeEmailHeader(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\0]/g, '').trim();
}

module.exports = { getMailTransporter, getFromAddress, sanitizeEmailHeader, NOTIFICATION_EMAIL };
