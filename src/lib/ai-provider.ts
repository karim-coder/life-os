// AI Provider abstraction — supports z-ai-sdk, OpenAI-compatible, and custom endpoints
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";

export interface AIPrefs {
  aiEnabled: boolean;
  aiProvider: "z-ai-sdk" | "openai-compatible" | "custom";
  aiApiKey: string;
  aiBaseUrl: string;
  aiModel: string;
}

const DEFAULT_PREFS: AIPrefs = {
  aiEnabled: true,
  aiProvider: "z-ai-sdk",
  aiApiKey: "",
  aiBaseUrl: "",
  aiModel: "",
};

export async function getAIPrefs(userId: string): Promise<AIPrefs> {
  const setting = await db.setting.findUnique({ where: { id: `prefs-${userId}` } });
  if (!setting) return DEFAULT_PREFS;

  return { ...DEFAULT_PREFS, ...JSON.parse(setting.value) };
}

/**
 * On a shared host, users must not be able to point the server at its own
 * network. Self-hosters keep local endpoints such as Ollama and LM Studio.
 */
export function assertAllowedBaseUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("The AI base URL is not a valid URL");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("The AI base URL must use http or https");
  if (!process.env.VERCEL) return;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const isIp = /^[\d.]+$/.test(host) || host.includes(":");
  if (url.protocol !== "https:" || isIp || !host.includes(".") || /\.(local|internal|localhost)$/.test(host)) {
    throw new Error("This server only allows public https AI endpoints");
  }
}

export async function aiChatCompletion(
  prefs: AIPrefs,
  messages: { role: string; content: string }[],
): Promise<string> {
  if (!prefs.aiEnabled) throw new Error("AI features are disabled");

  if (prefs.aiProvider === "z-ai-sdk" || (!prefs.aiApiKey && !prefs.aiBaseUrl)) {
    // Reads .z-ai-config from the project, the home folder or /etc.
    const zai = await ZAI.create().catch(() => {
      throw new Error("AI isn't set up yet. Choose a provider and add its key in Settings.");
    });
    const completion = await zai.chat.completions.create({
      messages: messages as any,
      thinking: { type: "disabled" },
    });
    return completion.choices[0]?.message?.content || "";
  }

  if (prefs.aiProvider === "openai-compatible" || prefs.aiProvider === "custom") {
    // Use OpenAI-compatible API (works with OpenAI, Groq, Together, Anyscale, etc.)
    const baseUrl = prefs.aiBaseUrl || "https://api.openai.com/v1";
    const model = prefs.aiModel || "gpt-4o-mini";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (prefs.aiApiKey) {
      headers["Authorization"] = `Bearer ${prefs.aiApiKey}`;
    }

    assertAllowedBaseUrl(baseUrl);
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45_000),
      headers,
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      console.error("AI provider error", res.status);
      throw new Error(`The AI provider returned an error (${res.status}). Check your key, base URL and model.`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || "";
  }

  throw new Error(`Unknown AI provider: ${prefs.aiProvider}`);
}
