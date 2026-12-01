import { NextResponse } from "next/server";
import {
  isValidEmail,
  isValidPhone,
  optionalText,
  text,
} from "@/lib/form-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const ALLOWED_SERVICES = new Set([
  "grants",
  "loans",
  "registration",
  "certs",
  "growth",
  "other",
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const name = text(body.name);
    const email = text(body.email);
    const phone = text(body.phone);
    const company = optionalText(body.company);
    const service = text(body.service);
    const state = text(body.state);
    const message = optionalText(body.message);

    if (!name || !email || !phone || !service || !state) {
      return NextResponse.json(
        { error: "Please fill name, email, phone, service and state." },
        { status: 400 },
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    }
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 },
      );
    }
    if (!ALLOWED_SERVICES.has(service)) {
      return NextResponse.json(
        { error: "Please select a valid service." },
        { status: 400 },
      );
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name,
        email,
        phone,
        company,
        service,
        state,
        message,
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
        id: inquiry.id,
        status: inquiry.status,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[contact] submit failed", error);
    return NextResponse.json(
      { error: "Unable to submit enquiry. Please try again." },
      { status: 500 },
    );
  }
}
