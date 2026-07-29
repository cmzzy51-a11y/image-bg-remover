import { getAuthUser } from "../../_utils";

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
}

async function getPayPalAccessToken(clientId: string, secret: string): Promise<string> {
  const res = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(clientId + ":" + secret), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const data = await res.json() as { access_token: string };
  return data.access_token;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  try {
    const user = await getAuthUser(request, env);
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const { orderID } = await request.json() as { orderID: string };

    if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET) {
      return new Response(JSON.stringify({ error: "Payment not configured", code: "MISSING_CONFIG" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    const accessToken = await getPayPalAccessToken(env.PAYPAL_CLIENT_ID, env.PAYPAL_CLIENT_SECRET);

    const captureRes = await fetch("https://api-m.paypal.com/v2/checkout/orders/" + orderID + "/capture", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    });

    if (!captureRes.ok) {
      return new Response(JSON.stringify({ error: "Payment capture failed", code: "CAPTURE_FAILED" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const order = await env.DB.prepare("SELECT credits, status FROM orders WHERE paypal_order_id = ? AND user_id = ?").bind(orderID, user.sub as string).first() as { credits: number; status: string } | null;

    if (!order || order.status === "completed") {
      const credits = await env.DB.prepare("SELECT balance FROM credits WHERE user_id = ?").bind(user.sub as string).first() as { balance: number };
      return new Response(JSON.stringify({ balance: credits?.balance ?? 0 }), { headers: { "Content-Type": "application/json" } });
    }

    await env.DB.batch([
      env.DB.prepare("UPDATE orders SET status = 'completed', completed_at = ? WHERE paypal_order_id = ?").bind(Date.now(), orderID),
      env.DB.prepare("UPDATE credits SET balance = balance + ?, total_purchased = total_purchased + ? WHERE user_id = ?").bind(order.credits, order.credits, user.sub as string),
    ]);

    const credits = await env.DB.prepare("SELECT balance FROM credits WHERE user_id = ?").bind(user.sub as string).first() as { balance: number };

    return new Response(JSON.stringify({ balance: credits?.balance ?? 0 }), { headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Capture failed", code: "CAPTURE_ERROR" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};
