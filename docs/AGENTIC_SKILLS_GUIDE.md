# Guia Rápido — Agentic Skills

Este repositório usa a Agentic Skills, um sistema de qualidade que mantém código,
planejamento e documentação sempre em sincronia. Ele trabalha em segundo plano —
na maior parte do tempo você não vai notar que ele existe.

## O que você vai perceber no dia a dia

**"Fui bloqueado ao editar código."**
Trabalho relevante neste projeto começa com um plano de execução. Peça ao agente
para criar um (ou rode `npm run harness:new-plan "Título da tarefa"`) e siga normalmente.
Isso garante rastreabilidade e evita retrabalho — o plano acompanha a tarefa até o fim.

**"O agente foi avisado sobre documentação ao encerrar uma tarefa."**
É o sistema garantindo que a documentação continue refletindo o código real.
Deixe o agente concluir a atualização sugerida — leva segundos e é o que mantém
o projeto confiável para qualquer pessoa (ou agente) que chegar depois.

**"Meu `git push` foi barrado."**
A validação do projeto falhou. Rode `npm run harness:validate` para ver o motivo,
corrija e tente de novo.

**"Apareceu um plano de atualização de documentação que eu não criei."**
Normal e esperado: periodicamente o sistema revisa se a documentação acompanhou a
evolução do código e prepara esse plano sozinho. Peça ao agente para executá-lo
na próxima sessão de trabalho.

**"Abriu uma issue mensal sobre documentação."**
Mesmo mecanismo, via GitHub. Basta abrir o projeto no Claude Code — o plano de
atualização é criado automaticamente e o agente cuida do resto.

## Emergência

Precisa de um hotfix urgente e não pode parar para plano/validação? Prefixe o
comando com a variável de ambiente:

```bash
HARNESS_SKIP=1 <seu comando>
```

Isso desativa as verificações apenas para aquela execução. Use com moderação e
volte ao fluxo normal em seguida — e registre depois o que foi feito.

## Importante

- Não remova nem edite `.claude/settings.json`, `scripts/hooks/` ou os scripts
  `harness-*.mjs` — eles são parte do serviço contratado e desativá-los degrada
  as garantias de qualidade do projeto.
- Dúvidas, ajustes de comportamento ou suporte: fale com o time responsável pela
  Agentic Skills.
