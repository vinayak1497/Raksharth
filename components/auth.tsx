import Link from "next/link";
import { Brand } from "./brand";
import { Form, Field } from "./form";
const titles: Record<string, string> = {
  login: "Welcome back",
  register: "Create your owner account",
  "forgot-password": "Recover your account",
  "reset-password": "Choose a new password",
};
export async function Auth({
  mode,
  expired,
}: {
  mode: string;
  expired?: boolean;
}) {
  const google = await fetch(
    new URL("/auth/v1/settings", process.env.NEXT_PUBLIC_SUPABASE_URL),
    {
      headers: {
        apikey:
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      },
      next: { revalidate: 300 },
    },
  )
    .then((r) => (r.ok ? r.json() : { external: { google: false } }))
    .then((s) => s.external?.google === true)
    .catch(() => false);
  return (
    <main className="auth">
      <Brand />
      <section className="panel">
        <h1>{titles[mode]}</h1>
        {expired && (
          <p className="error">That link has expired. Request a fresh link.</p>
        )}
        <Form
          action={mode}
          label={
            {
              login: "Log in",
              register: "Create account",
              "forgot-password": "Send recovery link",
              "reset-password": "Update password",
            }[mode] || "Continue"
          }
        >
          {mode !== "reset-password" && (
            <Field name="email" label="Email address" type="email" required />
          )}
          {mode !== "forgot-password" && (
            <Field name="password" label="Password" type="password" required />
          )}
        </Form>
        {google && ["register", "login"].includes(mode) && (
          <form method="get" action="/auth/google">
            <button className="secondary">Continue with Google</button>
          </form>
        )}
        <div className="auth-links">
          {mode === "login" ? (
            <>
              <Link href="/forgot-password">Forgot password?</Link>
              <Link href="/register">Create an account</Link>
            </>
          ) : (
            <Link href="/login">Back to login</Link>
          )}
        </div>
      </section>
    </main>
  );
}
