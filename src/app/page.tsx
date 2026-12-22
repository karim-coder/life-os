import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DemoButton } from "@/components/site/demo-button";
import { HeroWheel } from "@/components/site/hero-wheel";
import { QuickDemo } from "@/components/site/quick-demo";
import { Faq, JsonLd, Shot, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { FEATURES } from "@/lib/features";
import { faqJsonLd, pageMetadata, siteConfig } from "@/lib/seo";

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

const feature = (slug: string) => FEATURES.find((f) => f.slug === slug)!;

function FeatureCard({ slug, text, className }: { slug: string; text: string; className?: string }) {
  const f = feature(slug);
  return (
    <Link href={`/features/${slug}`} className={`group flex flex-col ${className ?? ""}`}>
      <Shot name={f.shot} alt={f.alt} card sizes="(min-width: 1024px) 620px, 100vw" className="group-hover:border-ring" />
      <h3 className="mt-4 font-display text-xl font-semibold group-hover:underline">{f.nav}</h3>
      <p className="mt-1 max-w-md text-muted-foreground">{text}</p>
    </Link>
  );
}

export default function LandingPage() {
  return (
    <>
      <JsonLd data={software} />
      <JsonLd data={faqJsonLd(FAQ)} />
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div>
            <h1 className="text-5xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">Your whole life, in one place</h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Life OS is an open-source personal operating system. Tasks, habits, journal, calendar, money and notes live together and link to each other. Use it here, or run it on your own server.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <DemoButton />
              <Button asChild size="lg" variant="outline"><Link href="/login?mode=register">Create an account</Link></Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">The demo is a shared account, so you can look around without signing up.</p>
          </div>
          <HeroWheel />
        </section>

        <section className="border-y border-border bg-sidebar py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">Start the day knowing what matters</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">Today gathers what is due, what slipped, your habits and what is coming up.</p>
            <Shot name="today" alt="The Today page in Life OS with tasks, the life wheel and a mood check-in" className="mt-10" />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div>
            <h2 className="text-3xl font-semibold sm:text-4xl">Write it the way you’d say it</h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              Dates, times, repeats, priorities and tags are picked out as you type. Press ⌘K or Ctrl+K anywhere in the app to add something and get back to what you were doing.
            </p>
          </div>
          <QuickDemo />
        </section>

        <section id="features" className="scroll-mt-6 border-t border-border py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">One set of tools that know about each other</h2>
            <div className="mt-10 grid gap-x-8 gap-y-14 lg:grid-cols-12">
              <FeatureCard slug="task-manager" className="lg:col-span-7" text="Drag work between days, next to the bills and birthdays that also need you." />
              <FeatureCard slug="habit-tracker" className="lg:col-span-5 lg:self-end" text="Streaks, months at a glance, and how your mood differs on the days you did it." />
              <FeatureCard slug="journal" className="lg:col-span-5" text="Write, note how you felt, and close the day or the week with a short review." />
              <FeatureCard slug="second-brain" className="lg:col-span-7" text="Link anything to anything, then see the shape of it on a map." />
            </div>
            <ul className="mt-14 grid gap-x-8 border-t border-border sm:grid-cols-2">
              {["focus-timer", "finance-tracker"].map((slug) => (
                <li key={slug} className="border-b border-border py-5">
                  <Link href={`/features/${slug}`} className="font-display text-xl font-semibold hover:underline">{feature(slug).nav}</Link>
                  <p className="mt-1 text-muted-foreground">{feature(slug).lede}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-y border-border bg-sidebar py-16 lg:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-3xl font-semibold sm:text-4xl">Run it yourself</h2>
              <p className="mt-3 max-w-md text-muted-foreground">
                The app and its PostgreSQL database start together with Docker. Your data stays on your machine, and you can export all of it at any time.
              </p>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-medium text-primary">
                <Link href="/features/self-hosted" className="hover:underline">About self-hosting</Link>
                <a href={siteConfig.repositoryUrl} className="hover:underline">Source on GitHub</a>
              </p>
            </div>
            <pre tabIndex={0} aria-label="Commands to start Life OS" className="overflow-x-auto rounded-xl border border-border bg-card p-5 font-mono text-sm leading-7">
{`git clone ${siteConfig.repositoryUrl}.git
cd life-os
echo "SESSION_SECRET=$(openssl rand -hex 32)" > .env
docker compose up -d`}
            </pre>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-24">
          <h2 className="mb-8 text-3xl font-semibold sm:text-4xl">Questions</h2>
          <Faq items={FAQ} />
          <div className="mt-12 flex flex-wrap items-center gap-4"><DemoButton /><span className="text-muted-foreground">See it with sample data first.</span></div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
