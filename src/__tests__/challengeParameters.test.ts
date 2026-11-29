import fs from "fs";
import path from "path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/plan/route";
import { ActionPlanSchema } from "@/lib/schemas";

const ROOT = process.cwd();

function collectFiles(dir: string, ignoreDirs = new Set(["node_modules", ".next", ".git"])): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoreDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, ignoreDirs));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe("PromptWars Submission Parameters Verification", () => {
  it("Problem Statement Alignment: supports both Family and Community workflows with direct impact", async () => {
    const familyRes = await POST(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "family",
          city: "Chennai",
          aqiValue: 185,
          commuteMode: "solo_car",
          dailyCommuteKm: 22,
          preferSimulation: true,
        }),
      }),
    );
    expect(familyRes.status).toBe(200);
    const familyJson = await familyRes.json();
    expect(() => ActionPlanSchema.parse(familyJson.plan)).not.toThrow();
    expect(familyJson.impactMetrics.monthlyCo2SavedKg).toBeGreaterThan(0);

    const communityRes = await POST(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "community",
          city: "Delhi NCR",
          aqiValue: 340,
          communityType: "school_zone",
          communityHouseholds: 50,
          smogTriggers: ["school_traffic", "leaf_burning"],
          preferSimulation: true,
        }),
      }),
    );
    expect(communityRes.status).toBe(200);
    const communityJson = await communityRes.json();
    expect(() => ActionPlanSchema.parse(communityJson.plan)).not.toThrow();
    expect(communityJson.plan.communityBridge.sharedSteps.length).toBeGreaterThanOrEqual(2);
    expect(communityJson.plan.disclaimer).toMatch(/not a substitute/i);
  });

  it("Security: excludes .env secrets, contains no leaked keys or unsafe HTML sinks, and disables poweredByHeader", () => {
    const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
    expect(gitignore).toMatch(/\.env/);
    expect(gitignore).toContain("node_modules/");
    expect(gitignore).toContain(".next/");

    const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toContain("GEMINI_API_KEY=");
    expect(envExample).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);

    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    expect(nextConfig).toContain("poweredByHeader: false");
    expect(nextConfig).toContain("X-Frame-Options");
    expect(nextConfig).toContain("X-Content-Type-Options");

    const geminiClient = fs.readFileSync(path.join(ROOT, "src/lib/geminiClient.ts"), "utf8");
    expect(geminiClient).toContain("x-goog-api-key");
    expect(geminiClient).not.toContain("?key=");

    const srcFiles = collectFiles(path.join(ROOT, "src")).filter(
      (file) => !file.includes("__tests__"),
    );
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
      expect(content).not.toContain("dangerouslySetInnerHTML");
      expect(content).not.toMatch(/\beval\s*\(/);
    }
  });

  it("Efficiency & Repo Rule: keeps tracked project files well below the 10 MB limit", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" });
    const added = execFileSync("git", ["ls-files", "--others", "--exclude-standard", "-z"], { encoding: "utf8" });
    const files = [...new Set([...tracked.split("\0"), ...added.split("\0")])].filter(file => file && fs.existsSync(file));
    const totalBytes = files.reduce((sum, file) => sum + fs.statSync(file).size, 0);
    expect(totalBytes).toBeLessThan(10_000_000);
  });

  it("Documentation: README covers chosen vertical, approach, workflow, setup, and assumptions", () => {
    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    expect(readme).toContain("Winter Smog & Urban Air Pollution Navigation");
    expect(readme).toContain("Offline guidance");
    expect(readme).toContain("npm ci");
    expect(readme).toContain("npm run audit:submission");
    expect(readme).toContain("illustrative product assumptions");
  });

  it("Accessibility: enforces reduced-motion media rules, skip link, and semantic landmarks", () => {
    const css = fs.readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8");
    expect(css).toContain("prefers-reduced-motion: reduce");

    const layout = fs.readFileSync(path.join(ROOT, "src/app/layout.tsx"), "utf8");
    expect(layout).toContain('href="#main-workspace"');

    const studio = fs.readFileSync(path.join(ROOT, "src/components/studio/VayuHearthStudio.tsx"), "utf8");
    expect(studio).toContain("<header");
    expect(studio).toContain("<main");
    expect(studio).toContain("<footer");

    const results = fs.readFileSync(path.join(ROOT, "src/components/studio/PlanResultsViews.tsx"), "utf8");
    expect(results).toContain('role="tablist"');
    expect(results).toContain('role="tabpanel"');
  });
});
