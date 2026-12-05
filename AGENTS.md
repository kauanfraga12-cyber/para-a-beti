# Instruções para IA — Para a Beti

Leia `docs/AI_UPDATE_GUIDE.md`, `docs/FEATURE_MAP.md` e `README_ATUALIZACAO.md` antes de uma alteração. Este repositório contém o jogo original em evolução; **não o recrie do zero** nem substitua telas, personagens, sistemas ou arte sem pedido explícito.

## Regras de manutenção

- Preserve identidade cozy-horror, paleta, sprites, aparência e personalidade da Beti, progressão, enigmas, interações e recursos já existentes.
- Antes de editar, localize a origem da função e todos os seus usos com busca no projeto. Faça a menor mudança isolada que resolve o pedido.
- Não remova uma função ou dependência sem o usuário indicar o alvo. Ao remover uma função autorizada, retire junto chamadas, eventos, estado, UI, tipos, dados e assets que ficaram órfãos; mantenha as features não relacionadas.
- Para uma feature nova com lógica relevante, prefira um módulo próprio em `src/features/<nome>/` e deixe `ForestRpg.tsx` como integração/adaptador. Não acrescente mais regras globais ao componente central sem necessidade.
- Mantenha os contratos compartilhados de `src/types/game.ts`; evite imports circulares. Preserve compatibilidade com progresso/saves existentes quando tocar em estado persistido.
- Não altere `para-a-beti-original.html` manualmente: ele é artefato gerado. Use `npm run build`, `python3 make_single.py` e `npm run package:release` quando a mudança exigir a entrega single-file.
- Nunca leia nem imprima o conteúdo de `.env`. Segredos ficam no servidor e não entram no frontend, HTML, ZIP ou repositório. Não rode `npm run voice:generate` nem gaste cota sem autorização atual do usuário.

## Vozes

O motor em `src/audio/voiceEngine.ts` tenta MP3s empacotados, cache em RAM/IndexedDB, TTS remoto do mesmo servidor quando online e `SpeechSynthesis` como fallback final. Falas fixas do manifesto continuam funcionando offline; falas dinâmicas novas só podem ser sintetizadas remotamente quando o jogo é servido junto ao backend. O manifesto JSON/TS é gerado pelos scripts de empacotamento; não edite `generatedVoiceManifest.ts` manualmente. MP3s em `public/voice-assets/` são incluídos no HTML pelo `make_single.py`.

`server.ts` prioriza ElevenLabs e mantém TTS.ai, FreeTTS e Gemini como fallbacks; importa `dotenv/config` e lê `ELEVENLABS_API_KEY` apenas no backend. Voice Design recebeu `403 authorization_error / feature_not_available` no plano Free (request ID em `docs/ELEVENLABS_INTEGRATION.md`); nenhum perfil customizado foi criado. O ID stock escolhido pelo usuário, Laura, fica separado em `stockFallbackVoiceIds.beti`; Ranger usa o timbre stock Sarah em `voices.ranger`, para manter os personagens distintos. `voices.beti`, `voices.cat` e `voices.goblin` continuam `null`, portanto esses campos permanecem elegíveis para criação de perfis customizados; apenas Gato e Goblin seguem pendentes de clipes ElevenLabs até Voice Design estar disponível. O lote mais recente acrescentou 57 clipes da Beti e 4 da Ranger sob namespace v7; o manifesto tem 145 entradas no total (50 clipes legados e 95 ElevenLabs), preservando os arquivos anteriores. O TTS ao vivo e os clipes novos de Beti/Ranger usam v7; os caminhos antigos v6/v5 continuam como fallback. O gerador consulta o saldo e para sem retry em HTTP 429. Os 50 clipes FreeTTS existentes devem ser preservados, inclusive a assinatura falada quando presente; não invente essa assinatura em clipes de outro provedor. Não execute geradores que consomem cota sem autorização atual.

## Validação mínima

Depois de mudanças em TypeScript ou React, rode `npm run check:update`. Para atualizar o pacote final do jogo, rode também `python3 make_single.py` e `npm run package:release`. Informe qualquer falha ou bloqueio; não declare o áudio completo enquanto houver falas pendentes. Para TTS dinâmico publicado, o host precisa executar o backend e receber `ELEVENLABS_API_KEY` por seu gerenciador de segredos; nunca embuta a chave no HTML ou ZIP.
