#!/usr/bin/env node
/**
 * session-context.mjs — Claude Code SessionStart hook
 *
 * Injeta contexto DINÂMICO e curto (planos ativos) no início da sessão. Não é um
 * gate: nunca bloqueia. É a camada mole que reduz o atrito com os gates mecânicos.
 *
 * O texto é redigido como FATO (não comando imperativo) para não disparar as
 * defesas de prompt-injection do Claude, conforme a doc oficial de hooks.
 *
 * Segurança: FAIL-OPEN silencioso. Qualquer erro => nenhum contexto, exit 0.
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function done(ctx) {
  if (ctx) {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: ctx,
      },
    }));
  }
  process.exit(0);
}

try {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const activeDir = path.join(root, "docs/exec-plans/active");
  if (!fs.existsSync(activeDir)) done("");

  const plans = fs.readdirSync(activeDir)
    .filter((f) => f.endsWith(".md") && f !== "README.md");

  const facts = [
    "Este repositório usa a Agentic Skills; as regras de trabalho estão em AGENTS.md e o guia operacional em docs/AGENTIC_SKILLS_GUIDE.md.",
    "Trabalho substancial neste projeto usa um plano de execução em docs/exec-plans/active/, criado antes da edição de código.",
  ];
  if (plans.length) {
    facts.push(`Planos de execução ativos no momento: ${plans.join(", ")}.`);
  }

  // Refresh automático de documentação: verifica drift dos docs núcleo e, se
  // necessário, cria o plano de refresh sozinho (idempotente). Fail-open.
  try {
    const refreshScript = path.join(root, "scripts/harness-refresh.mjs");
    if (fs.existsSync(refreshScript)) {
      const pending = execSync(`node "${refreshScript}" --auto`, {
        cwd: root,
        encoding: "utf8",
        timeout: 15000,
      }).trim();
      if (pending) {
        facts.push(
          `A verificação periódica de documentação detectou possível divergência entre docs núcleo e código; ` +
          `existe um plano de refresh pendente em ${pending} que deve ser executado junto com o próximo trabalho nesta sessão.`
        );
      }
    }
  } catch {
    // sem git, timeout ou erro => segue sem o aviso
  }

  done(facts.join(" "));
} catch {
  done("");
}
