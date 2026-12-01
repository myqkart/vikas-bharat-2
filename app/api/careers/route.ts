import { NextResponse } from "next/server";
import { getCareerRole } from "@/lib/careers";
import {
  isValidEmail,
  isValidPhone,
  optionalText,
  text,
} from "@/lib/form-validation";
import { prisma } from "@/lib/prisma";
import {
  isAllowedResumeType,
  MAX_RESUME_BYTES,
} from "@/lib/s3";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const name = text(body.name);
    const phone = text(body.phone);
    const email = text(body.email);
    const location = text(body.location);
    const experience = text(body.experience);
    const role = text(body.role);
    const notice = optionalText(body.notice);
    const currentCtc = optionalText(body.currentCtc);
    const expectedCtc = optionalText(body.expectedCtc);
    const message = optionalText(body.message);
    const resumeKey = text(body.resumeKey);
    const resumeName = text(body.resumeName);
    const resumeType = text(body.resumeType) || "application/octet-stream";
    const resumeSize = Number(body.resumeSize ?? 0);

    if (!name || !phone || !email || !location || !experience || !role) {
      return NextResponse.json(
        {
          error:
            "Please fill name, phone, email, location, experience and role.",
        },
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

    const career = getCareerRole(role);
    if (!career) {
      return NextResponse.json(
        { error: "Please choose a listed opening." },
        { status: 400 },
      );
    }

    if (!resumeKey || !resumeName || !resumeSize) {
      return NextResponse.json(
        { error: "Please upload your resume." },
        { status: 400 },
      );
    }
    if (!isAllowedResumeType(resumeType, resumeName)) {
      return NextResponse.json(
        { error: "Resume must be a PDF, DOC or DOCX file." },
        { status: 400 },
      );
    }
    if (resumeSize > MAX_RESUME_BYTES) {
      return NextResponse.json(
        { error: "Resume must be 5 MB or smaller." },
        { status: 400 },
      );
    }
    if (!resumeKey.startsWith("applications/")) {
      return NextResponse.json(
        { error: "Invalid resume upload reference." },
        { status: 400 },
      );
    }

    const application = await prisma.careerApplication.create({
      data: {
        roleSlug: career.slug,
        roleTitle: career.title,
        name,
        phone,
        email,
        location,
        experience,
        notice,
        currentCtc,
        expectedCtc,
        message,
        resumeKey,
        resumeName,
        resumeSize,
        resumeType,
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
        id: application.id,
        status: application.status,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[careers] submit failed", error);
    return NextResponse.json(
      { error: "Unable to submit application. Please try again." },
      { status: 500 },
    );
  }
}
