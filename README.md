# Family Hub

A warm, collaborative planner for the whole family — a shared calendar, household + per-child to-do lists, and a daily routine page for each kid.

Built with Next.js (App Router), Tailwind CSS, Drizzle ORM, and Neon Postgres.

## Local setup

1. Install dependencies:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` — a connection string from a [Neon](https://neon.tech) Postgres project
   - `AUTH_SECRET` — any long random string (`openssl rand -base64 32`)
3. Push the schema to your database:
   ```
   npm run db:push
   ```
4. Run the dev server:
   ```
   npm run dev
   ```
5. Open `http://localhost:3000`, sign up, and you're in. Share the invite code shown on the Family page with anyone you want to join your household.

## Deploying

This repo is set up to deploy on Vercel with a Neon database. Set `DATABASE_URL` and `AUTH_SECRET` as environment variables in the Vercel project, then deploy.

## What's here (v1)

- Email/password accounts, one family per account, join an existing family with an invite code
- **Today** — today's events plus a quick household to-do list
- **Calendar** — month view, color-coded by family member or child, add events
- **Kids** — a profile per child with a daily routine builder and their own to-do list
- **To-Dos** — a household list plus one per family member and per child
- **Family** — manage the household, see the invite code, add child profiles

## Known simplifications for v1

- No email delivery yet — invites are a code you share directly, not an emailed link
- "Today" uses the server's local date rather than each viewer's timezone
- No push/text notifications yet (the original mockup's settings panel) — this would need a service like Resend (email) or Twilio (SMS) wired in next
- No edit/delete on events yet, only add (todos and routine steps can be removed)
