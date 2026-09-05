import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (relativePath) => readFileSync(join(root, relativePath), "utf8");

test("the maintained fork has no wired upstream self-updater", () => {
  const main = read("electron/main.mjs");
  const preload = read("electron/preload.cjs");
  const builder = read("electron-builder.yml");
  const packageJson = JSON.parse(read("package.json"));

  assert.doesNotMatch(main, /from ["']\.\/updater\.mjs["']/);
  assert.doesNotMatch(main, /\bstartUpdater\s*\(/);
  assert.doesNotMatch(main, /\bregisterUpdaterIpc\s*\(/);
  assert.doesNotMatch(preload, /["']update:(?:get-state|check|download|install)["']/);
  assert.match(builder, /^publish:\s*null$/m);
  assert.match(builder, /^\s*differentialPackage:\s*false$/m);
  assert.doesNotMatch(builder, /owner:\s*milind-soni/);
  assert.equal(packageJson.scripts["build:updater"], undefined);
  assert.doesNotMatch(packageJson.scripts["package:prepare"], /build:updater/);
  assert.equal(packageJson.devDependencies["electron-updater"], undefined);
});
