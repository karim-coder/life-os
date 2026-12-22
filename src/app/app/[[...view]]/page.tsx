import type { Metadata } from "next";
import { Shell } from "@/components/life-os/shell";
import { fromPath, viewName } from "@/lib/routes";

type Props = { params: Promise<{ view?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view = [] } = await params;
  return { title: viewName(fromPath(`/app/${view.join("/")}`).view), robots: { index: false, follow: false } };
}

export default async function AppPage({ params }: Props) {
  const { view = [] } = await params;
  return <Shell place={fromPath(`/app/${view.join("/")}`)} />;
}
