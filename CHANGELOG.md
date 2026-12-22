# Changelog

All notable changes to Life OS will be documented in this file.

## [Unreleased]

## [2.0.0] - 2026-12-23

See [Upgrading from version 1](README.md#upgrading-from-version-1).

### Security
- Every item, project, review and tag now belongs to one account. Before, any visitor with a made-up cookie could read and change everyone's data
- Sessions are signed, end when the password changes, and need the second factor when it is on
- Sign-in and code attempts are limited
- Production refuses to run with the example `SESSION_SECRET`
- The example Caddyfile no longer exposes other ports on the server

### Added
- Quick add that understands dates, times, repeats, priorities and tags
- Task board and week view with drag to reschedule, and undo
- Habits page with a year grid, and catching up on past days
- Focus timer that keeps running across views and reloads
- Snooze in the inbox
- Mood with and without each habit in Insights, including moods from journal entries
- Export to Markdown and `.ics`
- An address for every view and item, so links, back and reload work
- `DISABLE_DEMO`, `DISABLE_REGISTRATION` and `NEXT_PUBLIC_SITE_URL`
- Public pages for each feature, with a sitemap, share image and app icons
- Tests, run in CI against PostgreSQL

### Changed
- New design in light and dark, with a mobile layout
- Docker now starts PostgreSQL alongside the app
- Journal entries save themselves

### Fixed
- Opening a journal entry before it had loaded could blank it
- Repeating income was counted as a subscription
- The connections map kept using the processor while open

### Removed
- SQLite instructions. The schema has needed PostgreSQL for some time

## [1.0.0] — 2026-06-19

### Added
- Digital Brain with bi-directional linking (17 item types)
- Master Calendar with layer filtering
- Quick Capture (⌘K) with inbox processing
- Focus timer with custom durations, sound, and habit auto-logging
- Rich WYSIWYG journal editor with MDXEditor
- Reviews & reflections (daily + weekly) with mood/energy tracking
- Insights dashboard with mood trends, habit heatmaps, and finance charts
- Brain Graph (force-directed network visualization with zoom/pan/search)
- Sanctuary (breathing exercises, affirmations, vision board)
- Weekly Agenda view
- Command palette (⌘P) with Vim-style navigation
- Keyboard shortcuts overlay (?)
- Authentication with email/password + optional TOTP 2FA
- QR code login (sign in on another device from Settings)
- PWA support (installable, manifest)
- Browser notifications for overdue tasks
- Onboarding flow for new users
- Data backup/restore (JSON export/import)
- CSV export (finances, reviews, all items)
- Recurring task automation (scheduler runs on page load)
- AI Smart Inbox Processing (configurable provider: Z.AI SDK, OpenAI-compatible, custom)
- Settings page with AI toggle, provider config, theme, notifications, database info
- Public landing page at /
- Domain-specific widgets for all 8 life domains
- Animated view transitions
- Dark mode with system detection
- Docker support (Dockerfile + docker-compose)
