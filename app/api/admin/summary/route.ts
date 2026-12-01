import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const [applications, inquiries, leads, newApplications, newInquiries, newLeads] =
    await Promise.all([
      prisma.careerApplication.count(),
      prisma.contactInquiry.count(),
      prisma.marketingLead.count(),
      prisma.careerApplication.count({ where: { status: "new" } }),
      prisma.contactInquiry.count({ where: { status: "new" } }),
      prisma.marketingLead.count({ where: { status: "new" } }),
    ]);

  return NextResponse.json({
    applications,
    inquiries,
    leads,
    newApplications,
    newInquiries,
    newLeads,
  });
}
