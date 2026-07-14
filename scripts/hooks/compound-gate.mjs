#!/usr/bin/env node
/**
 * compound-gate.mjs — Claude Code Stop hook
 *
 * Ao encerrar a resposta, se a sessão alterou CÓDIGO mas não tocou nenhum artefato
 * de processo (plano de execução ou nota de compound), emite UM nudge (exit 2)
 * pedindo para fechar o loop (validação + captura de lição).
 *
 * Segurança: FAIL-OPEN e NÃO-TRAVANTE. Um marcador por gate/sessão (em tmpdir)
 * garante que ESTE gate nudge no máximo uma vez por ciclo de parada, sem silenciar
 * os demais Stop hooks (que têm seus próprios marcadores). Sem session_id, cai no
 * guard clássico `stop_hook_active`. Qualquer erro, ausência de git, ou repo sem
 * harness => exit 0.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const GATE_NAME = "compound-gate";

const CODE_DIRS = /^(apps|src|packages|lib|server|app|cmd|internal)\//;
const PROCESS_DIRS = /^docs\/(exec-plans|compound)\//;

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

    // Nudge único POR GATE: marcador em tmpdir keyed por sessão. Assim, quando
    // outro Stop hook nudge primeiro (stop_hook_active=true), este ainda tem
    // direito ao seu próprio nudge — mas nunca repete o dele (sem loop).
    const marker = evt.session_id
      ? path.join(os.tmpdir(), `harness-${GATE_NAME}-${evt.session_id}`)
      : "";
    if (evt.stop_hook_active) {
      if (!marker) return allow(); // sem session_id: guard clássico
      if (fs.existsSync(marker)) return allow(); // este gate já nudou neste ciclo
    } else if (marker) {
      fs.rmSync(marker, { force: true }); // novo ciclo de parada: zera o nudge
    }

    const root = process.env.CLAUDE_PROJECT_DIR || evt.cwd || process.cwd();

    // Só age em repositório com estrutura de harness.
    if (!fs.existsSync(path.join(root, "docs/exec-plans"))) return allow();

    let changed = "";
    try {
      changed = execSync("git diff --name-only HEAD", { cwd: root, encoding: "utf8" });
      changed += "\n" + execSync("git ls-files --others --exclude-standard", { cwd: root, encoding: "utf8" });
    } catch {
      return allow(); // sem git ou erro => não bloqueia
    }

    const files = changed.split("\n").map((s) => s.trim()).filter(Boolean);
    const touchedCode = files.some((f) => CODE_DIRS.test(f));
    const touchedProcess = files.some((f) => PROCESS_DIRS.test(f));

    if (!touchedCode || touchedProcess) return allow();

    if (marker) fs.writeFileSync(marker, "");
    return block(
      `⛔ Compound gate: esta sessão alterou código mas não registrou plano/validação/lição.\n` +
      `Antes de encerrar, feche o loop:\n` +
      `  - atualize o plano em docs/exec-plans/active/ (Validation Log + Lessons Captured), ou\n` +
      `  - registre a lição em docs/compound/.\n` +
      `Se nada durável se aplica, declare isso explicitamente no relatório final.`
    );
  } catch {
    return allow();
  }
});
