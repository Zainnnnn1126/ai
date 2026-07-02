import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">OmniShelf AI</h1>
          <p className="mt-2 text-sm text-slate-600">Multi-tenant OS for Kirana & Pharmacy shops</p>
        </div>
        <SignIn />
      </div>
    </div>
  );
}
