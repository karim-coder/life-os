import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DemoButton } from "@/components/site/demo-button";
import { Hero } from "@/components/site/hero";
import { MakeItYours } from "@/components/site/make-it-yours";
import { Playground } from "@/components/site/playground";
import { StartTabs } from "@/components/site/start-tabs";
import { Faq, ForkButton, JsonLd, Shot, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { FEATURES, featureBySlug } from "@/lib/features";
import { forkUrl } from "@/lib/github";
import { faqJsonLd, pageMetadata, siteConfig } from "@/lib/seo";
import { hue } from "@/lib/site-colors";

export const metadata = pageMetadata({ title: siteConfig.title, description: siteConfig.description, path: "/" });

const FAQ = [
  { q: "What is Life OS?", a: "Life OS is a personal operating system: one app for tasks, habits, journal, calendar, money, people and notes. Items can link to each other, so a journal entry can point at the project it is about." },
  { q: "Is it free?", a: "Yes. It is open source under the MIT licence, with no paid plan and no ads." },
  { q: "Do I need to install anything?", a: "No. You can use the hosted version in your browser and add it to your home screen. If you would rather keep the data yourself, run it on your own server." },
  { q: "Who can see my data?", a: "Only you can see it in the app. It is not end-to-end encrypted, so whoever runs the server could read the database. For sensitive things, host your own copy." },
  { q: "Can I take my data with me?", a: "Yes. Export to JSON, CSV, Markdown or a calendar file from Settings. A JSON backup restores into any other copy of Life OS." },
  { q: "Does it use AI?", a: "Only if you want it to. You can connect an AI provider to suggest where inbox items belong. Nothing is sent until you press that button." },
];

const software = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${siteConfig.url}/#site`, name: siteConfig.name, url: siteConfig.url },
    {
      "@type": "SoftwareApplication",
      name: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Any, in a web browser",
      isAccessibleForFree: true,
      license: `${siteConfig.repositoryUrl}/blob/main/LICENSE`,
      sameAs: siteConfig.repositoryUrl,
      screenshot: `${siteConfig.url}/screenshots/today-light.webp`,
      featureList: FEATURES.map((f) => f.nav),
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ],
};

const MATS: { slug: string; line: string; className: string }[] = [
  { slug: "task-manager", line: "Your week, with the bills and birthdays in it", className: "lg:col-span-7" },
  { slug: "habit-tracker", line: "See what a habit does to your mood", className: "lg:col-span-5" },
  { slug: "journal", line: "A quiet page that saves itself", className: "lg:col-span-5" },
  { slug: "second-brain", line: "Link anything to anything", className: "lg:col-span-7" },
  { slug: "focus-timer", line: "A timer that logs the habit for you", className: "lg:col-span-6" },
  { slug: "finance-tracker", line: "What a normal month really costs", className: "lg:col-span-6" },
];

const START = [
  {
    name: "Docker",
    code: `git clone ${siteConfig.repositoryUrl}.git\ncd life-os\necho "SESSION_SECRET=$(openssl rand -hex 32)" > .env\ndocker compose up -d`,
    note: "Starts the app and its PostgreSQL database, then open localhost:3000.",
  },
  {
    name: "Bun",
    code: `git clone ${siteConfig.repositoryUrl}.git\ncd life-os && bun install\ncp .env.example .env   # set DATABASE_URL\nbun run db:push && bun run dev`,
    note: "Best for changing the code. You need PostgreSQL running.",
  },
];

