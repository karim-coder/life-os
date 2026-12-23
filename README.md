# Life OS

Your life, open source. Life OS is an open-source personal operating system: tasks, habits, journal, calendar, money, people and notes in one web app, where anything can link to anything.

**[Live site](https://life-os-me.vercel.app)** · **[Try the demo](https://life-os-me.vercel.app/login)** (one click, no sign-up) · **[Self-host it](#self-hosting)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/today-dark.webp">
  <img src="./public/screenshots/today-light.webp" alt="The Today page with tasks, the life wheel and a mood check-in">
</picture>

| Week | Habits |
| --- | --- |
| <img src="./public/screenshots/week-light.webp" alt="Week view with tasks, bills and events"> | <img src="./public/screenshots/habits-light.webp" alt="Habits with streaks and a year grid"> |

| Connections | Insights |
| --- | --- |
| <img src="./public/screenshots/connections-light.webp" alt="Map of linked projects and items"> | <img src="./public/screenshots/insights-light.webp" alt="Charts of mood, energy and habits"> |

## What it does

- **Quick add.** Type `Pay rent friday 9am !high #home` and the date, time, priority and tag are picked out. Works from anywhere with `⌘K` or `Ctrl+K`.
- **Tasks and week.** Group by when things are due, drag to reschedule, repeat daily to yearly, undo any move.
- **Calendar.** Tasks, bills, events and birthdays together.
- **Habits.** Streaks, a year grid, and catching up on days you forgot.
- **Focus timer.** Keeps running while you move around, and logs the habit you attached.
- **Journal and reviews.** A full-page editor that saves itself, mood and energy, daily and weekly reviews.
- **Insights.** Mood, habits, money and projects, including your average mood with and without each habit.
- **Links and connections.** Link any two items and see the result on a map.
- **Money.** A typical month, subscriptions, upcoming bills and savings goals. No bank connection.
- **Eight life domains.** Each with its own page: action, network, admin, growth, wealth, joy, health and mind.
- **Your data.** Private per account. Export to JSON, CSV, Markdown or `.ics`, and restore from JSON.
- **Sign-in.** Email and password, optional two-factor codes, and QR sign-in for a second device.
- **Optional AI.** Suggests where inbox items belong, using a provider you set up. Nothing is sent until you ask.

### Make it yours

The eight domains live in [`src/lib/constants.ts`](./src/lib/constants.ts). Change the names, icons or colours there and the menu, the wheel and the pages follow. Keep each `key` as it is, because saved items point to it. The [landing page](https://life-os-me.vercel.app/#yours) has an editor that writes the code for you.

### Wanted

Not there yet: offline use, file uploads, live calendar sync, currencies other than dollars, and end-to-end encryption.

## Self-hosting

### With Docker

```bash
git clone https://github.com/karim-coder/life-os.git
cd life-os
echo "SESSION_SECRET=$(openssl rand -hex 32)" > .env
docker compose up -d
```

Open <http://localhost:3000> and create your account. PostgreSQL is included and its data lives in a Docker volume. Once everyone has an account, add `DISABLE_REGISTRATION=true` to `.env` and run `docker compose up -d` again.

For access from outside your home, put it behind HTTPS. The included `Caddyfile` is a starting point.

### Without Docker

You need [Bun](https://bun.sh), Node.js 20.9 or newer, and PostgreSQL.

```bash
git clone https://github.com/karim-coder/life-os.git
cd life-os
bun install
cp .env.example .env      # then set DATABASE_URL and SESSION_SECRET
bun run db:push
bun run dev               # or: bun run build && bun run start
```

### On Vercel

Import the repository, then set `DATABASE_URL` (Neon and Supabase both work) and `SESSION_SECRET`. The build creates and updates the tables.

### Settings

| Variable | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection |
| `SESSION_SECRET` | In production | Signs sign-in cookies. Use `openssl rand -hex 32`. If it is missing or still the example, a key is made from the password in `DATABASE_URL`, when that has 12 characters or more |
| `DISABLE_DEMO` | No | `true` turns off the shared demo account. Already on in Docker |
| `DISABLE_REGISTRATION` | No | `true` stops new sign-ups |
| `NEXT_PUBLIC_SITE_URL` | No | Public address for search engines and link previews. Read at build time |

AI providers are set up inside the app, under Settings. OpenAI-compatible services and local servers such as Ollama work with a base URL. The Z.AI option needs a `.z-ai-config` file on the server.

## Upgrading from version 1

Version 1 did not tie data to an account, so **anyone who could reach a copy could read everything in it**. Please upgrade.

1. Export a backup from Settings.
2. Set a strong `SESSION_SECRET`. Production never signs with the example value.
3. Run `bun run db:push`, then start the new version. Everyone has to sign in again.
4. If the copy has one account, your old data is attached to it when you sign in. If it has several, old data stays hidden until you say whose it is:

```bash
bun run db:claim                    # shows how much has no owner
bun run db:claim you@example.com    # gives all of it to that account
```

## Development

| Command | What it does |
| --- | --- |
| `bun run dev` | Start on port 3000 |
| `bun run lint`, `bun run typecheck` | Check the code |
| `bun run test` | Run the tests. `DATABASE_URL` must point to a database with `test` or `scratch` in its name |
| `bun run db:seed you@example.com` | Add sample data to an empty account |

```
prisma/              Database schema
scripts/             Seed and claim commands
src/app/             Pages and API routes
src/components/      life-os (the app), site (public pages), ui (shadcn/ui)
src/lib/             Sessions, ownership, dates, quick-add parser, exports
src/store/           Client state
tests/               API, date and parser tests
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma and TanStack Query.

Every data route goes through `withUser` in `src/lib/route.ts`. Always filter by its `userId`.

Press `?` in the app for keyboard shortcuts.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)
