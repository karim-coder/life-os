import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/life-os/life-wheel";
import { FEATURES } from "@/lib/features";
import { siteConfig } from "@/lib/seo";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold">
          <Logo /> Life OS
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-5 text-sm sm:gap-7">
          <Link href="/#features" className="hidden hover:underline sm:block">Features</Link>
          <Link href="/features/self-hosted" className="hidden hover:underline sm:block">Self-hosting</Link>
          <a href={siteConfig.repositoryUrl} className="hover:underline">GitHub</a>
          <Link href="/app" prefetch={false} className="rounded-md border border-input px-3 py-1.5 font-medium hover:bg-accent">Sign in</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 text-sm sm:px-8 md:grid-cols-[1fr_2fr]">
        <div>
          <p className="flex items-center gap-2.5 font-display text-lg font-semibold"><Logo /> Life OS</p>
          <p className="mt-3 max-w-xs text-muted-foreground">Open source under the MIT licence.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
          {FEATURES.map((f) => <Link key={f.slug} href={`/features/${f.slug}`} className="hover:underline">{f.nav}</Link>)}
          <a href={siteConfig.repositoryUrl} className="hover:underline">Source code</a>
          <a href={`${siteConfig.repositoryUrl}/issues`} className="hover:underline">Report a problem</a>
        </nav>
      </div>
    </footer>
  );
}

/** A real screenshot in the visitor's theme. `card` picks the closer 4:3 picture made for small frames. */
export function Shot({ name, alt, card, priority, sizes = "(min-width: 1152px) 1088px, 100vw", className }: { name: string; alt: string; card?: boolean; priority?: boolean; sizes?: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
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
        <details key={q} className="group py-4">
          <summary className="cursor-pointer list-none font-medium marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-baseline justify-between gap-4">{q}<span aria-hidden className="text-muted-foreground group-open:rotate-45">+</span></span>
          </summary>
          <p className="mt-2 max-w-2xl text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
