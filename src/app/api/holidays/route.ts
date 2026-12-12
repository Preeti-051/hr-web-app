import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, isHR } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-error";

const holidaySchema = z.object({
  name: z.string().min(2),
  date: z.string().min(1),
  isOptional: z.boolean().default(false),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    const holidays = await prisma.holiday.findMany({ orderBy: { date: "asc" } });
    return NextResponse.json({ holidays });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new AppError("Unauthorized", 401);
    if (!isHR(session.role)) throw new AppError("Forbidden", 403);

    const body = await req.json();
    const data = holidaySchema.parse(body);

    const holiday = await prisma.holiday.create({
      data: {
        name: data.name,
        date: new Date(`${data.date}T00:00:00.000Z`),
        isOptional: data.isOptional,
      },
    });
    return NextResponse.json({ holiday }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
