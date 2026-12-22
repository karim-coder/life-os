import { ok } from "@/lib/api";
import { withUser } from "@/lib/route";
import { ensureDomains } from "@/lib/ownership";

export const dynamic = "force-dynamic";

// GET /api/domains
export const GET = withUser(async () => ok({ domains: await ensureDomains() }));
