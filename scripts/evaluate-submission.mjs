import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const ROOT = process.cwd();

function collectFiles(dir, ignoreDirs = new Set(["node_modules", ".next", ".git"])) {
  const results = [];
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

function runCheck(cmd) {
  try {
    const output = execSync(cmd, { cwd: ROOT, stdio: "pipe", encoding: "utf8" });
    return { ok: true, output };
  } catch (err) {
    return { ok: false, output: err?.stdout || err?.message || "Failed" };
  }
}

function evaluate() {
  const srcFiles = collectFiles(path.join(ROOT, "src"));
  const testFiles = srcFiles.filter((f) => f.includes("__tests__"));
  const repoFiles = collectFiles(ROOT).filter((f) => path.basename(f) !== ".env.local");
  const totalBytes = repoFiles.reduce((acc, f) => acc + fs.statSync(f).size, 0);
  const totalMb = Number((totalBytes / (1024 * 1024)).toFixed(2));

  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  const globalsCss = fs.readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8");
  const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  const promptBuilder = fs.readFileSync(path.join(ROOT, "src/lib/promptBuilder.ts"), "utf8");
  const planRoute = fs.readFileSync(path.join(ROOT, "src/app/api/plan/route.ts"), "utf8");

  const typecheckRes = runCheck("npm run typecheck");
  const lintRes = runCheck("npm run lint");
  const testRes = runCheck("npm test");

  let totalTests = 0;
  const cleanTestOutput = testRes.output.replace(/\x1B\[[0-9;]*m/g, "");
  const testMatch = cleanTestOutput.match(/Tests\s+(\d+)\s+passed/);
  if (testMatch) totalTests = Number(testMatch[1]);

  const prodSrcFiles = srcFiles.filter((f) => !f.includes("__tests__"));
  const noUnsafePatterns = prodSrcFiles.every((file) => {
    const content = fs.readFileSync(file, "utf8");
    return (
      !content.includes("dangerouslySetInnerHTML") &&
      !/AIza[0-9A-Za-z_-]{20,}/.test(content) &&
      !/\beval\s*\(/.test(content)
    );
  });

  // Parameter 1: Problem Statement Alignment (High Impact)
  const alignmentChecks = [
    srcFiles.some((f) => f.endsWith("ScopeSwitcher.tsx")), // Family + Community
    srcFiles.some((f) => f.endsWith("impactCalculator.ts")), // Direct impact math
    srcFiles.some((f) => f.endsWith("RippleSimulator.tsx")), // Community scaling
    srcFiles.some((f) => f.endsWith("geminiClient.ts")), // Mandatory GenAI
    promptBuilder.includes("<USER_CONTEXT>") && promptBuilder.includes("<VERIFIED_METRICS>"),
    /Chosen Vertical/i.test(readme) && /Winter Smog/i.test(readme),
  ];
  const alignmentScore = Math.round(
    (alignmentChecks.filter(Boolean).length / alignmentChecks.length) * 100,
  );

  // Parameter 2: Code Quality (High Impact)
  const qualityChecks = [
    typecheckRes.ok,
    lintRes.ok,
    srcFiles.some((f) => f.endsWith("Primitives.tsx")),
    srcFiles.some((f) => f.endsWith("schemas.ts")),
    /Approach & Logic/i.test(readme) && /Setup Instructions/i.test(readme),
    !/:\s*any\b/.test(
      srcFiles
        .filter((f) => !f.includes("__tests__"))
        .map((f) => fs.readFileSync(f, "utf8"))
        .join("\n"),
    ),
  ];
  const qualityScore = Math.round(
    (qualityChecks.filter(Boolean).length / qualityChecks.length) * 100,
  );

  // Parameter 3: Security (Medium Impact)
  const geminiClientCode = fs.readFileSync(path.join(ROOT, "src/lib/geminiClient.ts"), "utf8");
  const securityChecks = [
    gitignore.includes(".env*.local") && gitignore.includes(".env"),
    noUnsafePatterns,
    nextConfig.includes("poweredByHeader: false") && nextConfig.includes("X-Frame-Options"),
    planRoute.includes("MAX_BODY_BYTES") && planRoute.includes("PlanRequestSchema"),
    fs.existsSync(path.join(ROOT, "src/lib/sanitize.ts")) &&
      fs.existsSync(path.join(ROOT, "src/lib/rateLimit.ts")),
    geminiClientCode.includes("x-goog-api-key") && !geminiClientCode.includes("?key="),
    promptBuilder.includes("VAYUHEARTH_DISCLAIMER"),
  ];
  const securityScore = Math.round(
    (securityChecks.filter(Boolean).length / securityChecks.length) * 100,
  );

  // Parameter 4: Efficiency (Medium Impact)
  const efficiencyChecks = [
    totalMb < 10,
    fs.existsSync(path.join(ROOT, "src/lib/planCache.ts")),
    fs.readFileSync(path.join(ROOT, "src/lib/geminiClient.ts"), "utf8").includes("AbortSignal.timeout"),
    fs.readFileSync(path.join(ROOT, "src/app/api/aqi/route.ts"), "utf8").includes("AbortSignal.timeout"),
    !fs.existsSync(path.join(ROOT, "src/components/planner")),
  ];
  const efficiencyScore = Math.round(
    (efficiencyChecks.filter(Boolean).length / efficiencyChecks.length) * 100,
  );

  // Parameter 5: Testing (Low Impact)
  const testingChecks = [
    testRes.ok,
    testFiles.length >= 5,
    totalTests >= 25,
    testFiles.some((f) => f.endsWith("apiPlan.test.ts")),
    testFiles.some((f) => f.endsWith("apiAqiAndResilience.test.ts")),
    testFiles.some((f) => f.endsWith("challengeParameters.test.ts")),
  ];
  const testingScore = Math.round(
    (testingChecks.filter(Boolean).length / testingChecks.length) * 100,
  );

  // Parameter 6: Accessibility (Low Impact)
  const a11yChecks = [
    globalsCss.includes("prefers-reduced-motion: reduce"),
    fs.readFileSync(path.join(ROOT, "src/app/layout.tsx"), "utf8").includes("#main-workspace"),
    fs.readFileSync(path.join(ROOT, "src/components/ui/Primitives.tsx"), "utf8").includes('role="combobox"'),
    fs.readFileSync(path.join(ROOT, "src/components/studio/SetupGridView.tsx"), "utf8").includes('role="alert"'),
    fs.readFileSync(path.join(ROOT, "src/components/brand/VayuHearthLoader.tsx"), "utf8").includes('aria-live="polite"'),
  ];
  const a11yScore = Math.round(
    (a11yChecks.filter(Boolean).length / a11yChecks.length) * 100,
  );

  // Illustrative weighted aggregate reflecting High (3x) / Medium (2x) / Low (1x) tiers
  const weightedEstimate = Number(
    (
      (alignmentScore * 3 +
        qualityScore * 3 +
        securityScore * 2 +
        efficiencyScore * 2 +
        testingScore * 1 +
        a11yScore * 1) /
      12
    ).toFixed(2),
  );

  const report = {
    disclaimer:
      "Internal evidence-based readiness estimate using observable codebase checks; official PromptWars AI evaluation weighting is proprietary.",
    repoStats: {
      trackedFiles: repoFiles.length,
      trackedSizeMb: totalMb,
      under10MbRule: totalMb < 10,
      gitInitialized: fs.existsSync(path.join(ROOT, ".git")),
      testsPassing: totalTests,
    },
    parameters: [
      { name: "Problem Statement Alignment", tier: "High Impact", score: alignmentScore },
      { name: "Code Quality", tier: "High Impact", score: qualityScore },
      { name: "Security", tier: "Medium Impact", score: securityScore },
      { name: "Efficiency", tier: "Medium Impact", score: efficiencyScore },
      { name: "Testing", tier: "Low Impact", score: testingScore },
      { name: "Accessibility", tier: "Low Impact", score: a11yScore },
    ],
    estimatedOverallOutOf100: weightedEstimate,
  };

  console.log(JSON.stringify(report, null, 2));

  if (!typecheckRes.ok || !lintRes.ok || !testRes.ok || totalMb >= 10) {
    process.exit(1);
  }
}

evaluate();
