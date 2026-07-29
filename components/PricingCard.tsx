"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/context/AuthContext";

export default function PricingCard({ name, credits, amount }: { name: string; credits: number; amount: number }) {
  const { token, refreshCredits } = useAuth();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handlePurchase = async () => {
    if (!token) { window.location.href = "/login"; return; }
    setLoading(true);
    setStatus(null);
    try {
      const { orderID } = await api.payment.createOrder(name);
      setStatus("Processing payment...");
      const result = await api.payment.captureOrder(orderID);
      setStatus("Purchase successful! " + result.balance + " credits remaining.");
      refreshCredits();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-beige-200 bg-white p-6 flex flex-col hover:shadow-lg transition-shadow">
      <h3 className="text-lg font-semibold text-warm-900">{name}</h3>
      <p className="mt-1 text-3xl font-bold text-warm-900"></p>
      <p className="text-sm text-warm-500 mb-4">{credits} credits ({((amount / credits) * 100).toFixed(0)}&cent;/credit)</p>

      <div className="flex-1">
        <ul className="space-y-2 text-sm text-warm-600">
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            {credits} background removals
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            High-quality PNG output
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            Background color replacement
          </li>
        </ul>
      </div>

      <button onClick={handlePurchase} disabled={loading}
        className="mt-6 w-full h-11 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark disabled:opacity-50 transition-colors">
        {loading ? "Processing..." : token ? "Buy with PayPal" : "Login to Purchase"}
      </button>
      {status && <p className="mt-2 text-sm text-warm-500 text-center">{status}</p>}
    </div>
  );
}