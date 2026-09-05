import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const installerInclude = readFileSync(
  new URL("../build/installer.nsh", import.meta.url),
  "utf8",
);

test("the Windows installer repairs existing shortcuts without recreating deleted ones", () => {
  assert.match(installerInclude, /\$\{If\} \$\{FileExists\} "\$newStartMenuLink"/);
  assert.match(installerInclude, /Delete "\$newStartMenuLink"/);
  assert.match(installerInclude, /CreateShortCut "\$newStartMenuLink" "\$appExe"/);
  assert.match(installerInclude, /\$\{If\} \$\{FileExists\} "\$newDesktopLink"/);
  assert.match(installerInclude, /Delete "\$newDesktopLink"/);
  assert.match(installerInclude, /CreateShortCut "\$newDesktopLink" "\$appExe"/);
});
