# 🏨 Hotel Oasis – Hotel Management System

A modern, responsive hotel website developed for **Hotel Oasis, Mumbai**, using Node.js, Express.js and EJS. The website allows visitors to explore hotel rooms, view the gallery, learn about the hotel, submit booking requests and contact the hotel directly.

---

## 📌 Project Overview

Hotel Oasis is a web-based hotel management and booking enquiry system designed to provide visitors with a simple and convenient way to explore hotel facilities and request room reservations online.

The application includes a responsive user interface, server-side form validation, email notifications, security middleware and WhatsApp integration.

## ✨ Features

- **Home Page:** Attractive landing page with hotel information and highlights.
- **Rooms & Accommodation:** Browse available room categories and pricing.
- **Room Booking:** Submit room reservation requests through an online booking form.
- **Email Notifications:** Booking requests and contact form submissions are sent to the hotel owner's email.
- **Gallery:** Explore hotel images and facilities.
- **About Us:** Learn more about Hotel Oasis.
- **Contact Us:** Contact the hotel through the website.
- **WhatsApp Integration:** Floating WhatsApp button for quick communication.
- **Responsive Design:** Optimized for desktops, tablets and mobile devices.
- **Security:** Helmet, server-side validation, session management and rate limiting.
- **Spam Protection:** Additional anti-spam and CAPTCHA middleware.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Backend | Node.js, Express.js 5 |
| Frontend | HTML5, CSS3, JavaScript |
| Template Engine | EJS |
| UI Framework | Bootstrap 5 |
| Icons | Bootstrap Icons |
| Email Service | Nodemailer, SMTP / Gmail |
| Security | Helmet, express-validator |
| Rate Limiting | express-rate-limit |
| Sessions | express-session |
| Testing | Node.js Test Runner |

---

## 📂 Project Structure

```text
Hotel-Oasis/
│
├── data/
│   └── rooms.js
│
├── middleware/
│   ├── antispam.js
│   ├── captcha.js
│   └── errorHandler.js
│
├── public/
│   ├── css/
│   ├── images/
│   ├── js/
│   ├── robots.txt
│   └── sitemap.xml
│
├── routes/
│   ├── booking.js
│   └── pages.js
│
├── utils/
│   └── mailer.js
│
├── views/
│   ├── partials/
│   │   └── header.ejs
│   ├── about.ejs
│   ├── booking.ejs
│   ├── contact.ejs
│   ├── gallery.ejs
│   ├── index.ejs
│   ├── room-detail.ejs
│   └── rooms.ejs
│
├── .env.example
├── .gitignore
├── app.js
├── app.test.js
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

---

## 🚀 Getting Started

Follow these instructions to download and run the project locally.

### 1. Prerequisites

Make sure you have installed:

- [Node.js 18 or later](https://nodejs.org/)
- npm (included with Node.js)
- Git

### 2. Clone the Repository

```bash
git clone https://github.com/SALMAN-MAREDIA/Hotel-Oasis.git
```

### 3. Navigate to the Project Folder

```bash
cd Hotel-Oasis
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Configure Environment Variables

Create a `.env` file in the project root directory.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and configure the required environment variables.

```env
PORT=3000

SESSION_SECRET=your-long-random-secret

NOTIFICATION_EMAIL=owner@example.com

NODE_ENV=development

TRUST_PROXY=false

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300

FORM_RATE_LIMIT_WINDOW_MS=900000
FORM_RATE_LIMIT_MAX=20

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false

SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password

SMTP_FROM=Hotel Oasis <your-email@gmail.com>
```

**Important:**
- Replace placeholder values with your actual configuration.
- Use a Gmail App Password if you are using Gmail SMTP.
- Keep `.env` private.
- Never upload SMTP passwords, API keys or session secrets to GitHub.
- The `.env.example` file contains sample configuration only.

### 6. Start the Application

```bash
npm start
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## 📧 Email Configuration

The application uses Nodemailer with SMTP to send email notifications.

Email notifications are configured for:

- Room booking requests.
- Contact form submissions.

To enable email functionality, configure these environment variables:

```env
NOTIFICATION_EMAIL=owner@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password
SMTP_FROM=Hotel Oasis <your-email@gmail.com>
```

Make sure the SMTP credentials are valid before testing email functionality.

---

## 🔐 Security & Deployment

The application includes security measures to improve protection and reliability.

### Security Features

- Helmet for HTTP security headers.
- Server-side input validation.
- Express session management.
- Rate limiting to reduce excessive requests.
- Anti-spam and CAPTCHA middleware.
- Environment variables for sensitive credentials.

### Production Deployment

Before deploying the application:

1. Set `NODE_ENV=production`.
2. Configure a strong and unique `SESSION_SECRET`.
3. Add SMTP credentials to the hosting provider's environment variables.
4. Set `TRUST_PROXY=true` only when the application is behind a correctly configured trusted reverse proxy.
5. Enable HTTPS.
6. Review the deployment configuration in `DEPLOYMENT.md`.

**Note:** Do not commit your production `.env` file to GitHub.

---

## 🧪 Running Tests

Run the project's test suite using:

```bash
npm test
```

---

## 💰 Room Tariff

The following room rates are listed for Hotel Oasis.

| Room Category | Single Occupancy | Double Occupancy | Triple Occupancy |
|---|---:|---:|---:|
| A/C Economy | ₹1,900 | — | — |
| Standard Non A/C | — | ₹1,900 | — |
| Deluxe A/C | ₹2,200 | ₹2,500 | — |
| Executive A/C | ₹3,000 | ₹3,200 | ₹3,700 |

### Extra Person Charges

| Category | Charges |
|---|---:|
| A/C Room | ₹500 |
| Non A/C Room | ₹400 |

*Room tariffs are subject to change. Please contact the hotel to confirm current rates and availability.*

---

## 📍 Hotel Contact Information

**Hotel Oasis – Mumbai**

- **Address:** 276, Shaheed Bhagat Singh Road, Near GPO, Fort, Mumbai – 400001
- **Telephone:** +91-22-3022 7886
- **Mobile:** +91-82864 70877
- **Email:** info@hoteloasisindia.in
- **Alternative Email:** hoteloasismumbai@gmail.com

---

## 👨‍💻 Developer

**Developed by Salman Maredia**

- GitHub: [SALMAN-MAREDIA](https://github.com/SALMAN-MAREDIA)
- Project Repository: [Hotel Oasis – Hotel Management System](https://github.com/SALMAN-MAREDIA/Hotel-Oasis)

---

## 📄 License

No license has currently been specified for this project. All rights are reserved by the respective copyright holder unless a license is added.

---

⭐ If you find this project useful, consider giving the repository a star on GitHub.
