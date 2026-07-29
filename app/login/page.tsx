"use client";

import { useRouter } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";

export default function LoginPage() {
  const { login, token } = useAuth();
  const router = useRouter();

  useEffect(() => { if (token) router.push("/"); }, [token, router]);

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold text-gray-900 text-center mb-8">Login</h1>
      <AuthForm mode="login" onSubmit={login} />
      <p className="mt-6 text-center text-sm text-gray-500">
        Don&apos;t have an account? <a href="/register" className="text-primary font-medium hover:underline">Sign up</a>
      </p>
    </div>
  );
}
