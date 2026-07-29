import { CREDIT_PACKAGES, type PackageInfo } from "./types";

const BASE_URL = "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...headers, ...((options?.headers as Record<string, string>) || {}) },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  auth: {
    register(email: string, password: string) {
      return request<{ token: string; credits: number }>("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    },
    login(email: string, password: string) {
      return request<{ token: string; credits: number }>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    },
  },
  credits: {
    get() {
      return request<{ balance: number }>("/api/user/credits");
    },
  },
  payment: {
    createOrder(packageName: string) {
      return request<{ orderID: string }>("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageName }),
      });
    },
    captureOrder(orderID: string) {
      return request<{ balance: number }>("/api/payment/capture-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderID }),
      });
    },
  },
  getPackage(name: string): PackageInfo | undefined {
    return CREDIT_PACKAGES.find((p) => p.name === name);
  },
};
