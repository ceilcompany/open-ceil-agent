import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path, { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveDesktopDataRoot } from "./data-root.mjs";

test("a packaged app uses the OS account home instead of an inherited sandbox home", () => {
  assert.equal(
    resolveDesktopDataRoot({
      env: {},
      isPackaged: true,
      runtimeHome: "C:\\Temp\\ceil-agent-final-session",
      accountHome: "C:\\Users\\koii",
      pathApi: path.win32,
    }),
    "C:\\Users\\koii\\.openmausbot",
  );
});

test("an explicit data root remains authoritative for packaged verification fixtures", () => {
  assert.equal(
    resolveDesktopDataRoot({
      env: { OMB_DATA_DIR: "D:\\fixtures\\stable-data" },
      isPackaged: true,
      runtimeHome: "C:\\Temp\\sandbox",
      accountHome: "C:\\Users\\koii",
      pathApi: path.win32,
    }),
    "D:\\fixtures\\stable-data",
  );
});

test("development keeps its inherited home so disposable launchers stay isolated", () => {
  assert.equal(
    resolveDesktopDataRoot({
      env: {},
      isPackaged: false,
      runtimeHome: "C:\\Temp\\openmausbot-dev-desktop-123",
      accountHome: "C:\\Users\\koii",
      pathApi: path.win32,
    }),
    "C:\\Temp\\openmausbot-dev-desktop-123\\.openmausbot",
  );
});

test("a packaged app fails closed when the OS account home is unavailable", () => {
  assert.throws(
    () => resolveDesktopDataRoot({
      env: {},
      isPackaged: true,
      runtimeHome: "C:\\Temp\\sandbox",
      accountHome: "",
      pathApi: path.win32,
    }),
    /account home/i,
  );
});

test("the Electron main process gives every stable-data consumer the resolved root", () => {
  const main = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "main.mjs"), "utf8");

  assert.match(main, /const DATA_ROOT = resolveDesktopDataRoot\(/);
  assert.match(main, /OMB_DATA_DIR: DATA_ROOT/);
  assert.match(main, /path\.join\(DATA_ROOT, "config\.json"\)/);
  assert.match(main, /saveSkillRecording\(payload, \{\s*dataRoot: DATA_ROOT,/);
});
