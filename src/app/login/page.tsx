"use client";

import { redirect } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";

export default function LoginPage() {
  useEffect(() => {
    // Redirect to Clerk sign-in for real authentication
    redirect("/sign-in");
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-16">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <span className="live-dot" /> Redirecting to Sign In
        </div>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-slate-900">Taking you to sign-in...</h1>
        <p className="mt-2 text-sm text-slate-600">
          If not redirected, <Link href="/sign-in" className="font-semibold text-indigo-600 hover:text-indigo-700">click here</Link>
        </p>
      </div>
    </div>
  );
}
