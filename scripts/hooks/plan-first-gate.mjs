#!/usr/bin/env node
/**
 * plan-first-gate.mjs — Claude Code PreToolUse hook (matcher: Edit|Write|MultiEdit)
 *
 * Bloqueia a PRIMEIRA edição de código quando não há plano de execução ativo,
 * forçando o agente a planejar ANTES de mutar (o plano dirige o trabalho em vez
 * de documentá-lo no fim).
 *
 * Segurança: FAIL-OPEN. Qualquer erro interno, ou repo sem estrutura de harness,
 * resulta em exit 0 (permite). Só bloqueia (exit 2) quando a política é claramente
 * violada: edição de arquivo de código real e nenhum plano ativo presente.
 */
import fs from "node:fs";
import path from "node:path";

const CODE_DIRS = /^(apps|src|packages|lib|server|app|cmd|internal)\//;
// Extensões de código-fonte: gate por tipo de arquivo, independente da pasta.
const CODE_EXT = /\.(m?[jt]sx?|c[jt]s|py|go|rb|java|kt|rs|php|c|h|cpp|hpp|cc|cs|swift|scala|sql|sh|bash|ps1|vue|svelte)$/i;
// Pastas de processo/documentação nunca são gateadas (é onde o plano é escrito).
const EXEMPT_DIRS = /^(docs|\.claude|\.github)\//;

// Escape hatch de emergência: HARNESS_SKIP=1 desativa este gate para o comando/sessão atual.
if (process.env.HARNESS_SKIP === "1") process.exit(0);

function allow() { process.exit(0); }
function block(msg) { console.error(msg); process.exit(2); }

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => { raw += d; });
process.stdin.on("error", allow);
process.stdin.on("end", () => {
  try {
    const evt = raw ? JSON.parse(raw) : {};
    const root = process.env.CLAUDE_PROJECT_DIR || evt.cwd || process.cwd();

    const filePath = evt.tool_input?.file_path || evt.tool_input?.path || "";
    if (!filePath) return allow();

    let rel = path.isAbsolute(filePath) ? path.relative(root, filePath) : filePath;
    rel = rel.split(path.sep).join("/");

    // Só barra edições de código real: por diretório OU por extensão de arquivo.
    if (EXEMPT_DIRS.test(rel)) return allow();
    if (!CODE_DIRS.test(rel) && !CODE_EXT.test(rel)) return allow();

    // Só age em repositório com estrutura de harness instalada.
    const activeDir = path.join(root, "docs/exec-plans/active");
    if (!fs.existsSync(activeDir)) return allow();

    const hasActivePlan = fs.readdirSync(activeDir)
      .some((f) => f.endsWith(".md") && f !== "README.md");
    if (hasActivePlan) return allow();

    return block(
      `⛔ Plan-first gate: prestes a editar código (${rel}) sem um plano de execução ativo.\n` +
      `Crie o plano antes de editar:\n` +
      `  node scripts/new-plan.mjs "Título da tarefa"\n` +
      `Para trabalho trivial, um plano curto basta. Detalhes em docs/PLANS.md.`
    );
  } catch {
    // Nunca quebra a sessão do cliente por um bug do próprio hook.
    return allow();
  }
});
