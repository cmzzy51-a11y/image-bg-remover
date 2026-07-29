import { getAuthUser } from "../../_utils";

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const user = await getAuthUser(context.request, context.env);
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }

  const credits = await context.env.DB.prepare("SELECT balance, total_used, total_purchased FROM credits WHERE user_id = ?").bind(user.sub as string).first();
  if (!credits) {
    return new Response(JSON.stringify({ balance: 0, total_used: 0, total_purchased: 0 }), { headers: { "Content-Type": "application/json" } });
  }

  return new Response(JSON.stringify(credits), { headers: { "Content-Type": "application/json" } });
};
