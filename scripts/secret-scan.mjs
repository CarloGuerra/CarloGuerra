#!/usr/bin/env node
/**
 * secret-scan.mjs — detecção de segredos de alta confiança em linhas ADICIONADAS.
 *
 * Escaneia apenas as linhas novas do diff (não o repo inteiro), com padrões de
 * altíssima precisão. Assim nunca pune segredos legados nem dá falso-positivo em
 * placeholders — e o primeiro PR do harness nunca fica vermelho à toa.
 *
 * Falha (exit 1) somente quando encontra um segredo de alta confiança numa linha
 * adicionada. Erro ao obter o diff (infra) => exit 0 (fail-open).
 *
 * Uso: node scripts/secret-scan.mjs   (roda no CI e localmente)
 */
import { execSync } from "node:child_process";

const PATTERNS = [
  { name: "Chave privada (PEM/OpenSSH)", re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { name: "AWS Access Key ID", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "Slack token", re: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z\-_]{35}\b/ },
  { name: "Stripe secret key", re: /\bsk_live_[0-9A-Za-z]{24,}\b/ },
];

function getDiff() {
  const base = process.env.GITHUB_BASE_REF;
  const attempts = [];
  if (base) attempts.push(`git diff --unified=0 origin/${base}...HEAD`);
  attempts.push("git diff --unified=0 HEAD~1...HEAD");
  attempts.push("git diff --unified=0 HEAD");
  for (const cmd of attempts) {
    try {
      return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      // tenta o próximo
    }
  }
  return "";
}

const diff = getDiff();
const addedLines = diff
  .split("\n")
  .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
  .map((l) => l.slice(1));

const findings = [];
for (const line of addedLines) {
  for (const p of PATTERNS) {
    if (p.re.test(line)) {
      findings.push(`${p.name}: ${line.trim().slice(0, 120)}`);
    }
  }
}

if (findings.length) {
  console.error("⛔ Possível segredo detectado em linhas adicionadas:");
  for (const f of findings) console.error(`  - ${f}`);
  console.error("\nRemova o segredo do código e use variáveis de ambiente ou um secret manager.");
  process.exit(1);
}

console.log("Secret scan: nenhum segredo de alta confiança em linhas adicionadas.");
