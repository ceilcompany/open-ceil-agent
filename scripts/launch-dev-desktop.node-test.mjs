import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";

import * as launcher from "./launch-dev-desktop.mjs";

const { detachedLaunchArguments } = launcher;

test("background startup creates one foreground owner instead of recursively detaching", () => {
  assert.deepEqual(
    detachedLaunchArguments("D:\\projects\\ceil-agent\\scripts\\launch-dev-desktop.mjs"),
    [
      "--experimental-strip-types",
      "D:\\projects\\ceil-agent\\scripts\\launch-dev-desktop.mjs",
      "--renderer-worktree",
      "D:\\projects\\ceil-agent",
    ],
  );
});

test("background startup preserves the explicit renderer worktree", () => {
  assert.deepEqual(
    detachedLaunchArguments(
      "D:\\projects\\ceil-agent\\scripts\\launch-dev-desktop.mjs",
      "D:\\projects\\ceil-agent-ui-ceil-shell",
    ),
    [
      "--experimental-strip-types",
      "D:\\projects\\ceil-agent\\scripts\\launch-dev-desktop.mjs",
      "--renderer-worktree",
      "D:\\projects\\ceil-agent-ui-ceil-shell",
    ],
  );
});

test("renderer readiness allows a cold first response to finish", async () => {
  assert.equal(typeof launcher.waitForHealthyVite, "function");
  const server = createServer((_request, response) => {
    setTimeout(() => response.end("ready"), 1_250);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  try {
    await launcher.waitForHealthyVite(
      `http://127.0.0.1:${address.port}`,
      { exitCode: null, signalCode: null },
      "unused.log",
      { requestTimeoutMs: 2_000, readinessTimeoutMs: 4_000, pollMs: 10 },
    );
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
