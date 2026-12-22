# Contributing to Life OS

Thank you for your interest in contributing! This document outlines how to get started.

## Getting Started

1. Fork the repository, then clone your fork
2. Install dependencies: `bun install`
3. Create a PostgreSQL database and run `cp .env.example .env`, then set `DATABASE_URL`
4. Create the tables: `bun run db:push`
5. Start the app with `bun run dev` and create an account
6. Optional: `bun run db:seed you@example.com` adds sample data to it

## Development Workflow

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes
3. Run `bun run lint`, `bun run typecheck` and `bun run test`
4. Commit with clear messages: `git commit -m "feat: add habit streak counter"`
5. Push to your fork: `git push origin feature/my-feature`
6. Open a Pull Request

## Commit Convention

We use conventional commits:
- `feat:` — New feature
- `fix:` — Bug fix
- `docs:` — Documentation
- `style:` — Formatting/style
- `refactor:` — Code refactoring
- `test:` — Tests
- `chore:` — Build/tooling

## Code Style

- TypeScript throughout with strict typing
- Use existing shadcn/ui components when possible
- Follow the existing file structure conventions
- Keep components focused and reusable
- Wrap data routes in `withUser` and filter every query by its `userId`. Add a test when you add a route
- Use Tailwind CSS classes (no inline styles except for dynamic values)

## Pull Request Guidelines

- Describe what your PR does and why
- Include screenshots for UI changes
- Make sure lint, types and tests pass
- Keep PRs focused — one feature/fix per PR

## Reporting Issues

Use GitHub Issues with the appropriate template (bug report or feature request).

## Code of Conduct

Be kind, respectful, and constructive. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
