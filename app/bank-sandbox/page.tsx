import { notFound } from "next/navigation";
import { Brand } from "../ui";
import SandboxWidget from "./widget";
import { widgetKeyForTester } from "./widget-gate";

export const dynamic = "force-dynamic";

export default async function BankSandbox() {
  const key = await widgetKeyForTester();
  if (!key) notFound();
  return <main className="signin-page"><div className="signin-card">
    <Brand/>
    <span className="eyebrow">Sandbox</span>
    <h1>Connect a test bank</h1>
    <p>Use Mono’s simulated bank credentials. This test checks the connection and doesn’t save account data in KoVault.</p>
    <SandboxWidget publicKey={key}/>
    <a className="link-button" href="/">Back to KoVault</a>
  </div></main>;
}
