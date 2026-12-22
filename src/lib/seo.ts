import type { Metadata } from "next";

export const siteConfig = {
  name: "Life OS",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://life-os-me.vercel.app").replace(/\/+$/, ""),
  repositoryUrl: "https://github.com/karim-coder/life-os",
  author: "karim-coder",
  title: "Life OS: open-source personal operating system",
  description:
    "Free, open-source app for tasks, habits, journal, calendar, money and notes, all linked together. Try the demo or self-host it on your own server.",
};

/** Metadata for a public page, with its own canonical address and share card. */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website", url: path, siteName: siteConfig.name, title, description, locale: "en_US",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "Life OS: your whole life in one place" }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  };
}

export function faqJsonLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
