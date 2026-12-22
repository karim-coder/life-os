import { LoginForm } from "./login-form";

type Params = Record<string, string | string[] | undefined>;

export default async function LoginPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { qr, next, mode } = await searchParams;
  // Only addresses inside the app are accepted, so a link cannot send people elsewhere.
  const safe = typeof next === "string" && /^\/app(?:[/?]|$)/.test(next) ? next : "/app";
  return <LoginForm qr={typeof qr === "string" ? qr : ""} next={safe} register={mode === "register"} />;
}
