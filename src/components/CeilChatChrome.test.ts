import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";

describe("Ceil chat chrome", () => {
  test("uses the existing session actions and labels missing views honestly", async () => {
    const chat = await readFile(new URL("./ChatView.tsx", import.meta.url), "utf8");

    expect(chat).toContain('aria-label="Conversation views"');
    expect(chat).toContain('<TaskPicker bot={bot} variant="ceil" />');
    expect(chat).toContain('aria-label="Artifacts (coming soon)"');
    expect(chat).toContain('title="Terminal view is coming soon"');
  });

  test("moves real model and permission controls above the input without inventing context data", async () => {
    const composer = await readFile(new URL("./Composer.tsx", import.meta.url), "utf8");

    expect(composer).toContain('placement="above"');
    expect(composer).toContain('<PermissionModeSelector bot={autoBot} onSetAuto={setAuto} />');
    expect(composer).toContain('<EffortSelector bot={bot} />');
    expect(composer).toContain('aria-label="Automatic routing unavailable"');
    expect(composer).toContain('"Context limit is not reported by this engine"');
    expect(composer).toContain('placeholder={');
    expect(composer).toContain(': "Ask for anything"');
  });
});
