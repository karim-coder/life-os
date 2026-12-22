import { siteConfig } from "./seo";

export const forkUrl = `${siteConfig.repositoryUrl}/fork`;

/** Public counts, refreshed a few times a day. Null when GitHub does not answer; the page then leaves them out. */
export async function repoStats(): Promise<{ stars: number; forks: number } | null> {
  try {
    const res = await fetch(siteConfig.repositoryUrl.replace("github.com", "api.github.com/repos"), {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 6 * 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const repo = await res.json();
    return { stars: repo.stargazers_count, forks: repo.forks_count };
  } catch {
    return null;
  }
}
