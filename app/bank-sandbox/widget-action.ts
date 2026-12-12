"use server";

import { widgetKeyForTester } from "./widget-gate";
import { exchangeSandboxCode } from "../../lib/mono-sandbox";

export async function verifySandboxConnection(code: unknown) {
  if (!await widgetKeyForTester() || typeof code !== "string" ||
      !/^code_[A-Za-z0-9_-]{1,200}$/.test(code)) return false;
  try {
    await exchangeSandboxCode(code);
    return true;
  } catch {
    return false;
  }
}