const DEPLOY = `https://vercel.com/new/clone?${new URLSearchParams({
  "repository-url": siteConfig.repositoryUrl,
  env: "DATABASE_URL,SESSION_SECRET",
  envDescription: "A PostgreSQL address, and a long random string that signs sign-in cookies",
  envLink: `${siteConfig.repositoryUrl}#settings`,
})}`;

const WANTED = [
  ["Offline mode", "Keep working on the train, sync later"],
  ["Live calendar sync", "Google and Apple, both ways"],
  ["File uploads", "Photos in the journal, papers in the vault"],
  ["More currencies", "It only speaks dollars today"],
  ["End-to-end encryption", "So even the server can’t read a journal"],
];

export default function LandingPage() {
  return (
    <>
      <JsonLd data={software} />
      <JsonLd data={faqJsonLd(FAQ)} />
      <Hero header={<SiteHeader />}>
        <h1 className="text-[clamp(3.6rem,8.2vw,7.5rem)] font-bold leading-[0.88] tracking-[-0.045em]">Your life, open source</h1>
        <p className="mt-7 max-w-lg text-lg font-medium leading-relaxed sm:text-xl">
          A personal operating system for tasks, habits, journal, money and people, all linked together. Fork it, host it, and shape it around the life you actually have.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ForkButton />
          <DemoButton className="ink-outline" />
        </div>
      </Hero>

      <main>
        <section id="play" className="scroll-mt-4 py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <h2 className="max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Go on, use it</h2>
            <p className="mb-9 mt-4 max-w-xl text-lg text-muted-foreground">This is a small working copy. Type a task the way you’d say it, tick things off, drag them to another day, fill in a habit.</p>
            <Playground />
          </div>
        </section>

        <section id="features" className="scroll-mt-4 pb-20 lg:pb-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <h2 className="mb-10 max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-6xl">The full thing goes a lot further</h2>
            <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
              {MATS.map(({ slug, line, className }) => {
                const f = featureBySlug(slug)!;
                return (
                  <Link key={slug} href={`/features/${slug}`} style={hue(f.tone)} className={`flood bright group flex flex-col overflow-hidden rounded-2xl ${className}`}>
                    <div className="p-6 sm:p-8">
                      <h3 className="font-display text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-4xl">{line}</h3>
                      <p className="mt-3 inline-flex items-center gap-1.5 font-medium underline decoration-2 underline-offset-4">{f.nav} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></p>
                    </div>
                    <div className="mt-auto h-64 pl-6 sm:h-80 sm:pl-8">
                      <Shot name={f.shot} alt={f.alt} card sizes="(min-width: 1024px) 700px, 100vw" className="h-full rounded-b-none rounded-tr-none border-b-0 border-r-0 transition-transform duration-300 group-hover:-translate-y-1.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="yours" className="scroll-mt-0 bg-[oklch(0.23_0.035_168)] py-20 text-white lg:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 className="max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Your life has other parts? Change them</h2>
            <p className="mb-10 mt-4 max-w-xl text-lg text-white/80">Life OS is built around eight parts, and they all live in one file. Rename them and recolour them here, then take the code with you.</p>
            <MakeItYours forkUrl={forkUrl} />
          </div>
        </section>

        <section id="fork" className="scroll-mt-0 bg-sidebar py-20 lg:py-28">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
            <div className="min-w-0">
              <h2 className="text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Running in four commands</h2>
              <p className="mb-8 mt-4 max-w-lg text-lg text-muted-foreground">Your server, your database, your rules. Export everything whenever you like.</p>
              <StartTabs options={START} />
              <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-medium text-primary">
                <a href={DEPLOY} className="underline underline-offset-4">Deploy to Vercel</a>
                <Link href="/features/self-hosted" className="underline underline-offset-4">About self-hosting</Link>
              </p>
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Looking for something to build?</h2>
              <p className="mt-4 max-w-lg text-lg text-muted-foreground">These are missing, and people would use them.</p>
              <ul className="mt-6 border-t border-border">
                {WANTED.map(([name, why]) => (
                  <li key={name} className="border-b border-border">
                    <a href={`${siteConfig.repositoryUrl}/issues/new?${new URLSearchParams({ title: `I'd like to build: ${name}` })}`} className="group flex items-center justify-between gap-4 py-4">
                      <span><span className="block font-display text-xl font-semibold group-hover:underline">{name}</span><span className="text-muted-foreground">{why}</span></span>
                      <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">I’ll build it <ArrowRight className="size-4" aria-hidden /></span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-muted-foreground">Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma and PostgreSQL.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-8 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.7fr] lg:py-28">
          <h2 className="text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Questions</h2>
          <Faq items={FAQ} />
        </section>

        <section style={hue("health")} className="flood bright py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 className="max-w-4xl text-5xl font-bold leading-[0.95] tracking-[-0.04em] sm:text-7xl lg:text-8xl">It’s your life. Go change it</h2>
            <div className="mt-10 flex flex-wrap gap-3"><ForkButton /><DemoButton className="ink-outline" /></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
