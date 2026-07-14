import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const requiredFiles = [
  "AGENTS.md",
  "ARCHITECTURE.md",
  "README.md",
  "package.json",
  ".github/pull_request_template.md",
  "docs/PLANS.md",
  "docs/QUALITY_SCORE.md",
  "docs/SECURITY.md",
  "docs/RELIABILITY.md",
  "docs/FRONTEND.md",
  "docs/DESIGN.md",
  "docs/PRODUCT_SENSE.md",
  "docs/design-docs/index.md",
  "docs/design-docs/core-beliefs.md",
  "docs/exec-plans/active/README.md",
  "docs/exec-plans/completed/README.md",
  "docs/exec-plans/tech-debt-tracker.md",
  "docs/generated/db-schema.md",
  "docs/product-specs/index.md",
  "docs/references/README.md",
  "scripts/harness-validate.mjs",
  "scripts/new-plan.mjs"
];

async function main() {
  const failures = [];

  for (const relativePath of requiredFiles) {
    const absolutePath = path.join(root, relativePath);
    try {
      const stat = await fs.stat(absolutePath);
      if (!stat.isFile()) {
        failures.push(`${relativePath} exists but is not a file`);
      }
    } catch {
      failures.push(`Missing required file: ${relativePath}`);
    }
  }

  const agents = await safeRead("AGENTS.md");
  if (!agents.includes("[ARCHITECTURE.md](./ARCHITECTURE.md)")) {
    failures.push("AGENTS.md must link to ARCHITECTURE.md");
  }
  if (!agents.includes("[docs/QUALITY_SCORE.md](./docs/QUALITY_SCORE.md)")) {
    failures.push("AGENTS.md must link to docs/QUALITY_SCORE.md");
  }
  if (!agents.includes("[docs/PRODUCT_SENSE.md](./docs/PRODUCT_SENSE.md)")) {
    failures.push("AGENTS.md must link to docs/PRODUCT_SENSE.md");
  }
  if (countLines(agents) > 40) {
    failures.push("AGENTS.md should stay short; keep it at 40 lines or fewer");
  }

  const quality = await safeRead("docs/QUALITY_SCORE.md");
  if (!quality.includes("| Area | Score | Notes | Next Action |")) {
    failures.push("docs/QUALITY_SCORE.md must contain the score table header");
  }

  const markdownFiles = await collectHarnessMarkdown();
  for (const file of markdownFiles) {
    const content = await safeRead(path.relative(root, file));
    if (!content.startsWith("# ")) {
      failures.push(`${path.relative(root, file)} must start with an H1 heading`);
    }

    const links = [...content.matchAll(/\[[^\]]+\]\((?!https?:\/\/|mailto:|#)([^)]+)\)/g)];
    for (const [, linkTarget] of links) {
      const absoluteTarget = path.resolve(path.dirname(file), linkTarget);
      try {
        await fs.stat(absoluteTarget);
      } catch {
        failures.push(`${path.relative(root, file)} has a broken relative link: ${linkTarget}`);
      }
    }
  }

  await checkActivePlans(failures);
  await checkCompletedPlans(failures);

  if (failures.length > 0) {
    console.error("Harness validation failed:");
    for (const failure of failures) {
      console.error(`- ${failure}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log("Harness validation passed.");
}

async function checkActivePlans(failures) {
  const activeDir = path.join(root, "docs/exec-plans/active");
  let entries = [];

  try {
    entries = await fs.readdir(activeDir, { withFileTypes: true });
  } catch {
    failures.push("Missing docs/exec-plans/active directory");
    return;
  }

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md") || entry.name === "README.md") {
      continue;
    }

    const relativePath = path.join("docs/exec-plans/active", entry.name);
    const content = await safeRead(relativePath);
    if (activePlanAppearsComplete(content)) {
      failures.push(`${relativePath} appears complete but is still active; move it to docs/exec-plans/completed/ or mark remaining work explicitly`);
    }
  }
}

function activePlanAppearsComplete(content) {
  if (hasRemainingWorkMarker(content)) {
    return false;
  }

  const signals = [
    /##\s*Exit Criteria[\s\S]*(?:\bmet\b|\bcomplete(?:d)?\b|\bdone\b|\bpassed\b|\bpassou\b|- \[x\])/i,
    /##\s*Validation Log[\s\S]*(?:\bpassed\b|\bpassou\b|✅|- \[x\])/i,
    /##\s*Lessons Captured[\s\S]*(?:no new capture|no compound capture|no separate compound|not needed|skipped|captured|added|created|linked)/i,
    /(?:ready for review|ready to ship|ready for production|implementation complete|work complete|completed)/i
  ];

  return signals.filter((pattern) => pattern.test(content)).length >= 2;
}

function hasRemainingWorkMarker(content) {
  const markers = [
    /\bremaining work\b/i,
    /\bpending\b/i,
    /\bblocked\b/i,
    /\bin progress\b/i,
    /\bnot complete(?:d)?\b/i,
    /\bnot done\b/i,
    /- \[ \]/
  ];

  return markers.some((pattern) => pattern.test(content));
}

async function checkCompletedPlans(failures) {
  const completedDir = path.join(root, "docs/exec-plans/completed");
  let entries = [];

  try {
    entries = await fs.readdir(completedDir, { withFileTypes: true });
  } catch {
    return; // sem diretório de concluídos => nada a checar
  }

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md") || entry.name === "README.md") {
      continue;
    }

    const relativePath = path.join("docs/exec-plans/completed", entry.name);
    const content = await safeRead(relativePath);
    const section = extractSection(content, "Validation Log");
    if (section !== null && isPlaceholderOnly(section)) {
      failures.push(`${relativePath} está concluído mas o Validation Log ainda é o texto-template; registre o que foi validado (comandos, resultados, smoke, docs) antes de mover para completed/`);
    }
  }
}

function extractSection(content, heading) {
  const lines = content.split("\n");
  const headingRe = new RegExp(`^##\\s+${heading}\\s*$`);
  const start = lines.findIndex((l) => headingRe.test(l));
  if (start === -1) return null;

  const body = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) break;
    body.push(lines[i]);
  }
  return body.join("\n");
}

function isPlaceholderOnly(section) {
  // A seção só conta como "preenchida" se tiver alguma linha real que não seja o
  // bullet-placeholder gerado por new-plan.mjs.
  const meaningful = section
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !l.startsWith("- Record commands run"));
  return meaningful.length === 0;
}

// Escopo do lint de markdown: SOMENTE os docs gerenciados pelo harness.
// Markdown pré-existente do cliente (notas internas, docs legados) não é
// policiado — senão o primeiro PR nasceria com CI vermelho por arquivos
// que o harness não criou.
const HARNESS_DOC_DIRS = [
  "docs/exec-plans",
  "docs/design-docs",
  "docs/product-specs",
  "docs/references",
  "docs/generated",
  "docs/compound",
  "docs/review-checklists",
  "docs/smoke-flows"
];

const HARNESS_DOC_FILES = [
  "AGENTS.md",
  "ARCHITECTURE.md",
  "docs/PLANS.md",
  "docs/QUALITY_SCORE.md",
  "docs/SECURITY.md",
  "docs/RELIABILITY.md",
  "docs/FRONTEND.md",
  "docs/DESIGN.md",
  "docs/PRODUCT_SENSE.md"
];

async function collectHarnessMarkdown() {
  const results = [];

  for (const dir of HARNESS_DOC_DIRS) {
    const absoluteDir = path.join(root, dir);
    try {
      const stat = await fs.stat(absoluteDir);
      if (!stat.isDirectory()) continue;
    } catch {
      continue;
    }
    results.push(...(await collectMarkdownFiles(absoluteDir)));
  }

  for (const file of HARNESS_DOC_FILES) {
    const absoluteFile = path.join(root, file);
    try {
      const stat = await fs.stat(absoluteFile);
      if (stat.isFile()) results.push(absoluteFile);
    } catch {
      // arquivo ausente já é reportado pelo check de requiredFiles
    }
  }

  return results;
}

async function collectMarkdownFiles(startDir) {
  const results = [];
  const entries = await fs.readdir(startDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".git")) {
      continue;
    }

    const absolutePath = path.join(startDir, entry.name);
    if (entry.isDirectory()) {
      const nested = await collectMarkdownFiles(absolutePath);
      results.push(...nested);
      continue;
    }

    if (entry.name.endsWith(".md")) {
      results.push(absolutePath);
    }
  }

  return results;
}

async function safeRead(relativePath) {
  return fs.readFile(path.join(root, relativePath), "utf8");
}

function countLines(content) {
  return content.split("\n").length;
}

await main();
