import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

const ALLOWED_MIME = new Set(["application/pdf", "image/png", "image/jpeg"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const requestedEmployeeId = searchParams.get("employeeId");

    let targetEmployeeId = session.employeeId;
    if (requestedEmployeeId) {
      if (requestedEmployeeId !== session.employeeId && !isHR(session.role)) {
        throw new AppError("Forbidden", 403);
      }
      targetEmployeeId = requestedEmployeeId;
    }

    const where =
      isHR(session.role) && !requestedEmployeeId
        ? {}
        : { employeeId: targetEmployeeId || "" };

    const documents = await prisma.document.findMany({
      where,
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ documents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const category = String(formData.get("category") || "OTHER");
    const title = String(formData.get("title") || "").trim();
    const employeeId = String(formData.get("employeeId") || session.employeeId || "");

    if (!file) throw new AppError("File is required", 400);
    if (!title) throw new AppError("Document title is required", 400);
    if (!employeeId) throw new AppError("Employee ID is required", 400);

    if (employeeId !== session.employeeId && !isHR(session.role)) {
      throw new AppError("Forbidden: Cannot upload documents for another employee", 403);
    }

    if (!ALLOWED_MIME.has(file.type)) {
      throw new AppError("Only PDF, PNG, and JPEG files are allowed", 400);
    }
    if (file.size > MAX_BYTES) {
      throw new AppError("File size must not exceed 5MB", 400);
    }

    const uploadDir = process.env.VERCEL
      ? "/tmp/vellum-uploads"
      : path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const ext = path.extname(file.name) || ".bin";
    const safeName = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(uploadDir, safeName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buffer);

    const doc = await prisma.document.create({
      data: {
        employeeId,
        category: category as "ID_PROOF" | "OFFER_LETTER" | "TAX_FORM" | "OTHER",
        title,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        storagePath: safeName,
        uploadedById: session.userId,
      },
    });

    await recordAuditLog({
      actorId: session.userId,
      action: "DOCUMENT_UPLOADED",
      entityType: "Document",
      entityId: doc.id,
      metadata: { employeeId, category, title },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
