import { describe, expect, test } from "vitest";
import { messageSurfaceClass } from "./message-surface";

describe("message surface styling", () => {
  test("renders agent replies directly on the chat canvas", () => {
    const classes = messageSurfaceClass(false);

    expect(classes).toContain("bg-transparent");
    expect(classes).not.toContain("bg-card");
    expect(classes).not.toContain("rounded-2xl");
  });

  test("keeps user messages inside a distinct gray bubble", () => {
    const classes = messageSurfaceClass(true);

    expect(classes).toContain("bg-bubble-user");
    expect(classes).toContain("rounded-2xl");
    expect(classes).toContain("px-4");
  });

  test("keeps structured webhook messages visually bounded", () => {
    const classes = messageSurfaceClass(true, true);

    expect(classes).toContain("border-accent/25");
    expect(classes).toContain("bg-card");
  });
});
