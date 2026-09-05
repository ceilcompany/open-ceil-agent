import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, test, vi } from "vitest";

vi.mock("posthog-js", () => ({ default: {} }));

beforeAll(() => {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => key === "omb-email-gate" ? "skipped" : null,
    setItem: () => undefined,
  });
  vi.stubGlobal("window", { ogb: undefined });
  vi.stubGlobal("navigator", { language: "en-US", userAgent: "vitest" });
});

describe("ceil application shell", () => {
  test("keeps projects, agents, chat, and preview as separate labelled surfaces", async () => {
    const { default: App } = await import("./App");
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain('data-ceil-shell="true"');
    expect(markup).toContain('data-ceil-region="projects"');
    expect(markup).toContain('aria-label="Projects"');
    expect(markup).toContain('data-ceil-region="agents"');
    expect(markup).toContain('data-ceil-region="chat"');
    expect(markup).toContain('data-ceil-region="preview"');
    expect(markup).toContain('aria-label="Project preview"');
  });

  test("uses one sleek black background across the canvas and primary surfaces", async () => {
    const styles = await readFile(new URL("./styles.css", import.meta.url), "utf8");
    const shellRule = styles.match(/\.ceil-shell\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    expect(shellRule).toContain("--color-app: #151618;");
    expect(shellRule).toContain("--color-panel: #151618;");
  });
});
