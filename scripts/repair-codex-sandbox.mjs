// Opt-in recovery for the observed empty/NUL-only Codex ACL state corruption.
// Never run automatically at app startup or change sandbox/approval settings.
import { randomUUID } from "node:crypto";
import { lstatSync, readFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function inspectAclState(codexDirectory) {
  const directory = path.resolve(codexDirectory, ".sandbox");
  const file = path.join(directory, "deny_read_acl_state.json");
  for (const entry of [path.resolve(codexDirectory), directory]) {
    const info = lstatSync(entry, { throwIfNoEntry: false });
    if (!info) return { status: "missing", file };
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Refusing redirected sandbox directory");
  }
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info) return { status: "missing", file };
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1) {
    throw new Error("Refusing linked or non-regular ACL state");
  }
  if (info.size > 1024 * 1024) throw new Error("ACL state exceeds the diagnostic size limit");
  const bytes = readFileSync(file);
  if (bytes.every((byte) => byte === 0)) return { status: "empty-or-nul", file, bytes };
  try {
    JSON.parse(bytes.toString("utf8"));
    return { status: "json", file };
  } catch {
    // Partial JSON might contain ACL records. Never discard it automatically.
    return { status: "malformed", file };
  }
}

export function quarantineNullAclState(codexDirectory) {
  const state = inspectAclState(codexDirectory);
  if (state.status !== "empty-or-nul") throw new Error(`Repair refused: ACL state is ${state.status}`);
  const checked = inspectAclState(codexDirectory);
  if (checked.status !== state.status || !checked.bytes.equals(state.bytes)) {
    throw new Error("ACL state changed during inspection; retry after sandbox activity stops");
  }
  const backup = `${state.file}.corrupt-${randomUUID()}.bak`;
  renameSync(state.file, backup);
  return backup;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const repair = args.includes("--repair-null-state");
    const homeIndex = args.indexOf("--codex-home");
    const codexDirectory = homeIndex >= 0 ? args[homeIndex + 1] : process.env.CODEX_HOME || path.join(homedir(), ".codex");
    const known = new Set(["--repair-null-state", "--codex-home"]);
    if (!codexDirectory || args.some((arg, i) => !(homeIndex >= 0 && i === homeIndex + 1) && !known.has(arg)) ||
        (homeIndex >= 0 && codexDirectory.startsWith("--"))) {
      throw new Error("Usage: node scripts/repair-codex-sandbox.mjs [--codex-home DIRECTORY] [--repair-null-state]");
    }
    if (repair) {
      const backup = quarantineNullAclState(codexDirectory);
      console.log(JSON.stringify({ status: "quarantined", backup, next: "Retry a sandboxed command so Codex rebuilds its state; verify memory read/write." }));
    } else {
      const { status, file } = inspectAclState(codexDirectory);
      console.log(JSON.stringify({ status, file }));
      if (status === "empty-or-nul" || status === "malformed") process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
