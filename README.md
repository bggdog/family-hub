# Family Hub

A warm, collaborative planner for the whole family — a shared calendar, household + per-child to-do lists, a daily routine page for each kid, and a weekly budget.

Built with Next.js (App Router), Tailwind CSS, shadcn/ui, Drizzle ORM, and Neon Postgres.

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
- **Budget** — a weekly spending tracker, folded in from the Abide app

## Budget

Weeks run Sunday–Saturday in `America/Chicago`, and totals come from each
expense's date, so a new week starts fresh without deleting history.

| Category | Default weekly limit |
| --- | --- |
| Groceries | $150 |
| Dining Out & Fast Food | $75 |
| Gasoline | $40 |
| Personal & Shopping | $75 |
| Entertainment & Misc | $50 |

- An expense belongs either to one member or to the whole family. A family
  expense is split evenly between the members when one of them views their own
  budget, with spare cents dealt to the earliest members so the parts sum to
  exactly what was charged. Each weekly limit is split the same way.
- Limits are edited in **Budget → Settings** and take effect from the current
  week onward; past weeks keep the limits they were scored against.
- Unspent money rolls over week to week, and overspending carries forward as a
  deficit. Groceries is excluded, since it is a fixed weekly shop.
- The two illustrated companions react to the week — cheering when you are
  comfortably under, sharing a slice when dining money runs low, and looking
  shocked when you go over. They respect `prefers-reduced-motion`.
- Budget settings also holds the light/dark toggle. Light is the default; the
  choice is remembered per browser.

Run `npm test` for the week, share, rollover and limit unit tests.

## Known simplifications for v1

- No email delivery yet — invites are a code you share directly, not an emailed link
- "Today" uses the server's local date rather than each viewer's timezone
- No push/text notifications yet (the original mockup's settings panel) — this would need a service like Resend (email) or Twilio (SMS) wired in next
- No edit/delete on events yet, only add (todos and routine steps can be removed)
