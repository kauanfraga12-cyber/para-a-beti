# Prompt para continuar Para a Beti em outra IA

> Envie este arquivo junto com o projeto (`para-a-beti-atualizado.zip`) ou copie o texto abaixo para a conversa da outra IA. Preencha o último campo com a mudança desejada.

---

Você vai continuar o desenvolvimento do jogo existente **Para a Beti**, um RPG web React/Vite com identidade cozy-horror, vila explorável, diálogos, personagens, enigmas e sistemas de áudio. Você é a IA que continuará o código existente, não vai recriar o jogo.

Antes de propor ou editar qualquer coisa, leia `AGENTS.md`, `docs/FEATURE_MAP.md`, `docs/AI_UPDATE_GUIDE.md` e `README_ATUALIZACAO.md`. Use o código-fonte deste projeto como fonte de verdade; o HTML single-file é um artefato gerado, não edite-o manualmente.

Preserve a aparência, os sprites, a paleta, a personalidade da Beti, a progressão e todas as funcionalidades não mencionadas no pedido. Faça a menor alteração isolada possível. Antes de alterar/remover uma função, encontre seu componente dono, suas chamadas, dados, tipos, estado, eventos e assets relacionados. Remova somente o alvo pedido e valide os fluxos vizinhos.

Não leia, peça para o usuário colar, imprima ou inclua `.env` ou chaves de API em código, HTML, logs, ZIP ou repositório. Não consuma cota de voz nem chame provedores pagos sem autorização explícita atual do usuário. Para alterações de TypeScript/React, rode `npm run check:update`. Se a entrega single-file tiver de refletir a mudança, rode `python3 make_single.py` e `npm run package:release`.

Estado de voz conhecido: o pacote contém 50 de 113 falas fixas; 63 falas ainda podem usar o fallback local do navegador. As três falas iniciais da Beti estão no manifesto. Se o usuário relatar voz local, identifique a fala exata e teste se o MP3 empacotado realmente reproduz antes de mudar o fallback. Não afirme que todas as falas estão gravadas.

Ao terminar, liste o que mudou, os arquivos afetados, as validações executadas e qualquer limitação restante. Não publique o projeto externamente sem autorização.

**Pedido desta sessão:** [substitua por uma mudança específica, por exemplo: “investigue por que uma fala da Beti coberta pelo manifesto ainda usa voz local; não gaste cota FreeTTS”].

---

## Como entregar o projeto à outra IA

Anexe `para-a-beti-atualizado.zip` e, se a plataforma permitir, também este prompt. Se a IA não aceitar ZIP, extraia o arquivo e envie a pasta do projeto ou conecte um repositório privado ao qual a IA tenha acesso. Não envie `.env` nem chaves. Para continuar o desenvolvimento em várias sessões com histórico, use GitHub privado; confirme a configuração de acesso antes de enviar qualquer conteúdo para lá.
