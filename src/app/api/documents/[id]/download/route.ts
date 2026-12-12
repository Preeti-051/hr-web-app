import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    const { id } = await context.params;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw new AppError("Document not found", 404);

    if (doc.employeeId !== session.employeeId && !isHR(session.role)) {
      throw new AppError("Forbidden", 403);
    }

    const uploadDir = process.env.VERCEL
      ? "/tmp/vellum-uploads"
      : path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads");
    const fullPath = path.join(uploadDir, path.basename(doc.storagePath));

    const fileBuffer = await fs.readFile(fullPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
