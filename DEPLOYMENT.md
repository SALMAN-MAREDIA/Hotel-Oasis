# Hotel Oasis — Production Deployment Guide

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** 9+
- A domain name with DNS access (for SSL, SPF, DKIM, DMARC)
- A Cloudflare account (for Turnstile CAPTCHA)
- A Gmail account with App Password (or dedicated email service)

---

## 1. Environment Variables

Copy `.env.example` to `.env` and fill in all values:

```bash
cp .env.example .env
```

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Must be `production` for prod | `production` |
| `TRUST_PROXY` | Set to `true` behind reverse proxy | `true` |
| `SITE_URL` | Your production domain | `https://www.hoteloasisindia.in` |
| `NOTIFICATION_EMAIL` | Email to receive form submissions | `info@hoteloasisindia.in` |
| `SMTP_HOST` | SMTP server | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_SECURE` | Use TLS directly (port 465) | `false` |
| `SMTP_USER` | SMTP username | `your@gmail.com` |
| `SMTP_PASS` | SMTP password (App Password for Gmail) | `xxxx xxxx xxxx xxxx` |
| `SMTP_FROM` | From address | `"Hotel Oasis <your@gmail.com>"` |
| `TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key | `0x4AAAAAAA...` |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret key | `0x4AAAAAAA...` |

---

## 2. Cloudflare Turnstile Setup

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **Turnstile** in the sidebar
3. Click **Add Widget**
4. Enter your domain name (e.g., `hoteloasisindia.in`)
5. Choose widget mode: **Managed** (recommended)
6. Copy the **Site Key** and **Secret Key** to your `.env` file

> **Note**: Without Turnstile keys configured, the CAPTCHA will be automatically skipped (useful for local development). In production, always configure keys.

---

## 3. Gmail App Password Setup

1. Enable **2-Step Verification** on your Google Account
2. Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Select app: **Mail**, device: **Other** (enter "Hotel Oasis")
4. Copy the 16-character password to `SMTP_PASS` in `.env`

### For Production at Scale

Gmail has a daily sending limit of ~500 emails. For high traffic, migrate to:
- **[Resend](https://resend.com)** — Modern, developer-friendly
- **[Amazon SES](https://aws.amazon.com/ses/)** — Very cost-effective at scale
- **[SendGrid](https://sendgrid.com)** — Established, reliable

---

## 4. DNS Records (Email Authentication)

Configure these DNS records with your domain registrar to prevent emails being marked as spam:

### SPF (Sender Policy Framework)
```
Type: TXT
Host: @
Value: v=spf1 include:_spf.google.com ~all
```

### DKIM (DomainKeys Identified Mail)
Follow [Google Workspace DKIM setup](https://support.google.com/a/answer/174124) or your email provider's instructions.

### DMARC
```
Type: TXT
Host: _dmarc
Value: v=DMARC1; p=quarantine; rua=mailto:your@email.com
```

---

## 5. Reverse Proxy (Nginx)

Recommended Nginx configuration for production:

```nginx
server {
    listen 80;
    server_name www.hoteloasisindia.in hoteloasisindia.in;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name www.hoteloasisindia.in;

    ssl_certificate /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    # Security headers (Helmet handles most, but Nginx adds HSTS at proxy level)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static file caching
    location /css/ {
        proxy_pass http://127.0.0.1:3000;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }

    location /js/ {
        proxy_pass http://127.0.0.1:3000;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }

    location /images/ {
        proxy_pass http://127.0.0.1:3000;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### SSL Certificate (Let's Encrypt)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d hoteloasisindia.in -d www.hoteloasisindia.in
```

---

## 6. Process Manager (PM2)

Use PM2 to keep the server running and auto-restart on crashes:

```bash
# Install PM2 globally
npm install -g pm2

# Start the app
pm2 start server.js --name "hotel-oasis" --env production

# Auto-start on server reboot
pm2 startup
pm2 save

# View logs
pm2 logs hotel-oasis

# Monitor
pm2 monit
```

---

## 7. Deployment Steps

```bash
# 1. Clone/pull latest code
git pull origin main

# 2. Install production dependencies only
npm ci --production

# 3. Verify environment
cat .env  # Ensure all variables are set

# 4. Test locally
node server.js
# Visit http://localhost:3000 — verify pages load

# 5. Start with PM2
pm2 restart hotel-oasis || pm2 start server.js --name "hotel-oasis"
```

---

## 8. Health Check

The app exposes a `/health` endpoint for monitoring:

```bash
curl https://www.hoteloasisindia.in/health
# Returns: {"status":"ok","timestamp":"2026-07-25T14:55:00.000Z"}
```

Use this with uptime monitors like:
- [UptimeRobot](https://uptimerobot.com) (free)
- [Better Uptime](https://betteruptime.com)
- AWS CloudWatch

---

## 9. Security Checklist

Before going live, verify:

- [ ] `.env` file is NOT in Git (`git status` should not show it)
- [ ] `NODE_ENV=production` is set
- [ ] Turnstile CAPTCHA keys are configured and working
- [ ] SMTP credentials are valid (test by submitting a form)
- [ ] SPF, DKIM, DMARC DNS records are set
- [ ] HTTPS is enforced (HTTP redirects to HTTPS)
- [ ] `TRUST_PROXY=true` if behind a reverse proxy
- [ ] Rate limiting is configured appropriately
- [ ] `/health` endpoint responds with `{"status":"ok"}`
- [ ] Error pages show friendly messages (no stack traces)
- [ ] Browser DevTools → Network shows security headers (CSP, HSTS, X-Frame-Options)
- [ ] `robots.txt` and `sitemap.xml` are accessible
- [ ] No sensitive data in browser console or page source

---

## 10. Monitoring & Logging

In production, the app outputs structured JSON logs:

```json
{"level":"error","timestamp":"2026-07-25T14:55:00.000Z","status":500,"message":"...","path":"/contact","method":"POST"}
```

Pipe these to a log aggregator:
- **PM2 logs**: `pm2 logs hotel-oasis --lines 100`
- **File-based**: Redirect stdout to a file with PM2 or systemd
- **Cloud**: Use services like Papertrail, Logtail, or Datadog

---

## 11. Backup Strategy

Because this application relies on a stateless design with no active database, the backup strategy is simple and highly effective:

1. **Codebase**: Ensure your complete repository is pushed securely to your remote Git provider (e.g., GitHub, GitLab).
2. **Environment Variables**: Securely back up your `.env` file (e.g., in a secure password manager or encrypted vault). Never commit this file to Git.
3. **Server Configuration**: Document and backup any custom Nginx configurations or Let's Encrypt SSL setups.

In the event of a server failure, you can perfectly restore the application by cloning the repository, restoring the `.env` file, and running `npm ci --production`.
