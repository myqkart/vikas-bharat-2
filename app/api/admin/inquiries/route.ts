import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { isSubmissionStatus, parseLimit } from "@/lib/submissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim() || "";
  const take = parseLimit(searchParams.get("limit"));

  const rows = await prisma.contactInquiry.findMany({
    where: {
      ...(status && isSubmissionStatus(status) ? { status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
              { company: { contains: q } },
              { service: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
  });

  return NextResponse.json({ items: rows });
}
