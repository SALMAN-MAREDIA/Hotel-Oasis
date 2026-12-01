/**
 * Anti-spam middleware: Honeypot, duplicate submission prevention, and timing check.
 * 
 * Three layers of bot detection:
 * 1. Honeypot: Hidden field that bots fill but humans don't see
 * 2. Duplicate prevention: Blocks identical re-submissions within a window
 * 3. Timing: Rejects forms submitted too fast (< 2 seconds)
 */

const crypto = require('crypto');

// In-memory store for duplicate prevention (resets on server restart — acceptable for small traffic)
const submissionStore = new Map();
const DUPLICATE_WINDOW_MS = 60 * 1000; // 60 seconds
const MIN_SUBMIT_TIME_MS = 2000; // 2 seconds minimum

// Cleanup old entries every 5 minutes to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of submissionStore) {
    if (now - timestamp > DUPLICATE_WINDOW_MS) {
      submissionStore.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Creates anti-spam middleware.
 * @param {object} options
 * @param {string} options.errorView - The EJS view to render on failure
 * @param {function} options.getTemplateData - Function(req) returning extra template data
 * @returns {function} Express middleware
 */
function antiSpam({ errorView, getTemplateData }) {
  return (req, res, next) => {
    // 1. Honeypot check — if the hidden "website" field is filled, it's a bot
    if (req.body.website && req.body.website.trim() !== '') {
      // Silently reject — don't reveal why (confuses bots)
      const templateData = getTemplateData ? getTemplateData(req) : {};
      return res.status(400).render(errorView, {
        ...templateData,
        errors: [{ msg: 'Your submission could not be processed. Please try again.' }],
        formData: req.body
      });
    }

    // 2. Timing check — forms submitted too fast are likely bots
    const formLoadedAt = parseInt(req.body._formLoadedAt, 10);
    if (formLoadedAt && !isNaN(formLoadedAt)) {
      const elapsed = Date.now() - formLoadedAt;
      if (elapsed < MIN_SUBMIT_TIME_MS) {
        const templateData = getTemplateData ? getTemplateData(req) : {};
        return res.status(400).render(errorView, {
          ...templateData,
          errors: [{ msg: 'Please take a moment to fill out the form before submitting.' }],
          formData: req.body
        });
      }
    }

    // 3. Duplicate submission prevention
    // Create a hash of the form data (excluding CAPTCHA tokens, timestamps, and honeypot)
    const formFields = { ...req.body };
    delete formFields['cf-turnstile-response'];
    delete formFields._formLoadedAt;
    delete formFields.website;

    const submissionHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(formFields) + (req.ip || ''))
      .digest('hex');

    const lastSubmission = submissionStore.get(submissionHash);
    if (lastSubmission && (Date.now() - lastSubmission) < DUPLICATE_WINDOW_MS) {
      const templateData = getTemplateData ? getTemplateData(req) : {};
      return res.status(429).render(errorView, {
        ...templateData,
        errors: [{ msg: 'This submission has already been received. Please wait before submitting again.' }],
        formData: req.body
      });
    }

    // Store this submission
    submissionStore.set(submissionHash, Date.now());

    next();
  };
}

module.exports = { antiSpam };
