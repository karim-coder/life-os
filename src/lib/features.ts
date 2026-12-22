// Copy for the public feature pages. Keep every claim true of the app.
import type { DomainKey } from "./constants";

export interface Feature {
  slug: string;
  /** Which part of life lends the page its colour. */
  tone: DomainKey;
  nav: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  shot: string;
  alt: string;
  sections: { heading: string; body: string }[];
  faq: { q: string; a: string }[];
  related: string[];
}

export const FEATURES: Feature[] = [
  {
    slug: "task-manager",
    tone: "time_action",
    nav: "Tasks and planning",
    title: "Open-source task manager and weekly planner | Life OS",
    description: "Plan your week with a free, open-source task manager. Type tasks in plain words, drag them between days, repeat them, and self-host the lot.",
    h1: "A task manager that plans around your week",
    lede: "Write a task the way you would say it, then move it to the day it belongs. Tasks sit next to your bills, events and birthdays, so you see what the week really holds.",
    shot: "week",
    alt: "The week view in Life OS with tasks, bills and events on each day",
    sections: [
      { heading: "Type it in plain words", body: "“Pay rent friday 9am !high #home” becomes a high-priority task for Friday at 09:00 with a tag. Words like “every week” make it repeat. You see what was understood before you save." },
      { heading: "Move work, not dates", body: "Tasks are grouped into today, the next 7 days, later and no date. Drag one to another column or day, or use its calendar button from the keyboard. Every move can be undone." },
      { heading: "An inbox for half-formed thoughts", body: "Press ⌘K or Ctrl+K anywhere to save something without deciding where it goes. Later, sort the inbox in one pass: give things a home, snooze them, or delete them." },
      { heading: "Projects that show progress", body: "Group tasks, notes and habits under a project with a target date, and see how much is done." },
    ],
    faq: [
      { q: "Can tasks repeat?", a: "Yes. A task can repeat daily, on weekdays, weekly, monthly or yearly. When you finish it, the next one is created." },
      { q: "Can I see my tasks in another calendar app?", a: "You can export your dated items as an .ics file and import it into Google Calendar, Apple Calendar or Outlook. It is a one-time export, not a live sync." },
    ],
    related: ["focus-timer", "habit-tracker", "second-brain"],
  },
  {
    slug: "habit-tracker",
    tone: "health",
    nav: "Habit tracker",
    title: "Open-source habit tracker you can self-host | Life OS",
    description: "A free, open-source habit tracker with streaks, a half-year grid and a look at how each habit relates to your mood. No ads. Self-host it if you like.",
    h1: "A habit tracker that shows what the habit does for you",
    lede: "Tick off today, fill in the days you forgot, and see months at a glance. Because your mood lives in the same place, Life OS can compare the days with a habit to the days without it.",
    shot: "habits",
    alt: "The habits page in Life OS with a week of checkboxes and a half-year grid per habit",
    sections: [
      { heading: "Streaks without the guilt", body: "Each habit shows its current streak, its best streak and how many of the last 30 days you managed. Weekday habits don’t break at the weekend." },
      { heading: "Fix the days you forgot", body: "The last seven days are always open. If you ran on Tuesday but only remembered on Thursday, tick Tuesday." },
      { heading: "Habits and mood, side by side", body: "Insights shows your average mood on days with each habit and days without it, once there are enough of both. It is a pattern, not proof, and the page says so." },
      { heading: "Let the timer log it", body: "Attach a habit to the focus timer and finishing a session marks the habit as done." },
    ],
    faq: [
      { q: "Is the habit tracker free?", a: "Yes. Life OS is MIT-licensed open source. There is no paid plan and there are no ads." },
      { q: "Does it work on a phone?", a: "Yes. It runs in the browser and you can add it to your home screen. It needs a connection, as there is no offline mode yet." },
    ],
    related: ["journal", "focus-timer", "task-manager"],
  },
  {
    slug: "journal",
    tone: "mind_soul",
    nav: "Journal and reviews",
    title: "Open-source journal app with mood tracking | Life OS",
    description: "Write a daily journal, track mood and energy, and review each day and week in a free, open-source journal app you can host yourself.",
    h1: "A journal that remembers for you",
    lede: "Write freely, note how you felt, and close the day with a short review. Entries can link to the people, projects and goals they are about.",
    shot: "journal",
    alt: "A journal entry open in the Life OS editor with a mood chosen",
    sections: [
      { heading: "A quiet page to write on", body: "A full-page editor with headings, lists, quotes and links. Entries save themselves as you type, and an unfinished new entry waits for you as a draft." },
      { heading: "Mood and energy in two taps", body: "Check in from the Today page or inside an entry. The results become a chart you can read, with a table underneath if you prefer numbers." },
      { heading: "Daily and weekly reviews", body: "What went well, what was hard, what you learned, what comes next. Priorities from a review can become tasks in one click." },
      { heading: "On this day", body: "Life OS brings back what you wrote a year ago today, or two, or five." },
    ],
    faq: [
      { q: "Can I export my journal?", a: "Yes. Export everything as Markdown files you can open in any editor, or as a full JSON backup." },
      { q: "Is my journal encrypted?", a: "Traffic is encrypted when the site uses HTTPS, but entries are not end-to-end encrypted, so whoever runs the server could read them. For a private journal, run Life OS on a server you control." },
    ],
    related: ["habit-tracker", "second-brain", "self-hosted"],
  },
  {
    slug: "second-brain",
    tone: "network",
    nav: "Notes and links",
    title: "Open-source second brain with linked notes | Life OS",
    description: "Link notes, tasks, journals, people and projects in an open-source second brain, then see the connections on a map. Export to Markdown any time.",
    h1: "A second brain for more than notes",
    lede: "Any item can link to any other. A journal entry can point at the goal it worries about, a note at the trip it is for, a book at the habit it started.",
    shot: "connections",
    alt: "The connections map in Life OS showing projects and the items linked to them",
    sections: [
      { heading: "Links go both ways", body: "Link two things once and both sides show it. Open a project and you find its tasks, notes, journal entries and habits together." },
      { heading: "A map you can read", body: "Connections draws your projects as squares and items as circles, coloured by part of life. Filter it, search it, and open anything from it." },
      { heading: "Eight parts of a life", body: "Action, network, admin, growth, wealth, joy, health and mind. Every item can belong to one, and each has its own page." },
      { heading: "Find it again", body: "Search covers titles, text and tags across every kind of item." },
    ],
    faq: [
      { q: "What can I store?", a: "Notes, tasks, journal entries, habits, events, contacts, books and films, bills, goals, ideas, documents as text, and more. File uploads are not supported yet." },
      { q: "Can I get my notes out?", a: "Yes. Export everything as Markdown, CSV or JSON from Settings. The JSON backup can be restored into any copy of Life OS." },
    ],
    related: ["journal", "task-manager", "self-hosted"],
  },
  {
    slug: "focus-timer",
    tone: "growth",
    nav: "Focus timer",
    title: "Focus timer linked to your tasks and habits | Life OS",
    description: "A free Pomodoro-style focus timer that ticks off a habit or works on a task for you. Set your own lengths, keep it running while you move around.",
    h1: "A focus timer that knows what you are working on",
    lede: "Pick a task or a habit, press start, and work. When the time is up, the habit is logged for you.",
    shot: "focus",
    alt: "The focus timer in Life OS",
    sections: [
      { heading: "Your lengths, not ours", body: "Start with 25 minutes of focus, 5 of short break and 15 of long break, then change any of them." },
      { heading: "It keeps running", body: "Move to your notes or refresh the page and the timer carries on. The time left stays visible while you use the rest of the app." },
      { heading: "Counts towards something", body: "Attach a habit such as “Read” and finishing a session marks it done for today." },
    ],
    faq: [
      { q: "Is this a Pomodoro timer?", a: "Yes, by default: 25 minutes of focus and 5 of rest. You can set any lengths you like." },
    ],
    related: ["habit-tracker", "task-manager", "journal"],
  },
  {
    slug: "finance-tracker",
    tone: "wealth",
    nav: "Money",
    title: "Simple open-source finance tracker | Life OS",
    description: "See what comes in, what goes out and what your subscriptions cost each month. A simple, open-source finance tracker with no bank login.",
    h1: "Know what a normal month costs",
    lede: "Write down your income, bills and subscriptions once. Life OS works out a typical month and puts every due date on your calendar.",
    shot: "money",
    alt: "The Wealth and Career page in Life OS with monthly income, costs and savings",
    sections: [
      { heading: "A typical month at a glance", body: "Weekly, monthly and yearly amounts are turned into one monthly figure, so you can compare what comes in with what goes out." },
      { heading: "Subscriptions in one list", body: "Mark a cost as a subscription and see what they add up to together." },
      { heading: "Bills on the calendar", body: "Due dates appear beside your tasks and events, and repeating ones move forward by themselves." },
      { heading: "Savings goals", body: "Set a target, note what you have so far, and watch the gap close." },
    ],
    faq: [
      { q: "Does it connect to my bank?", a: "No. You enter amounts yourself. That keeps your bank details out of it, but it is not meant to replace accounting software." },
      { q: "Which currencies does it support?", a: "Amounts are shown in dollars for now." },
    ],
    related: ["task-manager", "second-brain", "self-hosted"],
  },
  {
    slug: "self-hosted",
    tone: "admin",
    nav: "Self-hosting",
    title: "Self-hosted life organizer with Docker | Life OS",
    description: "Run Life OS on your own server with Docker or Bun and PostgreSQL. MIT licence, your data in your own database, full export at any time.",
    h1: "Run it yourself and keep your data",
    lede: "Life OS is a Next.js app and a PostgreSQL database. Run both on a home server, a small VPS or a cloud host, and nobody else holds your journal.",
    shot: "today",
    alt: "The Today page in Life OS",
    sections: [
      { heading: "Start with Docker", body: "Clone the repository, copy the example settings, choose a secret, and run “docker compose up -d”. The database comes with it." },
      { heading: "Accounts for your household", body: "Everyone who signs up has their own private space. When all are in, turn off registration with one setting." },
      { heading: "Two-factor sign-in", body: "Turn on codes from an authenticator app, and sign in on your phone by scanning a QR code from a device you already use." },
      { heading: "Leave whenever you want", body: "Export to JSON, CSV, Markdown or a calendar file. The JSON backup restores into any other copy." },
    ],
    faq: [
      { q: "Which database does it need?", a: "PostgreSQL. The Docker setup includes one, and hosted databases such as Neon or Supabase work too." },
      { q: "Does it send my data anywhere?", a: "Not by default. The optional AI inbox sorting sends your inbox items and project names to the provider you choose, and only when you press the button." },
      { q: "What is the licence?", a: "MIT. You can use it, change it and share it, including commercially." },
    ],
    related: ["second-brain", "journal", "task-manager"],
  },
];

export const featureBySlug = (slug: string) => FEATURES.find((f) => f.slug === slug);
