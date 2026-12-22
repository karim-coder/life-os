import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoButton } from "@/components/site/demo-button";
import { Faq, JsonLd, Shot, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { FEATURES, featureBySlug } from "@/lib/features";
import { faqJsonLd, pageMetadata, siteConfig } from "@/lib/seo";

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
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 lg:pt-14">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link href="/" className="hover:underline">Life OS</Link> <span aria-hidden>/</span> <span aria-current="page">{feature.nav}</span>
        </nav>
        <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.06] sm:text-5xl lg:text-6xl">{feature.h1}</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{feature.lede}</p>
        <div className="mt-8"><DemoButton /></div>
        <Shot name={feature.shot} alt={feature.alt} priority className="mt-12" />

        <dl className="mt-16 border-t border-border">
          {feature.sections.map((s) => (
            <div key={s.heading} className="grid gap-2 border-b border-border py-7 md:grid-cols-[1fr_1.4fr] md:gap-10">
              <dt><h2 className="text-2xl font-semibold">{s.heading}</h2></dt>
              <dd className="max-w-xl text-muted-foreground">{s.body}</dd>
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
                  <Link href={`/features/${slug}`} className="block h-full rounded-xl border border-border bg-card p-5 hover:border-ring">
                    <span className="font-display text-lg font-semibold">{f.nav}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{f.lede}</span>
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
