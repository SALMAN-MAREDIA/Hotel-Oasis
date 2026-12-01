/**
 * Cloudflare Turnstile CAPTCHA verification middleware.
 * 
 * Verifies the Turnstile token sent from the client form.
 * Secret key is read from TURNSTILE_SECRET_KEY env var (never exposed to frontend).
 * 
 * Gracefully skips verification when keys are not configured (development mode).
 */

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Creates a middleware that verifies Cloudflare Turnstile CAPTCHA.
 * @param {object} options
 * @param {string} options.errorView - The EJS view to render on failure
 * @param {function} options.getTemplateData - Function(req) returning extra template data for re-render
 * @returns {function} Express middleware
 */
function verifyCaptcha({ errorView, getTemplateData }) {
  return async (req, res, next) => {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;

    // Skip verification if Turnstile is not configured (development)
    if (!secretKey) {
      return next();
    }

    const token = req.body['cf-turnstile-response'];

    if (!token) {
      const templateData = getTemplateData ? getTemplateData(req) : {};
      return res.status(400).render(errorView, {
        ...templateData,
        errors: [{ msg: 'CAPTCHA verification is required. Please complete the security check.' }],
        formData: req.body
      });
    }

    try {
      const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: secretKey,
          response: token,
          remoteip: req.ip
        })
      });

      const result = await response.json();

      if (!result.success) {
        const templateData = getTemplateData ? getTemplateData(req) : {};
        return res.status(400).render(errorView, {
          ...templateData,
          errors: [{ msg: 'CAPTCHA verification failed. Please try again.' }],
          formData: req.body
        });
      }

      next();
    } catch (err) {
      // If Turnstile service is down, log and allow the request through
      // rather than blocking legitimate users
      if (process.env.NODE_ENV !== 'production') {
        console.error('Turnstile verification error:', err.message);
      }
      next();
    }
  };
}

module.exports = { verifyCaptcha };
