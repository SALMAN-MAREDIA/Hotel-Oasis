const request = require('supertest');

// Clear Turnstile keys for testing — tests can't generate real CAPTCHA tokens
// Set to empty string (not delete) so dotenv.config() in app.js won't re-inject from .env
// The captcha middleware checks truthiness, so empty string = skip
const savedTurnstileSecret = process.env.TURNSTILE_SECRET_KEY;
const savedTurnstileSite = process.env.TURNSTILE_SITE_KEY;
const savedFormRateLimit = process.env.FORM_RATE_LIMIT_MAX;
const savedSmtpHost = process.env.SMTP_HOST;
process.env.TURNSTILE_SECRET_KEY = '';
process.env.TURNSTILE_SITE_KEY = '';
process.env.SMTP_HOST = ''; // Disable actual email sending during tests
process.env.FORM_RATE_LIMIT_MAX = '1000'; // High limit so tests don't trigger rate limiting

const app = require('./app');

afterAll(() => {
  // Restore env vars
  if (savedTurnstileSecret) process.env.TURNSTILE_SECRET_KEY = savedTurnstileSecret;
  if (savedTurnstileSite) process.env.TURNSTILE_SITE_KEY = savedTurnstileSite;
  if (savedFormRateLimit) process.env.FORM_RATE_LIMIT_MAX = savedFormRateLimit;
  if (savedSmtpHost) process.env.SMTP_HOST = savedSmtpHost;
});

// Helper: Generate anti-spam fields that pass honeypot and timing checks
// Uses a unique nonce to prevent duplicate submission detection across tests
let testNonce = 0;
function antiSpamFields() {
  testNonce++;
  return {
    website: '',                              // Honeypot: must be empty
    _formLoadedAt: String(Date.now() - 5000), // Loaded 5s ago: passes timing check
    _testNonce: String(testNonce)             // Unique per test to avoid duplicate detection
  };
}

describe('Public Pages', () => {
  test('GET / should return home page', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Hotel Oasis');
  });

  test('GET /rooms should return rooms page', async () => {
    const res = await request(app).get('/rooms');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Rooms');
  });

  test('GET /rooms/1 should return room detail page', async () => {
    const res = await request(app).get('/rooms/1');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Economy');
  });

  test('GET /rooms/999 should return 404', async () => {
    const res = await request(app).get('/rooms/999');
    expect(res.status).toBe(404);
  });

  test('GET /gallery should return gallery page', async () => {
    const res = await request(app).get('/gallery');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Gallery');
  });

  test('GET /about should return about page', async () => {
    const res = await request(app).get('/about');
    expect(res.status).toBe(200);
    expect(res.text).toContain('About');
  });

  test('GET /contact should return contact page', async () => {
    const res = await request(app).get('/contact');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Contact');
  });

  test('GET /nonexistent should return 404', async () => {
    const res = await request(app).get('/nonexistent');
    expect(res.status).toBe(404);
  });
});

describe('Health Check', () => {
  test('GET /health should return ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });
});

describe('Contact Form', () => {
  test('POST /contact with valid data should redirect', async () => {
    const res = await request(app)
      .post('/contact')
      .type('form')
      .send({
        ...antiSpamFields(),
        name: 'Test User',
        email: 'test@example.com',
        phone: '1234567890',
        subject: 'Test Subject',
        message: 'This is a test message for contact form validation'
      });
    expect(res.status).toBe(302);
  });

  test('POST /contact with invalid data should return 400', async () => {
    const res = await request(app)
      .post('/contact')
      .type('form')
      .send({ ...antiSpamFields(), name: '', email: 'invalid', subject: '', message: '' });
    expect(res.status).toBe(400);
  });

  test('POST /contact with honeypot filled should be rejected', async () => {
    const res = await request(app)
      .post('/contact')
      .type('form')
      .send({
        website: 'http://spam.com',  // Honeypot filled = bot
        _formLoadedAt: String(Date.now() - 5000),
        name: 'Spammer',
        email: 'spam@example.com',
        phone: '1234567890',
        subject: 'Spam',
        message: 'Buy now!'
      });
    expect(res.status).toBe(400);
  });

  test('POST /contact submitted too fast should be rejected', async () => {
    const res = await request(app)
      .post('/contact')
      .type('form')
      .send({
        website: '',
        _formLoadedAt: String(Date.now()),  // Submitted instantly = bot
        name: 'Fast Bot',
        email: 'bot@example.com',
        phone: '1234567890',
        subject: 'Too Fast',
        message: 'Submitted instantly by a bot script'
      });
    expect(res.status).toBe(400);
  });
});

describe('Booking', () => {
  test('GET /booking/1 should return booking form', async () => {
    const res = await request(app).get('/booking/1');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Reservation');
  });

  test('GET /booking/999 should return 404', async () => {
    const res = await request(app).get('/booking/999');
    expect(res.status).toBe(404);
  });

  test('POST /booking/1 with valid data should create booking', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);

    const res = await request(app)
      .post('/booking/1')
      .type('form')
      .send({
        ...antiSpamFields(),
        guest_name: 'Test Guest',
        guest_email: 'guest@example.com',
        guest_phone: '9876543210',
        check_in: tomorrow.toISOString().split('T')[0],
        check_out: dayAfter.toISOString().split('T')[0],
        guests: 2,
        special_requests: 'None'
      });
    expect(res.status).toBe(200);
    expect(res.text).toContain('Booking Has Been Sent');
  });

  test('POST /booking/1 with invalid data should return 400', async () => {
    const res = await request(app)
      .post('/booking/1')
      .type('form')
      .send({ ...antiSpamFields(), guest_name: '', guest_email: 'invalid', guest_phone: '', check_in: '', check_out: '', guests: 0 });
    expect(res.status).toBe(400);
  });

  test('Booking form should have Reserve Room button', async () => {
    const res = await request(app).get('/booking/1');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Reserve Room');
  });
});

