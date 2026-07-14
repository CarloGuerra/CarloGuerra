#!/usr/bin/env node
/**
 * doc-drift-gate.mjs — Claude Code Stop hook
 *
 * Detector de divergência código ↔ documentação. Ao encerrar a resposta, cruza
 * os arquivos alterados na sessão com um mapa código→doc. Se código coberto por
 * um doc núcleo mudou mas o doc não foi tocado, emite UM nudge (exit 2) pedindo
 * para revisar/atualizar o doc — o agente ainda tem o contexto fresco da mudança.
 *
 * É complementar ao compound-gate: o compound-gate cobra plano/lição; este cobra
 * que ARCHITECTURE/SECURITY/FRONTEND/etc. continuem refletindo o código real.
 *
 * Segurança: FAIL-OPEN e NÃO-TRAVANTE. Um marcador por gate/sessão (em tmpdir)
 * garante que ESTE gate nudge no máximo uma vez por ciclo de parada, sem silenciar
 * os demais Stop hooks (que têm seus próprios marcadores). Sem session_id, cai no
 * guard clássico `stop_hook_active`. Qualquer erro, ausência de git, ou repo sem
 * harness => exit 0.
 *
 * Falsos positivos são esperados e aceitáveis: é um nudge, não um bloqueio.
 * Se o doc já reflete a mudança, basta declarar isso e encerrar.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const GATE_NAME = "doc-drift-gate";

// Mapa código → doc núcleo. Ajuste os padrões à realidade do projeto durante
// a customização de primeiro uso (First Use Customization).
const DOC_MAP = [
  {
    pattern: /^(apps|src|server|packages|lib|app)\/.*(auth|token|session|permission|password|secret|webhook)/i,
    doc: "docs/SECURITY.md",
    reason: "código de autenticação/autorização/segredos",
  },
  {
    pattern: /(^|\/)(migrations?|prisma|drizzle)\/|schema\.(sql|prisma|ts|js)$/i,
    doc: "docs/generated/db-schema.md",
    reason: "schema ou migrations de banco de dados",
  },
  {
    pattern: /^(apps|src|app)\/.*\/(components|pages|views|routes|layouts)\//i,
    doc: "docs/FRONTEND.md",
    reason: "estrutura de componentes/páginas do frontend",
  },
  {
    pattern: /(^|\/)(Dockerfile|docker-compose[^/]*\.ya?ml)$|^\.github\/workflows\//i,
    doc: "docs/RELIABILITY.md",
    reason: "infra de deploy/CI/runtime",
  },
  {
    pattern: /^(apps|packages)\/[^/]+\/(package\.json|tsconfig[^/]*\.json)$/i,
    doc: "ARCHITECTURE.md",
    reason: "layout de apps/packages ou dependências estruturais",
  },
];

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
    if (!files.length) return allow();

    const touched = new Set(files);

    // Para cada regra: código coberto mudou E o doc correspondente não mudou E o doc existe.
    const stale = [];
    for (const rule of DOC_MAP) {
      const codeHit = files.find((f) => rule.pattern.test(f));
      if (!codeHit) continue;
      if (touched.has(rule.doc)) continue;
      if (!fs.existsSync(path.join(root, rule.doc))) continue;
      stale.push({ doc: rule.doc, reason: rule.reason, example: codeHit });
    }

    if (!stale.length) return allow();

    if (marker) fs.writeFileSync(marker, "");
    const lines = stale
      .map((s) => `  - ${s.doc} — a sessão alterou ${s.reason} (ex.: ${s.example})`)
      .join("\n");

    return block(
      `⛔ Doc-drift gate: código coberto por doc núcleo mudou, mas o doc não foi atualizado.\n` +
      `Docs possivelmente desatualizados:\n${lines}\n` +
      `Antes de encerrar: revise cada doc listado e atualize o que divergiu do código.\n` +
      `Se o doc já reflete a mudança (falso positivo), declare isso explicitamente no relatório final.`
    );
  } catch {
    return allow();
  }
});
