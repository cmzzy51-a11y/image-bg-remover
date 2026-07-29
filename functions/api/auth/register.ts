import { hashPassword, createJWT, uuid } from "../../_utils";

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  try {
    const { email, password } = await request.json() as { email: string; password: string };
    if (!email || !password) {
      return new Response(JSON.stringify({ error: "Email and password required", code: "MISSING_FIELDS" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    if (password.length < 6) {
      return new Response(JSON.stringify({ error: "Password must be at least 6 characters", code: "WEAK_PASSWORD" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    if (existing) {
      return new Response(JSON.stringify({ error: "Email already registered", code: "EMAIL_EXISTS" }), { status: 409, headers: { "Content-Type": "application/json" } });
    }

    const id = uuid();
    const passwordHash = await hashPassword(password);
    const now = Date.now();

    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)").bind(id, email, passwordHash, now),
      env.DB.prepare("INSERT INTO credits (user_id, balance, total_purchased, total_used) VALUES (?, 3, 0, 0)").bind(id),
    ]);

    const token = await createJWT({ sub: id, email }, env.JWT_SECRET || "default-secret");

    return new Response(JSON.stringify({ token, credits: 3 }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Registration failed", code: "INTERNAL_ERROR" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};
