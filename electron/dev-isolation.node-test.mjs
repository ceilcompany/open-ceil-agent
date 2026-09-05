import assert from "node:assert/strict";
import test from "node:test";

import { resolveDevIsolation } from "./dev-isolation.mjs";

test("the isolated desktop uses a separate profile and its explicit fixture port", () => {
  const result = resolveDevIsolation({
    OPENMAUSBOT_DEV_PROFILE: "C:\\temp\\openmausbot-dev-profile",
    OMB_PORT: "20123",
  });

  assert.deepEqual(result, {
    enabled: true,
    profile: "C:\\temp\\openmausbot-dev-profile",
    sessionData: "C:\\temp\\openmausbot-dev-profile\\session-data",
    logs: "C:\\temp\\openmausbot-dev-profile\\logs",
    serverPort: 20123,
  });
});

test("normal and packaged launches ignore isolated-desktop variables", () => {
  assert.deepEqual(resolveDevIsolation({}), {
    enabled: false,
    profile: null,
    serverPort: 8799,
  });
  assert.deepEqual(resolveDevIsolation({ OPENMAUSBOT_DEV_PROFILE: "C:\\temp\\fixture", OMB_PORT: "20123" }, {
    isPackaged: true,
  }), {
    enabled: false,
    profile: null,
    serverPort: 8799,
  });
});

test("an isolated desktop refuses an absent or invalid fixture port", () => {
  assert.throws(
    () => resolveDevIsolation({ OPENMAUSBOT_DEV_PROFILE: "C:\\temp\\fixture" }),
    /valid fixture port/,
  );
  assert.throws(
    () => resolveDevIsolation({ OPENMAUSBOT_DEV_PROFILE: "C:\\temp\\fixture", OMB_PORT: "70000" }),
    /valid fixture port/,
  );
});
