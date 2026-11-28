import Link from "next/link";
import { loginAction } from "../actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="bg-surface border border-border rounded-[20px] shadow-sm p-8">
      <h1 className="font-heading text-2xl font-bold text-ink mb-1">Welcome back</h1>
      <p className="text-sm text-ink-soft mb-6">Log in to your family&apos;s planner.</p>

      {error && (
        <div className="mb-5 rounded-xl bg-[#FBE7E0] text-[#C9502F] text-sm font-medium px-4 py-3">
          {error}
        </div>
      )}

      <form action={loginAction} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">Email</label>
          <input
            name="email"
            type="email"
            required
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">Password</label>
          <input
            name="password"
            type="password"
            required
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          className="mt-2 rounded-xl bg-coral text-white font-bold text-sm py-3 hover:opacity-90 transition"
        >
          Log in
        </button>
      </form>

      <p className="text-sm text-ink-soft mt-6 text-center">
        New to Family Hub?{" "}
        <Link href="/signup" className="text-coral font-semibold">
          Create an account
        </Link>
      </p>
    </div>
  );
}
