import Link from "next/link";
import { loginAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="fh-card p-8">
      <h1 className="font-heading text-2xl font-bold mb-1">Welcome back</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Log in to your family&apos;s planner.
      </p>

      {error && (
        <div className="mb-5 rounded-xl bg-over-soft px-4 py-3 text-sm font-medium text-over">
          {error}
        </div>
      )}

      <form action={loginAction} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-semibold">
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            className="h-12 rounded-xl text-sm"
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-xs font-semibold">
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            className="h-12 rounded-xl text-sm"
            placeholder="••••••••"
          />
        </div>
        <Button type="submit" className="mt-2 h-12 rounded-xl text-sm font-bold">
          Log in
        </Button>
      </form>

      <p className="text-sm text-muted-foreground mt-6 text-center">
        New to Family Hub?{" "}
        <Link href="/signup" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
