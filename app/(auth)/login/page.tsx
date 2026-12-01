import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signIn } from '@/auth';
import { Button } from '@/components/ui/button';
import { Lock, Mail } from 'lucide-react';

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  async function loginAction(formData: FormData) {
    'use server';
    try {
      await signIn('credentials', {
        ...Object.fromEntries(formData),
        redirectTo: '/dashboard',
      });
    } catch (error: any) {
      if (error.type === 'CredentialsSignin') {
        redirect('/login?error=InvalidCredentials');
      }
      throw error;
    }
  }

  return (
    <div className="flex flex-col space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
          Sign in to access your private, persistent health records
        </p>
      </div>

      <form action={loginAction} className="space-y-4">
        {searchParams?.error && (
          <div className="p-3 text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-900/60 rounded-xl">
            Invalid email or password. Please verify and try again.
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block" htmlFor="email">
            Email Address
          </label>
          <div className="relative">
            <input
              id="email"
              name="email"
              type="email"
              required
              className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              placeholder="user@example.com"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type="password"
              required
              className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              placeholder="••••••••"
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          Sign In
        </Button>
      </form>

      <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-200">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-blue-400 hover:text-blue-300 hover:underline">
          Create an account
        </Link>
      </div>
    </div>
  );
}
