import { getAuthUser, uuid } from "../_utils";

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  REMOVE_BG_API_KEY?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  try {
    const user = await getAuthUser(request, env);
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const userId = user.sub as string;

    const creditRow = await env.DB.prepare("SELECT balance FROM credits WHERE user_id = ?").bind(userId).first() as { balance: number } | null;
    const balance = creditRow?.balance ?? 0;

    if (balance < 1) {
      return new Response(JSON.stringify({ error: "Insufficient credits. Please purchase more.", code: "INSUFFICIENT_CREDITS" }), { status: 402, headers: { "Content-Type": "application/json" } });
    }

    const formData = await request.formData();
    const imageFile = formData.get("image");

    if (!imageFile || !(imageFile instanceof File)) {
      return new Response(JSON.stringify({ error: "No image file provided", code: "MISSING_IMAGE" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(imageFile.type)) {
      return new Response(JSON.stringify({ error: "Unsupported format. Use JPG, PNG, or WebP.", code: "INVALID_FILE_TYPE" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    if (imageFile.size > 50 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "File too large. Maximum size is 50MB.", code: "FILE_TOO_LARGE" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const startTime = Date.now();
    const apiKey = env.REMOVE_BG_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Service not configured", code: "MISSING_API_KEY" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    const apiFormData = new FormData();
    apiFormData.append("image_file", imageFile, "image.jpg");
    apiFormData.append("size", "preview");
    apiFormData.append("format", "png");

    const apiResponse = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: apiFormData,
    });

    if (!apiResponse.ok) {
      return new Response(JSON.stringify({ error: "Background removal service error", code: "REMOVE_BG_ERROR" }), { status: apiResponse.status, headers: { "Content-Type": "application/json" } });
    }

    const duration = Date.now() - startTime;
    const resultImage = await apiResponse.arrayBuffer();

    await env.DB.batch([
      env.DB.prepare("UPDATE credits SET balance = balance - 1, total_used = total_used + 1 WHERE user_id = ?").bind(userId),
      env.DB.prepare("INSERT INTO usage_log (user_id, type, image_size, duration_ms, created_at) VALUES (?, 'free', ?, ?, ?)").bind(userId, imageFile.size, duration, Date.now()),
    ]);

    return new Response(resultImage, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "X-Process-Duration": duration.toString(),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Processing failed", code: "INTERNAL_ERROR" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};
