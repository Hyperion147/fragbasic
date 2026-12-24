import { describe, expect, it } from "vitest";
import { homeFaqs } from "./seo-section";

const destinations: Record<string, string> = {
  "Best mousepad for Apex Legends": "/best/speed-mousepads",
  "Best IEMs for FPS gaming": "/iems?sort=fps",
  "IEMs ranked for VALORANT": "/iems?sort=fps",
  "IEMs ranked for CS2": "/iems?sort=fps",
  "Budget IEMs under INR 5,000": "/iems?price=under-5000",
  "Control vs speed mousepads": "/mousepads/guides/control-vs-speed-mousepads",
};

describe("homepage SEO destinations", () => {
  it("keeps FAQ copy available for the landing page", () => {
    expect(homeFaqs.length).toBeGreaterThan(0);
  });

  it("maps ranked homepage labels to matching destinations", async () => {
    const source = await import("node:fs/promises").then((fs) =>
      fs.readFile(new URL("./seo-section.tsx", import.meta.url), "utf8"),
    );

    for (const [label, href] of Object.entries(destinations)) {
      expect(source).toContain(`label: "${label}"`);
      expect(source).toContain(`href: "${href}"`);
    }

    expect(source).not.toContain('label: "Best mousepad for Apex Legends", href: "/mousepads"');
    expect(source).not.toContain('label: "Best IEMs for FPS gaming", href: "/iems"');
    expect(source).not.toContain('label: "Glass mousepad vs cloth"');
  });
});
