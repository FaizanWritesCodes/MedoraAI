import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  pages: {
    signIn: '/login',
    newUser: '/register',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      if (process.env.ENABLE_AUTH !== 'true') {
        return true;
      }

      const isLoggedIn = !!auth?.user;
      const isProtectedRoute = 
        nextUrl.pathname.startsWith('/dashboard') || 
        nextUrl.pathname.startsWith('/assistant') ||
        nextUrl.pathname.startsWith('/symptoms') ||
        nextUrl.pathname.startsWith('/reports') ||
        nextUrl.pathname.startsWith('/records') ||
        nextUrl.pathname.startsWith('/health') ||
        nextUrl.pathname.startsWith('/medicines') ||
        nextUrl.pathname.startsWith('/settings');

      if (isProtectedRoute) {
        if (isLoggedIn) return true;
        return false; // Redirect to login
      }
      
      const isAuthRoute = nextUrl.pathname.startsWith('/login') || nextUrl.pathname.startsWith('/register');
      if (isAuthRoute) {
        if (isLoggedIn) {
          return Response.redirect(new URL('/dashboard', nextUrl));
        }
        return true;
      }
      
      return true;
    },
  },
  providers: [], // Add providers with an empty array for now
} satisfies NextAuthConfig;
