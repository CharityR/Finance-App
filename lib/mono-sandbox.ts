// Sandbox-only provider adapter. Keep this module out of client bundles.
import { timingSafeEqual } from "node:crypto";

const API = "https://api.withmono.com";
type Json = Record<string, unknown>;
function object(value: unknown): Json {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid bank response");
  return value as Json;
}
function secret() {
  const key = process.env.MONO_SANDBOX_SECRET_KEY;
  if (!key?.startsWith("test_sk_")) throw new Error("Mono sandbox is not configured");
  return key;
}
async function request(path: string, body?: Json) {
  const response = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { accept: "application/json", "content-type": "application/json", "mono-sec-key": secret() },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Bank provider request failed");
  const json = object(await response.json());
  if (json.status !== "successful") throw new Error("Bank provider request failed");
  return json;
}
export async function initiateSandboxLink(ref: string, redirectUrl: string) {
  if (!/^[a-f0-9-]{36}$/i.test(ref)) throw new Error("Invalid connection reference");
  const origin = new URL(process.env.KOVAULT_APP_URL || "");
  const redirect = new URL(redirectUrl);
  if (redirect.origin !== origin.origin || redirect.protocol !== "https:") throw new Error("Invalid return URL");
  const data = object((await request("/v2/accounts/initiate", {
    customer: { name: "KoVault Sandbox", email: "test+" + ref + "@example.com" },
    meta: { ref }, scope: "auth", redirect_url: redirect.href,
  })).data);
  if (typeof data.mono_url !== "string") throw new Error("Missing link");
  const link = new URL(data.mono_url);
  if (link.origin !== "https://link.mono.co" || link.username || link.password) throw new Error("Invalid provider link");
  return link.href;
}
export function normalizeSandboxTransactions(input: unknown) {
  if (!Array.isArray(input)) throw new Error("Invalid transaction list");
  const seen = new Set<string>();
  return input.map(value => {
    const row = object(value);
    const id = row.id ?? row._id;
    const amount = row.amount;
    if (typeof id !== "string" || !id || seen.has(id) ||
      typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0 ||
      (row.type !== "credit" && row.type !== "debit") ||
      (row.currency !== undefined && row.currency !== "NGN") ||
      typeof row.date !== "string" || !Number.isFinite(Date.parse(row.date))) throw new Error("Invalid transaction row");
    seen.add(id);
    return { providerId: id, amountMinor: amount, direction: row.type, date: new Date(row.date).toISOString(),
      narration: typeof row.narration === "string" ? row.narration.slice(0, 300) : "",
      category: typeof row.category === "string" ? row.category : null };
  });
}
// Caller must establish owner, active consent and NGN account currency before fetching.
export async function fetchSandboxTransactionPage(accountId: string, page = 1) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(accountId) || !Number.isSafeInteger(page) || page < 1) throw new Error("Invalid account or page");
  const json = await request("/v2/accounts/" + encodeURIComponent(accountId) + "/transactions?page=" + page);
  const meta = object(json.meta);
  return { transactions: normalizeSandboxTransactions(json.data), hasNext: typeof meta.next === "string" && !!meta.next };
}
export function verifySandboxWebhook(received: string | null) {
  if (!process.env.MONO_SANDBOX_SECRET_KEY?.startsWith("test_sk_")) return false;
  const configured = process.env.MONO_WEBHOOK_SECRET;
  if (!configured || !received) return false;
  const a = Buffer.from(configured), b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function exchangeSandboxCode(code: string) {
  const response = await fetch(API + "/v2/accounts/auth", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "mono-sec-key": secret() },
    body: JSON.stringify({ code }),
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Bank connection could not be verified");
  const result = object(await response.json());
  if (typeof result.id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(result.id)) {
    throw new Error("Invalid bank connection response");
  }
}
