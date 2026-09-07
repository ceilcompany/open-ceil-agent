import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./promote-stable-data.ps1", import.meta.url));

test("the stable-data promotion replaces the fleet, backs up the old store, and carries encrypted settings", () => {
  const scratch = mkdtempSync(join(tmpdir(), "omb-stable-promotion-"));
  try {
    const source = join(scratch, "source", ".openmausbot");
    const target = join(scratch, "account", ".openmausbot");
    const sourceUserData = join(scratch, "source-profile");
    const targetUserData = join(scratch, "target-profile");
    for (const root of [source, target]) mkdirSync(join(root, "workspaces"), { recursive: true });
    mkdirSync(sourceUserData, { recursive: true });
    mkdirSync(targetUserData, { recursive: true });
    const sourceWorkspace = join(source, "workspaces", "active");
    const externalProject = join(scratch, "projects", "keep-me");
    writeFileSync(join(source, "bots.json"), JSON.stringify([
      {
        bot: { id: "active" },
        tasks: [
          { cwd: sourceWorkspace },
          { cwd: externalProject },
        ],
      },
      { bot: { id: "active-peer" }, tasks: [] },
    ]));
    writeFileSync(join(source, "groups.json"), "[]");
    writeFileSync(join(source, "messages.db"), "active-database");
    writeFileSync(join(source, "workspaces", "MEMORY.md"), "active memory");
    writeFileSync(join(target, "bots.json"), JSON.stringify([{ bot: { id: "old" } }]));
    writeFileSync(join(target, "groups.json"), "[]");
    writeFileSync(join(target, "messages.db"), "old-database");
    writeFileSync(join(sourceUserData, "credentials.bin"), "active-credentials");
    writeFileSync(join(targetUserData, "credentials.bin"), "old-credentials");

    const result = spawnSync("powershell.exe", [
      "-NoProfile",
      "-ExecutionPolicy", "Bypass",
      "-File", script,
      "-SourceDataRoot", source,
      "-TargetDataRoot", target,
      "-SourceUserData", sourceUserData,
      "-TargetUserData", targetUserData,
      "-SkipProcessCheckForTests",
    ], {
      encoding: "utf8",
      env: { ...process.env, OMB_MIGRATION_TEST_MODE: "1" },
    });

    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.ok, true);
    assert.equal(receipt.bots, 2);
    assert.equal(receipt.remappedDataRootReferences, 1);
    assert.equal(readFileSync(join(target, "messages.db"), "utf8"), "active-database");
    const promotedBots = JSON.parse(readFileSync(join(target, "bots.json"), "utf8"));
    assert.equal(promotedBots[0].tasks[0].cwd, join(target, "workspaces", "active"));
    assert.equal(promotedBots[0].tasks[1].cwd, externalProject);
    const sourceBots = JSON.parse(readFileSync(join(source, "bots.json"), "utf8"));
    assert.equal(sourceBots[0].tasks[0].cwd, sourceWorkspace);
    assert.equal(readFileSync(join(targetUserData, "credentials.bin"), "utf8"), "active-credentials");
    assert.equal(readFileSync(join(receipt.backup, "messages.db"), "utf8"), "old-database");
    assert.equal(
      readFileSync(join(receipt.backup, "desktop-user-data", "credentials.bin"), "utf8"),
      "old-credentials",
    );
  } finally {
    const resolved = join(tmpdir(), "omb-stable-promotion-");
    assert.equal(scratch.startsWith(resolved), true);
    rmSync(scratch, { recursive: true, force: true });
  }
});
