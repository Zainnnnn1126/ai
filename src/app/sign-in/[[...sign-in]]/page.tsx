import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Welcome</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to OmniShelf AI Marketplace</p>
          <p className="mt-3 text-xs text-slate-500">After signing in, you'll access the marketplace to browse deals from verified stores.</p>
        </div>
        <SignIn />
      </div>
    </div>
  );
}
