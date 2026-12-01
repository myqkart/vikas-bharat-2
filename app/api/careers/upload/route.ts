import { NextResponse } from "next/server";
import { createResumeUploadUrl } from "@/lib/s3";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      type?: string;
      size?: number;
    };

    const result = await createResumeUploadUrl({
      name: String(body.name ?? ""),
      type: String(body.type ?? ""),
      size: Number(body.size ?? 0),
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to prepare upload";
    const status =
      message.includes("must be") || message.includes("Invalid") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
