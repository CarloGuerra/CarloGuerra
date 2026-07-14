#!/usr/bin/env node
/**
 * harness-refresh.mjs — Refresh agendado da documentação núcleo
 *
 * Gera um plano de execução "Harness Refresh" em docs/exec-plans/active/ com:
 *   1. Relatório de staleness: para cada doc núcleo, quando foi alterado pela
 *      última vez e quantos commits de código aconteceram desde então.
 *   2. Checklist de revisão doc a doc.
 *
 * O agente (ou humano) então executa o plano: relê o código, atualiza cada doc
 * divergente, registra no Validation Log e move o plano para completed/.
 *
 * Uso:
 *   node scripts/harness-refresh.mjs           # cria o plano
 *   node scripts/harness-refresh.mjs --check   # só imprime o relatório (para CI); exit 1 se houver doc stale
 *   node scripts/harness-refresh.mjs --auto    # modo silencioso (para o SessionStart hook):
 *                                              # cria o plano só se houver drift; imprime o caminho do
 *                                              # plano pendente (existente ou recém-criado) ou nada.
 *
 * Idempotente: se já existe um plano de refresh ativo, não cria outro.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const ACTIVE_DIR = path.join(ROOT, "docs/exec-plans/active");
const CHECK_ONLY = process.argv.includes("--check");
const AUTO = process.argv.includes("--auto");

// Doc núcleo => quantos commits de código desde a última edição do doc o tornam "stale".
const CORE_DOCS = [
  { doc: "AGENTS.md", threshold: 40 },
  { doc: "ARCHITECTURE.md", threshold: 20 },
  { doc: "README.md", threshold: 40 },
  { doc: "docs/SECURITY.md", threshold: 20 },
  { doc: "docs/RELIABILITY.md", threshold: 20 },
  { doc: "docs/FRONTEND.md", threshold: 30 },
  { doc: "docs/DESIGN.md", threshold: 30 },
  { doc: "docs/PRODUCT_SENSE.md", threshold: 50 },
  { doc: "docs/QUALITY_SCORE.md", threshold: 30 },
  { doc: "docs/generated/db-schema.md", threshold: 10 },
];

const CODE_PATHSPEC = ["apps", "src", "packages", "lib", "server", "app", "cmd", "internal"]
  .filter((d) => fs.existsSync(path.join(ROOT, d)));

function git(cmd) {
  // stderr ignorado: em repo sem commits o git imprime "fatal: ..." que poluiria
  // a saída do SessionStart hook; o catch já trata esses casos.
  return execSync(`git ${cmd}`, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

function report() {
  const rows = [];
  for (const { doc, threshold } of CORE_DOCS) {
    if (!fs.existsSync(path.join(ROOT, doc))) continue;
    let lastTouchDisplay = "";
    let codeCommitsSince = 0;
    try {
      // Compara por POSIÇÃO no histórico (hash..HEAD), não por data — imune a
      // commits no mesmo dia/segundo e a rebases de timestamp.
      const lastHash = git(`log -1 --format=%H -- "${doc}"`);
      lastTouchDisplay = lastHash
        ? git(`log -1 --format=%cs -- "${doc}"`)
        : "nunca (não commitado)";
      if (lastHash && CODE_PATHSPEC.length) {
        const count = git(
          `rev-list --count ${lastHash}..HEAD -- ${CODE_PATHSPEC.map((p) => `"${p}"`).join(" ")}`
        );
        codeCommitsSince = parseInt(count, 10) || 0;
      }
    } catch {
      lastTouchDisplay = "desconhecido (sem git)";
    }
    rows.push({ doc, lastTouch: lastTouchDisplay, codeCommitsSince, stale: codeCommitsSince >= threshold });
  }
  return rows;
}

function formatTable(rows) {
  const lines = ["| Doc | Última edição | Commits de código desde então | Status |", "| --- | --- | --- | --- |"];
  for (const r of rows) {
    lines.push(`| ${r.doc} | ${r.lastTouch} | ${r.codeCommitsSince} | ${r.stale ? "⚠️ provável drift" : "ok"} |`);
  }
  return lines.join("\n");
}

const rows = report();
const staleRows = rows.filter((r) => r.stale);

if (CHECK_ONLY) {
  console.log(formatTable(rows));
  if (staleRows.length) {
    console.error(`\n${staleRows.length} doc(s) com provável drift. Abra o projeto no Claude Code — o plano de atualização é criado automaticamente.`);
    process.exit(1);
  }
  console.log("\nNenhum drift provável detectado.");
  process.exit(0);
}

// Idempotência: não empilha planos de refresh.
const existing = fs.existsSync(ACTIVE_DIR)
  ? fs.readdirSync(ACTIVE_DIR).find((f) => f.includes("harness-refresh"))
  : null;

if (existing) {
  if (AUTO) {
    console.log(`docs/exec-plans/active/${existing}`);
  } else {
    console.log(`Já existe um plano de refresh ativo: docs/exec-plans/active/${existing}`);
  }
  process.exit(0);
}

// Modo --auto: só cria plano quando há drift provável; silencioso quando está tudo ok.
if (AUTO && !staleRows.length) process.exit(0);

fs.mkdirSync(ACTIVE_DIR, { recursive: true });

const date = new Date().toISOString().slice(0, 10);
const target = path.join(ACTIVE_DIR, `${date}-harness-refresh.md`);

const checklist = rows
  .map((r) => `- [ ] ${r.doc}${r.stale ? " ⚠️ (provável drift — priorize)" : ""}`)
  .join("\n");

const content = `# Harness Refresh — ${date}

## Goal

Garantir que os docs núcleo do harness refletem o estado REAL do código após o período
desde o último refresh. Atualizar o que divergiu; declarar explicitamente o que foi
revisado e não precisou de mudança.

## Staleness Report (gerado automaticamente)

${formatTable(rows)}

## Execution Steps

1. Para cada doc do checklist, releia as áreas de código que ele cobre.
2. Atualize o doc onde houver divergência (arquitetura, auth, deps, schema, fluxos de UI, deploy).
3. Regenerar docs/generated/db-schema.md se o projeto tem banco de dados.
4. Reavalie docs/QUALITY_SCORE.md com honestidade: gaps novos, dívidas, prioridades.
5. Revise docs/compound/ e review-checklists/: consolide lições repetidas, remova obsoletas.
6. Rode \`npm run harness:validate\` e registre o resultado no Validation Log.

## Review Checklist

${checklist}

## Validation Log

- (registrar comandos, resultados e docs atualizados)

## Compound Opportunity

- Se o refresh revelar um tipo de drift recorrente, capture a causa em docs/compound/
  ou adicione um padrão novo ao DOC_MAP do scripts/hooks/doc-drift-gate.mjs.

## Lessons Captured

- (preencher ao concluir)
`;

fs.writeFileSync(target, content);
if (AUTO) {
  console.log(path.relative(ROOT, target));
} else {
  console.log(`Plano de refresh criado: ${path.relative(ROOT, target)}`);
  if (staleRows.length) {
    console.log(`${staleRows.length} doc(s) marcados como provável drift — priorize-os.`);
  }
}
