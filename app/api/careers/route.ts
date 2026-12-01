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
  buildResumeKey,
  isAllowedResumeType,
  MAX_RESUME_BYTES,
  uploadResumeBuffer,
} from "@/lib/s3";

export const runtime = "nodejs";

function formText(form: FormData, key: string) {
  return text(form.get(key));
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();

    const name = formText(form, "name");
    const phone = formText(form, "phone");
    const email = formText(form, "email");
    const location = formText(form, "location");
    const experience = formText(form, "experience");
    const role = formText(form, "role");
    const notice = optionalText(form.get("notice"));
    const currentCtc = optionalText(form.get("currentCtc"));
    const expectedCtc = optionalText(form.get("expectedCtc"));
    const message = optionalText(form.get("message"));
    const resume = form.get("resume");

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

    if (!(resume instanceof File) || resume.size === 0) {
      return NextResponse.json(
        { error: "Please upload your resume." },
        { status: 400 },
      );
    }

    const resumeName = resume.name;
    const resumeType = resume.type || "application/octet-stream";
    const resumeSize = resume.size;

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

    const resumeKey = buildResumeKey(resumeName, resumeType);
    const bytes = Buffer.from(await resume.arrayBuffer());
    await uploadResumeBuffer({
      key: resumeKey,
      body: bytes,
      contentType: resumeType,
    });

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
