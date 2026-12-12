import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashResetToken } from "@/lib/crypto";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { handleApiError, AppError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = hashResetToken(token);
    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { gt: new Date() },
        isActive: true,
      },
    });

    if (!user) {
      throw new AppError("Reset link is invalid or has expired", 400);
    }

    const newHash = await hashPassword(password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "PASSWORD_RESET",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ message: "Password updated successfully. You can now sign in." });
  } catch (err) {
    return handleApiError(err);
  }
}
