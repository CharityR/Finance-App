import { createClient } from "@supabase/supabase-js";
import { betaUser } from "./supabase";

export const sandboxTable = "kovault_mono_sandbox_links";

export function sandboxDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.KOVAULT_MONO_SUPABASE_SECRET;
  if (!url || !key) throw new Error("Sandbox database unavailable");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function sandboxTester() {
  const allowed = (process.env.KOVAULT_MONO_TESTER_EMAILS ?? "")
    .split(",").map(email => email.trim().toLowerCase()).filter(Boolean);
  if (!process.env.MONO_SANDBOX_SECRET_KEY?.startsWith("test_sk_") ||
      !process.env.MONO_WEBHOOK_SECRET || !process.env.KOVAULT_MONO_SUPABASE_SECRET ||
      !process.env.KOVAULT_APP_URL || allowed.length === 0) return null;
  const { user } = await betaUser();
  return user && allowed.includes(user.email?.toLowerCase() ?? "") ? user : null;
}
