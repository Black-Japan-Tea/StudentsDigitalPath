import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import type { Role } from "@prisma/client";
import { authConfig, authRole } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const protectedPrefixes: ReadonlyArray<{
  prefix: string;
  roles: readonly Role[];
}> = [
  { prefix: "/profile", roles: [authRole.STUDENT] },
  { prefix: "/consent", roles: [authRole.STUDENT] },
  { prefix: "/resume", roles: [authRole.STUDENT] },
  { prefix: "/privacy", roles: [authRole.STUDENT] },
  { prefix: "/vacancies", roles: [authRole.STUDENT] },
  { prefix: "/applications", roles: [authRole.STUDENT] },
  { prefix: "/internships", roles: [authRole.STUDENT] },
  { prefix: "/employer", roles: [authRole.EMPLOYER] },
  {
    prefix: "/office",
    roles: [authRole.DEPT, authRole.CAREER, authRole.ADMIN],
  },
  {
    prefix: "/analytics",
    roles: [authRole.MANAGEMENT, authRole.CAREER, authRole.ADMIN],
  },
  { prefix: "/admin", roles: [authRole.ADMIN] },
];

export default auth((request) => {
  const pathname = request.nextUrl.pathname;
  const route = protectedPrefixes.find(({ prefix }) =>
    pathname.startsWith(prefix),
  );

  if (!route) {
    return NextResponse.next();
  }

  if (!request.auth?.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!route.roles.includes(request.auth.user.role)) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  return NextResponse.next();
});

export const config = {
  runtime: "nodejs",
  matcher: [
    "/profile/:path*",
    "/consent/:path*",
    "/resume/:path*",
    "/privacy/:path*",
    "/vacancies/:path*",
    "/applications/:path*",
    "/internships/:path*",
    "/employer/:path*",
    "/office/:path*",
    "/analytics/:path*",
    "/admin/:path*",
  ],
};
