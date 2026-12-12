import { betaUser } from "../../lib/supabase";

export async function widgetKeyForTester() {
  if (process.env.VERCEL_ENV !== "preview") return null;
  const publicKey = process.env.MONO_SANDBOX_PUBLIC_KEY;
  if (!publicKey?.startsWith("test_pk_") ||
      !process.env.MONO_SANDBOX_SECRET_KEY?.startsWith("test_sk_") ||
      !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const allowed = (process.env.KOVAULT_MONO_TESTER_EMAILS ?? "").split(",")
    .map(email => email.trim().toLowerCase()).filter(Boolean);
  const { user } = await betaUser();
  return user?.email && allowed.includes(user.email.toLowerCase()) ? publicKey : null;
}
