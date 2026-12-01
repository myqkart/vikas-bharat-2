import type { SubmissionStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { optionalText, text } from "@/lib/form-validation";
import { prisma } from "@/lib/prisma";
import { isSubmissionStatus } from "@/lib/submissions";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const row = await prisma.careerApplication.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(row);
}

export async function PATCH(request: Request, { params }: Params) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    status?: string;
    notes?: string | null;
  } | null;

  const statusRaw = text(body?.status);
  const notes =
    body && "notes" in body ? optionalText(body.notes) : undefined;

  if (statusRaw && !isSubmissionStatus(statusRaw)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const status = statusRaw ? (statusRaw as SubmissionStatus) : undefined;

  try {
    const row = await prisma.careerApplication.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    });
    return NextResponse.json(row);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