describe('Admin Routes Removed', () => {
  test('GET /admin/login should return 404', async () => {
    const res = await request(app).get('/admin/login');
    expect(res.status).toBe(404);
  });

  test('GET /admin/dashboard should return 404', async () => {
    const res = await request(app).get('/admin/dashboard');
    expect(res.status).toBe(404);
  });
});

describe('WhatsApp Integration', () => {
  test('Home page should contain WhatsApp link', async () => {
    const res = await request(app).get('/');
    expect(res.text).toContain('wa.me');
    expect(res.text).toContain('whatsapp');
  });
});

describe('Responsive Markup', () => {
  test('home page should include responsive hero and feature grid classes', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('hero-row');
    expect(res.text).toContain('col-lg-3 col-md-6 col-sm-6 col-12');
  });
});

describe('Security Headers', () => {
  test('Response should include security headers', async () => {
    const res = await request(app).get('/');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['referrer-policy']).toBeDefined();
  });

  test('x-powered-by should not be exposed', async () => {
    const res = await request(app).get('/');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('Anti-Spam Protection', () => {
  test('Contact form should include honeypot field', async () => {
    const contactRes = await request(app).get('/contact');
    expect(contactRes.status).toBe(200);
    expect(contactRes.text).toContain('name="website"');
    expect(contactRes.text).toContain('_formLoadedAt');
  });

  test('Booking form should include honeypot field', async () => {
    const bookingRes = await request(app).get('/booking/1');
    expect(bookingRes.status).toBe(200);
    expect(bookingRes.text).toContain('name="website"');
    expect(bookingRes.text).toContain('_formLoadedAt');
  });
});

describe('SEO Files', () => {
  test('robots.txt should be accessible', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.text).toContain('User-agent');
    expect(res.text).toContain('Sitemap');
  });

  test('sitemap.xml should be accessible', async () => {
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<urlset');
  });
});

describe('Security and Rate Limiting', () => {
  test('POST /contact should return 429 after rate limit is exceeded', async () => {
    const originalEnv = { ...process.env };
    jest.resetModules();
    process.env = {
      ...originalEnv,
      FORM_RATE_LIMIT_MAX: '1',
      FORM_RATE_LIMIT_WINDOW_MS: '60000',
      TURNSTILE_SECRET_KEY: '',
      TURNSTILE_SITE_KEY: ''
    };

    const limitedApp = require('./app');
    const payload = {
      ...antiSpamFields(),
      name: 'Rate Limit Test User',
      email: 'ratelimit@example.com',
      phone: '1234567890',
      subject: 'Rate Limit Test',
      message: 'Testing rate limiting functionality for contact forms'
    };

    const first = await request(limitedApp).post('/contact').type('form').send(payload);
    expect(first.status).toBe(302);

    const second = await request(limitedApp).post('/contact').type('form').send({
      ...antiSpamFields(),
      name: 'Rate Limit Test User 2',
      email: 'ratelimit2@example.com',
      phone: '1234567890',
      subject: 'Rate Limit Test 2',
      message: 'Second rate limit test submission'
    });
    expect(second.status).toBe(429);
    expect(second.text).toContain('Too many form submissions');

    process.env = originalEnv;
  }, 30000);
});
