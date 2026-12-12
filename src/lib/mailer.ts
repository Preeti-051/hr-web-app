import nodemailer from "nodemailer";

export interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail(options: MailOptions): Promise<{ previewUrl?: string }> {
  const host = process.env.SMTP_HOST;
  const from = process.env.SMTP_FROM || "Vellum HR <noreply@vellumhr.local>";

  if (!host) {
    // Development fallback: log email cleanly so password reset & notifications work offline
    console.log(`[Vellum HR Mailer - Dev Fallback] To: ${options.to} | Subject: ${options.subject}`);
    if (options.text) console.log(options.text);
    return {};
  }

  const transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
    connectionTimeout: 5000,
    socketTimeout: 5000,
  });

  const info = await transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  return { previewUrl };
}
