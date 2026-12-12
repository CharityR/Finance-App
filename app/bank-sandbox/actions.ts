"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { initiateSandboxLink } from "../../lib/mono-sandbox";
import { sandboxDatabase, sandboxTable, sandboxTester } from "../../lib/mono-sandbox-store";

export async function connectSandboxBank() {
  const user = await sandboxTester();
  if (!user) redirect("/");
  const db = sandboxDatabase();
  const ref = randomUUID();
  const expiry = new Date(Date.now() + 30 * 60_000).toISOString();
  let link: string;
  try {
    const cleanup = await db.from(sandboxTable).delete().eq("user_id", user.id)
      .is("mono_account_id", null).lt("expires_at", new Date().toISOString());
    if (cleanup.error) throw cleanup.error;
    const pending = await db.from(sandboxTable).insert({ user_id: user.id, ref, expires_at: expiry });
    if (pending.error?.code === "23505") return;
    if (pending.error) throw pending.error;
    try {
      link = await initiateSandboxLink(ref, new URL("/bank-sandbox", process.env.KOVAULT_APP_URL).href);
    } catch (error) {
      await db.from(sandboxTable).delete().eq("user_id", user.id).eq("ref", ref).is("mono_account_id", null);
      throw error;
    }
  } catch {
    redirect("/bank-sandbox?error=1");
  }
  redirect(link);
}
