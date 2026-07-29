"use client";

import { useRouter } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";

export default function RegisterPage() {
  const { register, token } = useAuth();
  const router = useRouter();

  useEffect(() => { if (token) router.push("/"); }, [token, router]);

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Create Account</h1>
      <p className="text-sm text-gray-500 text-center mb-8">Sign up for 3 free credits. No credit card required.</p>
      <AuthForm mode="register" onSubmit={register} />
      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account? <a href="/login" className="text-primary font-medium hover:underline">Login</a>
      </p>
    </div>
  );
}
