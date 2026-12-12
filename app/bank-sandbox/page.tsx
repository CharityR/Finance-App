import { notFound } from "next/navigation";
import { Brand } from "../ui";
import { sandboxDatabase, sandboxTable, sandboxTester } from "../../lib/mono-sandbox-store";
import { connectSandboxBank } from "./actions";

export const dynamic = "force-dynamic";

export default async function BankSandbox({ searchParams }: {searchParams: Promise<{error?: string}>}) {
  const user = await sandboxTester();
  if (!user) notFound();
  const params = await searchParams;
  const { data, error } = await sandboxDatabase().from(sandboxTable)
    .select("linked_at,expires_at").eq("user_id", user.id).maybeSingle();
  const linked = !!data?.linked_at;
  const pending = !!data && !linked && Date.parse(data.expires_at) > Date.now();

  return <main className="signin-page"><div className="signin-card">
    <Brand/>
    <span className="eyebrow">Sandbox</span>
    <h1>Connect a test bank</h1>
    <p>Use Mono’s simulated bank credentials and sample data.</p>
    {error ? <p role="status">Bank connection status is unavailable.</p>
      : linked ? <p role="status">Test bank connected.</p>
      : pending ? <p role="status">Waiting for Mono to confirm the connection. Refresh this page to check the status. You can start a new link in 30 minutes.</p>
      : <form action={connectSandboxBank}><button className="button primary">Connect with Mono</button></form>}
    {params.error && !error && <p role="status">Couldn’t start the connection. Please try again.</p>}
    <a className="link-button" href="/">Back to KoVault</a>
  </div></main>;
}
