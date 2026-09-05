#!/usr/bin/env node
// Foreground-owned, disposable desktop fixture. Closing its Electron child
// stops only the Vite and fake-engine children started here, then removes the
// profile/data root it created. It never discovers or controls a live app.
import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

import { launchVerificationServer } from "./control-omb.ts";
import { removeTempDir, waitForExit } from "../server/testing/cleanup.ts";
import { freePortBlock } from "../server/testing/ports.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ELECTRON = join(ROOT, "node_modules", "electron", "dist", "electron.exe");

function rendererWorktreeFromArgs(argv) {
  const indices = argv.reduce((found, argument, index) => (
    argument === "--renderer-worktree" ? [...found, index] : found
  ), []);
  if (indices.length > 1) throw new Error("--renderer-worktree may be supplied only once");
  if (indices.length === 0) return ROOT;
  const raw = argv[indices[0] + 1];
  if (!raw || raw.startsWith("--")) throw new Error("--renderer-worktree requires a directory path");
  const rendererWorktree = resolve(raw);
  if (!existsSync(join(rendererWorktree, "vite.config.ts"))) {
    throw new Error(`renderer worktree has no vite.config.ts: ${rendererWorktree}`);
  }
  if (!existsSync(join(rendererWorktree, "node_modules", "vite", "bin", "vite.js"))) {
    throw new Error(`renderer worktree has no installed Vite dependency: ${rendererWorktree}`);
  }
  return rendererWorktree;
}

export function detachedLaunchArguments(entrypoint, rendererWorktree = ROOT) {
  // Deliberately omit --background: the detached child is the foreground
  // owner that waits for its Electron window and performs cleanup on close.
  return ["--experimental-strip-types", entrypoint, "--renderer-worktree", rendererWorktree];
}

/**
 * Start a new process group for a DEV window that must outlive its invoking
 * terminal (for example an agent-run terminal). The detached launcher keeps
 * owning its exact Vite, Electron, and fixture children, so closing the
 * window still follows the normal scoped cleanup path in main().
 */
function launchDetached(rendererWorktree) {
  const evidenceRoot = join(tmpdir(), "openmausbot-verification-evidence");
  mkdirSync(evidenceRoot, { recursive: true });
  const logPath = join(evidenceRoot, `dev-launch-${Date.now()}-${process.pid}.log`);
  const fd = openSync(logPath, "a", 0o600);
  const child = spawn(process.execPath, detachedLaunchArguments(fileURLToPath(import.meta.url), rendererWorktree), {
    cwd: ROOT,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", fd, fd],
  });
  closeSync(fd);
  child.unref();
  process.stdout.write(`${JSON.stringify({ ok: true, launcherPid: child.pid, launcherLogPath: logPath }, null, 2)}\n`);
}

function sanitizedEnvironment(profileRoot, fixturePort, uiPort) {
  const env = {};
  for (const name of ["SYSTEMROOT", "WINDIR", "COMSPEC", "PATHEXT", "LANG", "LC_ALL", "TZ"]) {
    if (process.env[name]) env[name] = process.env[name];
  }
  Object.assign(env, {
    HOME: profileRoot,
    USERPROFILE: profileRoot,
    APPDATA: join(profileRoot, "AppData", "Roaming"),
    LOCALAPPDATA: join(profileRoot, "AppData", "Local"),
    TEMP: join(profileRoot, "tmp"),
    TMP: join(profileRoot, "tmp"),
    TMPDIR: join(profileRoot, "tmp"),
    OMB_PORT: String(fixturePort),
    OMB_UI_PORT: String(uiPort),
    ELECTRON_START_URL: `http://127.0.0.1:${uiPort}`,
    OPENMAUSBOT_DEV_PROFILE: profileRoot,
  });
  return env;
}

function spawnLogged(command, args, options, logPath) {
  const fd = openSync(logPath, "a", 0o600);
  const child = spawn(command, args, { ...options, stdio: ["ignore", fd, fd] });
  closeSync(fd);
  return child;
}

/** Wait for Vite's first renderer transform, which can be much slower than its listen banner. */
export async function waitForHealthyVite(
  url,
  child,
  logPath,
  { requestTimeoutMs = 10_000, readinessTimeoutMs = 60_000, pollMs = 150 } = {},
) {
  const deadline = Date.now() + readinessTimeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`Vite exited before it was ready; see ${logPath}`);
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(requestTimeoutMs) });
      if (response.ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new Error(`Vite did not become ready; see ${logPath}`);
}

async function main(rendererWorktree) {
  const profileRoot = mkdtempSync(join(tmpdir(), "openmausbot-dev-desktop-"));
  const evidenceRoot = join(tmpdir(), "openmausbot-verification-evidence");
  mkdirSync(join(profileRoot, "tmp"), { recursive: true });
  mkdirSync(evidenceRoot, { recursive: true });
  const uiPort = await freePortBlock([0]);
  const fixture = await launchVerificationServer(process.env);
  const env = sanitizedEnvironment(profileRoot, Number(new URL(fixture.info.url).port), uiPort);
  const stamp = `${Date.now()}-${process.pid}`;
  const viteLogPath = join(evidenceRoot, `dev-vite-${stamp}.log`);
  const electronLogPath = join(evidenceRoot, `dev-electron-${stamp}.log`);
  let vite;
  let electron;
  let stopping = false;
  const close = async () => {
    if (stopping) return;
    stopping = true;
    await Promise.all([
      waitForExit(electron, { signal: "SIGTERM" }),
      waitForExit(vite, { signal: "SIGTERM" }),
    ]);
    await fixture.close();
    await removeTempDir(profileRoot);
  };
  const stop = () => void close();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    vite = spawnLogged(process.execPath, [join(rendererWorktree, "node_modules", "vite", "bin", "vite.js"), "--host", "127.0.0.1", "--port", String(uiPort)], {
      cwd: rendererWorktree,
      env,
    }, viteLogPath);
    const uiUrl = `http://127.0.0.1:${uiPort}`;
    await waitForHealthyVite(uiUrl, vite, viteLogPath);
    electron = spawnLogged(ELECTRON, [ROOT], { cwd: ROOT, env }, electronLogPath);
    if (electron.exitCode !== null || electron.signalCode !== null) {
      throw new Error(`Electron exited before opening the DEV window; see ${electronLogPath}`);
    }
    process.stdout.write(`${JSON.stringify({
      ok: true,
      uiUrl,
      electronPid: electron.pid,
      electronProfile: profileRoot,
      rendererWorktree,
      fixture: fixture.info,
      viteLogPath,
      electronLogPath,
    }, null, 2)}\n`);
    await new Promise((resolve) => electron.once("close", resolve));
  } finally {
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
    await close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rendererWorktree = rendererWorktreeFromArgs(process.argv.slice(2));
  if (process.argv.includes("--background")) {
    launchDetached(rendererWorktree);
  } else {
    main(rendererWorktree).catch((error) => {
      process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
      process.exitCode = 1;
    });
  }
}
