import { verifyPassword, createJWT, getAuthUser } from "../../_utils";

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

    const user = await env.DB.prepare("SELECT id, email, password_hash FROM users WHERE email = ?").bind(email).first() as { id: string; email: string; password_hash: string } | null;
    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid email or password", code: "INVALID_CREDENTIALS" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return new Response(JSON.stringify({ error: "Invalid email or password", code: "INVALID_CREDENTIALS" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const credits = await env.DB.prepare("SELECT balance FROM credits WHERE user_id = ?").bind(user.id).first() as { balance: number } | null;
    const token = await createJWT({ sub: user.id, email: user.email }, env.JWT_SECRET || "default-secret");

    return new Response(JSON.stringify({ token, credits: credits?.balance ?? 0 }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Login failed", code: "INTERNAL_ERROR" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};
