#!/usr/bin/env node
/**
 * pre-mutation-gate.mjs — Claude Code PreToolUse hook (matcher: Bash)
 *
 * Antes de um `git push`, roda `harness:validate`. Se a validação falhar, bloqueia
 * o push (exit 2): o código não sai da máquina sem passar pela régua.
 *
 * Segurança: FAIL-OPEN. Distingue falha REAL de validação (processo rodou e saiu
 * != 0 => bloqueia) de erro de infraestrutura (npm/node ausente, spawn falhou =>
 * permite). Comandos que não sejam `git push` passam direto.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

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

    const cmd = evt.tool_input?.command || "";
    // Reconhece `git push` mesmo com flags globais entre o git e o push:
    // git push | git -C dir push | git --git-dir=.git push | git -c k=v --no-pager push
    const GIT_PUSH = /\bgit(?:\s+(?:-C|-c|--exec-path|--git-dir|--work-tree|--namespace)\s+\S+|\s+--?[A-Za-z][\w-]*(?:=\S+)?)*\s+push\b/;
    if (!GIT_PUSH.test(cmd)) return allow();

    // Só valida se o harness está instalado neste repositório.
    if (!fs.existsSync(path.join(root, "scripts/harness-validate.mjs"))) return allow();

    try {
      execSync("npm run harness:validate", { cwd: root, stdio: "pipe" });
      return allow();
    } catch (e) {
      // status numérico => o processo rodou e retornou erro => falha real => bloqueia.
      // sem status (ENOENT/spawn) => problema de infra => fail-open.
      if (typeof e.status === "number") {
        const out = (e.stdout?.toString() || "") + (e.stderr?.toString() || "");
        return block(
          `⛔ Gate de pré-mutação: harness:validate falhou. Push bloqueado.\n${out}`
        );
      }
      return allow();
    }
  } catch {
    return allow();
  }
});
