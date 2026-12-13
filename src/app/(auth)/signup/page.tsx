import Link from "next/link";
import { signupAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; invite?: string }>;
}) {
  const { error, invite } = await searchParams;

  return (
    <div className="fh-card p-8">
      <h1 className="font-heading text-2xl font-bold mb-1">
        Create your family&apos;s hub
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        Start a new family, or join one with an invite code.
      </p>

      {error && (
        <div className="mb-5 rounded-xl bg-over-soft px-4 py-3 text-sm font-medium text-over">
          {error}
        </div>
      )}

      <form action={signupAction} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-semibold">
            Your name
          </Label>
          <Input
            id="name"
            name="name"
            type="text"
            required
            className="h-12 rounded-xl text-sm"
            placeholder="Jordan Carter"
          />
        </div>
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
            minLength={8}
            className="h-12 rounded-xl text-sm"
            placeholder="At least 8 characters"
          />
        </div>

        <div className="pt-4 mt-1 border-t border-border space-y-1.5">
          <Label htmlFor="familyName" className="text-xs font-semibold">
            Family name{" "}
            <span className="font-normal text-muted-foreground">(new family)</span>
          </Label>
          <Input
            id="familyName"
            name="familyName"
            type="text"
            defaultValue={invite ? "" : undefined}
            className="h-12 rounded-xl text-sm"
            placeholder="The Carter Family"
          />

          <div className="text-center text-xs text-muted-foreground my-3">— or —</div>

          <Label htmlFor="inviteCode" className="text-xs font-semibold">
            Invite code{" "}
            <span className="font-normal text-muted-foreground">(join a family)</span>
          </Label>
          <Input
            id="inviteCode"
            name="inviteCode"
            type="text"
            defaultValue={invite || ""}
            className="h-12 rounded-xl text-sm uppercase"
            placeholder="MAPLE-123"
          />
        </div>

        <Button type="submit" className="mt-2 h-12 rounded-xl text-sm font-bold">
          Create account
        </Button>
      </form>

      <p className="text-sm text-muted-foreground mt-6 text-center">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
