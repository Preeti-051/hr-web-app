import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateResetToken } from "@/lib/crypto";
import { sendMail } from "@/lib/mailer";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { handleApiError } from "@/lib/api-error";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    let devResetUrl: string | undefined;

    if (user && user.isActive) {
      const { raw, hash } = generateResetToken();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetTokenHash: hash,
          resetTokenExpiresAt: expiresAt,
        },
      });

      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${baseUrl}/reset-password?token=${raw}`;
      if (process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST) {
        devResetUrl = resetUrl;
      }

      await sendMail({
        to: user.email,
        subject: "Vellum HR — Password Reset Request",
        text: `Reset your Vellum HR password using this link (valid for 1 hour): ${resetUrl}`,
        html: `<p>You requested a password reset for <strong>Vellum HR</strong>.</p><p><a href="${resetUrl}">Click here to reset your password</a> (valid for 1 hour).</p>`,
      });
    }

    return NextResponse.json({
      message: "If an active account exists for that email, a reset link has been sent.",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
