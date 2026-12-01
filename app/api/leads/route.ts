import { NextResponse } from "next/server";
import {
  isValidEmail,
  isValidPhone,
  text,
} from "@/lib/form-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const name = text(body.name);
    const phone = text(body.phone);
    const email = text(body.email);
    const industry = text(body.industry);
    const state = text(body.state);
    const source = text(body.source) || "lead_modal";

    if (!name || !phone || !email || !industry || !state) {
      return NextResponse.json(
        { error: "Please fill name, phone, email, industry and state." },
        { status: 400 },
      );
    }
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 },
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    }

    const lead = await prisma.marketingLead.create({
      data: {
        name,
        phone,
        email,
        industry,
        state,
        source,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        id: lead.id,
        status: lead.status,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[leads] submit failed", error);
    return NextResponse.json(
      { error: "Unable to submit lead. Please try again." },
      { status: 500 },
    );
  }
}
