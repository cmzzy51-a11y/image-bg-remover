"use client";

import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function Header() {
  const { token, credits, logout } = useAuth();

  return (
    <header className="w-full border-b border-beige-200 bg-beige-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white text-sm font-bold">BG</div>
          <span className="font-semibold text-warm-900">BG Remover</span>
        </Link>

        <nav className="flex items-center gap-4">
          {token ? (
            <>
              <span className="text-sm bg-beige-200 text-primary px-3 py-1 rounded-full font-medium">
                {credits} credits
              </span>
              <Link href="/pricing" className="text-sm text-warm-600 hover:text-warm-900 transition-colors">
                Buy Credits
              </Link>
              <button onClick={logout} className="text-sm text-warm-500 hover:text-warm-700 transition-colors">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-warm-600 hover:text-warm-900 transition-colors">Login</Link>
              <Link href="/register" className="h-9 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors flex items-center">Sign Up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}