import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoButton } from "@/components/site/demo-button";
import { Faq, ForkButton, JsonLd, Shot, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { FEATURES, featureBySlug } from "@/lib/features";
import { faqJsonLd, pageMetadata, siteConfig } from "@/lib/seo";
import { hue } from "@/lib/site-colors";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => FEATURES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const feature = featureBySlug((await params).slug);
  return feature ? pageMetadata({ title: feature.title, description: feature.description, path: `/features/${feature.slug}` }) : {};
}

export default async function FeaturePage({ params }: Props) {
  const feature = featureBySlug((await params).slug);
  if (!feature) notFound();

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: siteConfig.name, item: siteConfig.url },
      { "@type": "ListItem", position: 2, name: feature.nav, item: `${siteConfig.url}/features/${feature.slug}` },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumb} />
      <JsonLd data={faqJsonLd(feature.faq)} />
      <div className="flood" style={hue(feature.tone)}>
        <SiteHeader />
        <div className="mx-auto max-w-7xl px-5 pb-44 pt-6 sm:px-8 sm:pb-64 lg:pt-10">
          <nav aria-label="Breadcrumb" className="text-sm font-medium">
            <Link href="/" className="underline underline-offset-4">Life OS</Link> <span aria-hidden>/</span> <span aria-current="page">{feature.nav}</span>
          </nav>
          <h1 className="mt-6 max-w-4xl text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-7xl">{feature.h1}</h1>
          <p className="mt-6 max-w-2xl text-lg font-medium leading-relaxed sm:text-xl">{feature.lede}</p>
          <div className="mt-8 flex flex-wrap gap-3"><DemoButton className="ink-button" /><ForkButton outline /></div>
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <Shot name={feature.shot} alt={feature.alt} priority sizes="(min-width: 1280px) 1216px, 100vw" className="relative -mt-32 sm:-mt-48" />

        <dl className="mt-16 border-t border-border">
          {feature.sections.map((s) => (
            <div key={s.heading} className="grid gap-2 border-b border-border py-7 md:grid-cols-[1fr_1.4fr] md:gap-10">
              <dt><h2 className="text-2xl font-bold sm:text-3xl">{s.heading}</h2></dt>
              <dd className="max-w-xl text-lg text-muted-foreground">{s.body}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-16 max-w-3xl">
          <h2 className="mb-6 text-3xl font-semibold">Questions</h2>
          <Faq items={feature.faq} />
        </section>

        <section className="mt-16">
          <h2 className="mb-5 text-2xl font-semibold">Works with</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {feature.related.map((slug) => {
              const f = featureBySlug(slug)!;
              return (
                <li key={slug}>
                  <Link href={`/features/${slug}`} style={hue(f.tone)} className="flood bright block h-full rounded-2xl p-6">
                    <span className="font-display text-2xl font-bold">{f.nav}</span>
                    <span className="mt-2 block">{f.lede}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
