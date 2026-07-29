import { getAuthUser, uuid } from "../../_utils";

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
}

const PACKAGES: Record<string, { credits: number; amount: number }> = {
  Starter: { credits: 10, amount: 5 },
  Value: { credits: 25, amount: 10 },
  Pro: { credits: 60, amount: 20 },
};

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

    const { packageName } = await request.json() as { packageName: string };
    const pkg = PACKAGES[packageName];
    if (!pkg) {
      return new Response(JSON.stringify({ error: "Invalid package", code: "INVALID_PACKAGE" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET) {
      return new Response(JSON.stringify({ error: "Payment not configured", code: "MISSING_CONFIG" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    const accessToken = await getPayPalAccessToken(env.PAYPAL_CLIENT_ID, env.PAYPAL_CLIENT_SECRET);

    const orderRes = await fetch("https://api-m.paypal.com/v2/checkout/orders", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          amount: { currency_code: "USD", value: pkg.amount.toString() },
          description: pkg.credits + " credits for Image Background Remover",
        }],
      }),
    });

    const order = await orderRes.json() as { id: string };

    const orderId = uuid();
    await env.DB.prepare(
      "INSERT INTO orders (id, user_id, paypal_order_id, package_name, amount, credits, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)"
    ).bind(orderId, user.sub as string, order.id, packageName, pkg.amount, pkg.credits, Date.now()).run();

    return new Response(JSON.stringify({ orderID: order.id }), { headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Payment failed", code: "PAYMENT_ERROR" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};
