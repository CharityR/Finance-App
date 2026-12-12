"use client";

import Script from "next/script";
import { useState } from "react";
import { verifySandboxConnection } from "./widget-action";

type ConnectFactory = new (settings: {
  key: string;
  data: { customer: { name: string; email: string } };
  onSuccess: (payload: { code?: string }) => void;
  onClose: () => void;
}) => { setup(): void; open(): void };

export default function SandboxWidget({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<"idle" | "opening" | "verifying" | "verified" | "failed">("idle");
  const [loaded, setLoaded] = useState(false);
  function open() {
    const Connect = (window as Window & { Connect?: ConnectFactory }).Connect;
    if (!Connect) {
      setState("failed");
      return;
    }
    setState("opening");
    try {
      const widget = new Connect({
        key: publicKey,
        data: { customer: { name: "KoVault Sandbox", email: "test+" + crypto.randomUUID() + "@example.com" } },
        onSuccess: ({ code }) => {
          setState("verifying");
          void verifySandboxConnection(code)
            .then(ok => setState(ok ? "verified" : "failed"))
            .catch(() => setState("failed"));
        },
        onClose: () => setState(previous => previous === "opening" ? "idle" : previous),
      });
      widget.setup();
      widget.open();
    } catch {
      setState("failed");
    }
  }

  return <>
    <Script src="https://connect.withmono.com/connect.js" onReady={() => setLoaded(true)} onError={() => setState("failed")}/>
    <button type="button" className="button primary" onClick={open}
      disabled={!loaded || state === "opening" || state === "verifying"}>Connect with Mono</button>
    {state === "verifying" && <p role="status">Verifying the test connection…</p>}
    {state === "verified" && <p role="status">Test bank connection verified.</p>}
    {state === "failed" && <p role="status">The test connection could not be verified. Try again or refresh the page.</p>}
  </>;
}
