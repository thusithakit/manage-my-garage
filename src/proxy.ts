import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define matching routes that require authorization
const isProtectedRoute = createRouteMatcher([
  "/",
  "/expenses(.*)",
  "/garage(.*)",
  "/api/expenses/extract(.*)",
  "/api/expenses",
  "/api/vehicles(.*)",
  "/api/fcm(.*)",
]);

const proxy = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export default proxy;

export const config = {
  matcher: [
    // Intercept standard routes, running Clerk verification except on static assets
    '/((?!_next|[^?]*\\.[\\w]+$|_next/image).*)',
    // Run auth checks on serverless route endpoints
    '/(api|trpc)(.*)',
  ],
};
