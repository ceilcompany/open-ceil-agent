import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, test } from "node:test";
import { inspectAclState, quarantineNullAclState } from "./repair-codex-sandbox.mjs";

let scratch;
let file;
beforeEach(() => {
  scratch = mkdtempSync(path.join(tmpdir(), "omb-acl-repair-test-"));
  mkdirSync(path.join(scratch, ".sandbox"));
  file = path.join(scratch, ".sandbox", "deny_read_acl_state.json");
});
afterEach(() => rmSync(scratch, { recursive: true, force: true }));

test("inspection identifies the exact 22-NUL failure without changing state", () => {
  const bytes = Buffer.alloc(22);
  writeFileSync(file, bytes);
  assert.equal(inspectAclState(scratch).status, "empty-or-nul");
  assert.deepEqual(readFileSync(file), bytes);
  assert.equal(readdirSync(path.dirname(file)).length, 1);
});

test("repair preserves every corrupt byte and allows a helper to create new state", () => {
  const bytes = Buffer.alloc(22);
  writeFileSync(file, bytes);
  const backup = quarantineNullAclState(scratch);
  assert.equal(path.dirname(backup), path.dirname(file));
  assert.deepEqual(readFileSync(backup), bytes);
  assert.equal(existsSync(file), false);
  writeFileSync(file, '{"entries":[]}', { flag: "wx" });
  assert.equal(inspectAclState(scratch).status, "json");
  assert.throws(() => quarantineNullAclState(scratch), /Repair refused/);
});

test("empty state is backed up, while missing state is left alone", () => {
  assert.equal(inspectAclState(scratch).status, "missing");
  assert.throws(() => quarantineNullAclState(scratch), /missing/);
  writeFileSync(file, "");
  assert.equal(readFileSync(quarantineNullAclState(scratch)).length, 0);
});

test("valid JSON and partially damaged records are never quarantined", () => {
  for (const content of ['{"entries":[]}', '{"entries":[', '\0{"entries":[]}']) {
    writeFileSync(file, content);
    assert.throws(() => quarantineNullAclState(scratch), /Repair refused/);
    assert.equal(readFileSync(file, "utf8"), content);
  }
});

test("refuses hardlinked state and redirected sandbox directories", () => {
  const other = path.join(scratch, "original");
  writeFileSync(other, Buffer.alloc(22));
  linkSync(other, file);
  assert.throws(() => quarantineNullAclState(scratch), /linked/);
  const redirected = path.join(scratch, "redirected");
  mkdirSync(redirected);
  symlinkSync(path.join(scratch, ".sandbox"), path.join(redirected, ".sandbox"), "junction");
  assert.throws(() => quarantineNullAclState(redirected), /redirected/);
  assert.deepEqual(readFileSync(other), Buffer.alloc(22));
});

test("CLI defaults to diagnosis and requires the explicit repair flag", () => {
  writeFileSync(file, Buffer.alloc(22));
  const script = fileURLToPath(new URL("./repair-codex-sandbox.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [script, "--codex-home", scratch, ...args], { encoding: "utf8" });
  assert.equal(run().status, 1);
  assert.equal(existsSync(file), true);
  assert.equal(run("--unknown").status, 1);
  assert.equal(existsSync(file), true);
  const repaired = run("--repair-null-state");
  assert.equal(repaired.status, 0, repaired.stderr);
  assert.equal(JSON.parse(repaired.stdout).status, "quarantined");
});
