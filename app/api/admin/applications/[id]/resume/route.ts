import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { createResumeDownloadUrl } from "@/lib/s3";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const application = await prisma.careerApplication.findUnique({
    where: { id },
    select: {
      resumeKey: true,
      resumeName: true,
    },
  });

  if (!application) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const url = await createResumeDownloadUrl({
      key: application.resumeKey,
      fileName: application.resumeName,
    });
    return NextResponse.json({ url, fileName: application.resumeName });
  } catch (error) {
    console.error("[admin] resume url failed", error);
    return NextResponse.json(
      { error: "Unable to create download link" },
      { status: 500 },
    );
  }
}
