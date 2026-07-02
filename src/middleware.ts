import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Define public routes (accessible without authentication)
const isPublicRoute = createRouteMatcher([
  "/",
  "/marketplace(.*)",
  "/sign-in(.*)",
  "/login",
  "/api/health(.*)",
  "/api/public(.*)",
  "/api/webhooks(.*)",
]);

// Define protected routes (require authentication)
const isProtectedRoute = createRouteMatcher([
  "/admin(.*)",
  "/vendor(.*)",
  "/onboarding(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();

  // If user tries to access protected route without auth, redirect to sign-in
  if (isProtectedRoute(req)) {
    if (!userId) {
      // Redirect to sign-in
      return NextResponse.redirect(new URL("/sign-in", req.url));
    }
  }

  // If user is authenticated and tries to access /login or /sign-in, redirect to marketplace
  if ((req.nextUrl.pathname === "/login" || req.nextUrl.pathname.startsWith("/sign-in")) && userId) {
    return NextResponse.redirect(new URL("/marketplace", req.url));
  }

  // If authenticated user tries to access sign-up, redirect to marketplace
  if (req.nextUrl.pathname.startsWith("/sign-up") && userId) {
    return NextResponse.redirect(new URL("/marketplace", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

