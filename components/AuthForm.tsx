"use client";

import { useState } from "react";

interface AuthFormProps {
  mode: "login" | "register";
  onSubmit: (email: string, password: string) => Promise<void>;
}

export default function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      await onSubmit(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-warm-700 mb-1">Email</label>
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full h-11 px-4 rounded-xl border border-beige-300 bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm text-warm-900"
          placeholder="you@example.com" />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-warm-700 mb-1">Password</label>
        <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full h-11 px-4 rounded-xl border border-beige-300 bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm text-warm-900"
          placeholder="At least 6 characters" />
      </div>

      {mode === "register" && (
        <div>
          <label htmlFor="confirm" className="block text-sm font-medium text-warm-700 mb-1">Confirm Password</label>
          <input id="confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-beige-300 bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm text-warm-900"
            placeholder="Repeat your password" />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full h-11 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark disabled:opacity-50 transition-colors">
        {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
      </button>
    </form>
  );
}