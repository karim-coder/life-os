import Link from "next/link";
import Image from "next/image";
import { GitFork, Star } from "lucide-react";
import { Logo } from "@/components/life-os/life-wheel";
import { ThemeToggle } from "@/components/theme-toggle";
import { FEATURES } from "@/lib/features";
import { forkUrl, repoStats } from "@/lib/github";
import { siteConfig } from "@/lib/seo";
import { cn } from "@/lib/utils";

const count = new Intl.NumberFormat("en", { notation: "compact" });

/** Sits on a `.flood`, so it borrows its ink. */
export async function SiteHeader() {
  const stats = await repoStats();
  return (
    <header className="relative z-10">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded font-display text-xl font-semibold">
          <span className="rounded-full bg-[oklch(0.2_0.03_168)] p-1"><Logo className="size-7" /></span> Life OS
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 text-[15px] font-medium sm:gap-2">
          {[["/#play", "Play with it"], ["/#yours", "Make it yours"], ["/#fork", "Run it"]].map(([href, name]) => (
            <Link key={href} href={href} className="hidden rounded-md px-3 py-2 underline-offset-4 hover:underline lg:block">{name}</Link>
          ))}
          <a href={siteConfig.repositoryUrl} className="flex items-center gap-1.5 rounded-md px-3 py-2 underline-offset-4 hover:underline">
            GitHub
            {!!stats?.stars && <span className="hidden items-center gap-1 tabular-nums min-[380px]:flex" aria-label={`${stats.stars} stars`}><Star className="size-4 fill-current" aria-hidden />{count.format(stats.stars)}</span>}
          </a>
          <ThemeToggle className="hover:bg-[color-mix(in_oklab,var(--ink)_10%,transparent)]" />
          <Link href="/app" prefetch={false} className="ink-outline whitespace-nowrap rounded-lg px-3.5 py-1.5">Sign in</Link>
        </nav>
      </div>
    </header>
  );
}

export async function ForkButton({ outline }: { outline?: boolean }) {
  const stats = await repoStats();
  return (
    <a href={forkUrl} className={cn("inline-flex h-12 items-center gap-2.5 rounded-lg px-5 font-semibold", outline ? "ink-outline" : "ink-button")}>
      <GitFork className="size-5" aria-hidden /> Fork on GitHub
      {!!stats?.forks && <span className="tabular-nums opacity-85" aria-label={`${stats.forks} forks so far`}>{count.format(stats.forks)}</span>}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto grid max-w-7xl gap-10 px-5 py-12 text-sm sm:px-8 md:grid-cols-[1fr_2fr]">
      <div>
        <p className="flex items-center gap-2.5 font-display text-lg font-semibold"><Logo /> Life OS</p>
        <p className="mt-3 max-w-xs text-muted-foreground">MIT licensed. Use it, change it, share it.</p>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
        {FEATURES.map((f) => <Link key={f.slug} href={`/features/${f.slug}`} className="hover:underline">{f.nav}</Link>)}
        <a href={siteConfig.repositoryUrl} className="hover:underline">Source code</a>
        <a href={`${siteConfig.repositoryUrl}/issues`} className="hover:underline">Report a problem</a>
      </nav>
    </footer>
  );
}

/** A real screenshot in the visitor's theme. `card` picks the closer 4:3 picture made for small frames. */
export function Shot({ name, alt, card, priority, sizes = "(min-width: 1152px) 1088px, 100vw", className }: { name: string; alt: string; card?: boolean; priority?: boolean; sizes?: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-black/10 bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] dark:border-white/10", className)}>
      {(["light", "dark"] as const).map((theme) => (
        <Image
          key={theme}
          src={`/screenshots/${name}${card ? "-card" : ""}-${theme}.webp`}
          alt={alt}
          width={card ? 1360 : 2160}
          height={card ? 1020 : 1350}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          className={cn("w-full", theme === "light" ? "dark:hidden" : "hidden dark:block")}
        />
      ))}
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map(({ q, a }) => (
        <details key={q} className="group py-5 text-lg">
          <summary className="cursor-pointer list-none font-medium marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-baseline justify-between gap-4">{q}<span aria-hidden className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45">+</span></span>
          </summary>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
