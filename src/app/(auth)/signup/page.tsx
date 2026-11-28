import Link from "next/link";
import { signupAction } from "../actions";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; invite?: string }>;
}) {
  const { error, invite } = await searchParams;

  return (
    <div className="bg-surface border border-border rounded-[20px] shadow-sm p-8">
      <h1 className="font-heading text-2xl font-bold text-ink mb-1">Create your family&apos;s hub</h1>
      <p className="text-sm text-ink-soft mb-6">
        Start a new family, or join one with an invite code.
      </p>

      {error && (
        <div className="mb-5 rounded-xl bg-[#FBE7E0] text-[#C9502F] text-sm font-medium px-4 py-3">
          {error}
        </div>
      )}

      <form action={signupAction} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">Your name</label>
          <input
            name="name"
            type="text"
            required
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral"
            placeholder="Jordan Carter"
          />
        </div>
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
            minLength={8}
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral"
            placeholder="At least 8 characters"
          />
        </div>

        <div className="pt-2 border-t border-border mt-1">
          <label className="block text-xs font-semibold text-ink mb-1.5 mt-3">
            Family name <span className="text-ink-soft font-normal">(new family)</span>
          </label>
          <input
            name="familyName"
            type="text"
            defaultValue={invite ? "" : undefined}
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral"
            placeholder="The Carter Family"
          />
          <div className="text-center text-xs text-ink-soft my-3">— or —</div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Invite code <span className="text-ink-soft font-normal">(join a family)</span>
          </label>
          <input
            name="inviteCode"
            type="text"
            defaultValue={invite || ""}
            className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral uppercase"
            placeholder="MAPLE-123"
          />
        </div>

        <button
          type="submit"
          className="mt-2 rounded-xl bg-coral text-white font-bold text-sm py-3 hover:opacity-90 transition"
        >
          Create account
        </button>
      </form>

      <p className="text-sm text-ink-soft mt-6 text-center">
        Already have an account?{" "}
        <Link href="/login" className="text-coral font-semibold">
          Log in
        </Link>
      </p>
    </div>
  );
}
