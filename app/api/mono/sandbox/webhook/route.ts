import { verifySandboxWebhook } from "../../../../../lib/mono-sandbox";
import { sandboxDatabase, sandboxTable } from "../../../../../lib/mono-sandbox-store";

export const runtime = "nodejs";
const refFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const accountFormat = /^[a-zA-Z0-9_-]{1,128}$/;

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined;
}

export async function POST(request: Request) {
  if (!verifySandboxWebhook(request.headers.get("mono-webhook-secret"))) {
    return new Response(null, { status: 401 });
  }
  let event: Record<string, unknown> | undefined;
  try {
    event = record(await request.json());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event?.event !== "mono.events.account_connected") return new Response(null, { status: 200 });
  const data = record(event.data);
  const ref = record(data?.meta)?.ref;
  const account = data?.id;
  if (typeof ref !== "string" || !refFormat.test(ref) ||
      typeof account !== "string" || !accountFormat.test(account)) {
    return new Response(null, { status: 400 });
  }
  try {
    const time = new Date().toISOString();
    const { error } = await sandboxDatabase().from(sandboxTable)
      .update({ mono_account_id: account, linked_at: time })
      .eq("ref", ref).is("mono_account_id", null).gt("expires_at", time);
    if (error?.code === "23505") return new Response(null, { status: 200 });
    return new Response(null, { status: error ? 503 : 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
