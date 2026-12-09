import nodemailer from 'nodemailer';

/**
 * Checks if SMTP credentials are present in environment variables.
 */
export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Creates a fresh Nodemailer transporter using current env vars.
 */
export function createMailerTransporter() {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    connectionTimeout: Number(process.env.SMTP_TIMEOUT_MS || 5000),
    greetingTimeout: Number(process.env.SMTP_TIMEOUT_MS || 5000),
    socketTimeout: Number(process.env.SMTP_TIMEOUT_MS || 5000)
  });
}

/**
 * Sends an email via Nodemailer. Returns { status: 'skipped' } when SMTP is not configured.
 */
export async function sendEmailNotification({ to, subject, text, html }) {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      skipped: true,
      reason: 'SMTP environment variables are not configured'
    };
  }

  const from =
    process.env.MAIL_FROM ||
    process.env.SMTP_FROM ||
    `School ERP <${process.env.SMTP_USER}>`;

  const transporter = createMailerTransporter();
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html
  });

  return {
    sent: true,
    skipped: false,
    messageId: info.messageId
  };
}
