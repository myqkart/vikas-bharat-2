export async function uploadResumeToS3(file: File) {
  const prepare = await fetch("/api/careers/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
    }),
  });

  if (!prepare.ok) {
    const payload = (await prepare.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(payload?.error || "Unable to prepare resume upload.");
  }

  const { url, key } = (await prepare.json()) as { url: string; key: string };

  const uploaded = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });

  if (!uploaded.ok) {
    throw new Error("Resume upload to storage failed. Please try again.");
  }

  return {
    resumeKey: key,
    resumeName: file.name,
    resumeSize: file.size,
    resumeType: file.type || "application/octet-stream",
  };
}
