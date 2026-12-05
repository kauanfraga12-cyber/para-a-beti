# Mapa de features — Para a Beti

Este mapa é um guia de entrada para manutenção. O jogo já tem sistemas interdependentes; confirme o comportamento no código antes de mover ou remover qualquer parte.

## Fluxo e telas

- `src/App.tsx` coordena fases (`GamePhase`), HUD, mute, reinício e montagem das telas.
- `src/components/TitleScreen.tsx` é a tela inicial.
- `src/components/CuteChallenges.tsx` abriga a sequência de desafios e penalidades iniciais.
- `src/components/ForestRpg.tsx` é o runtime principal da vila: exploração, interações, diálogos, casas, progressão e conexão com sistemas menores. É o principal ponto de acoplamento; evite concentrar novas regras nele.
- `src/components/CinematicEnding.tsx` contém o encerramento do capítulo.
- `src/components/VisualNovelDialogue.tsx` apresenta e avança as falas; chama o motor de voz com texto, personagem, humor e NPC.
- `src/components/FishingMinigame.tsx`, `SideQuestsPanel.tsx`, `MysteriousBoxModal.tsx` e `LiveVoiceModal.tsx` são experiências/componentes auxiliares. Localize seus call sites antes de mexer.
- `src/features/social-life/socialLife.ts` contém relógio de sessão, agendas, afinidade e A* com colisão; `ForestRpg.tsx` apenas atualiza movimento/estado e `SideQuestsPanel.tsx` apresenta os laços.
- `src/features/story-progression/storyProgression.ts` monta o perfil narrativo do final usando missões, vínculos, visitas, rituais domésticos e lembranças da vila.
- `src/features/village-echoes/echoes.ts` registra três lembranças ambientais; duas são necessárias para ativar o altar depois que as relíquias forem reunidas.
- `src/features/save-system/saveSystem.ts` define o esquema versionado e validação do `localStorage`; `ForestRpg.tsx` captura/restaura estado e a tela de título em `App.tsx` permite continuar ou começar nova jornada com confirmação antes de apagar o save.
- `scripts/check_social_life.ts` testa fases do dia, conversas, agenda visível, afinidade, missões e rotas; `scripts/check_story_progression.ts` testa lembranças e finais adaptativos; `scripts/check_save_system.ts` verifica round-trip, dados inválidos e armazenamento.

## Mundo e contratos

- `src/types/game.ts` centraliza contratos compartilhados, incluindo `GamePhase`, `Mood`, `NpcId`, `DialogueLine`, casas, NPCs, missões e itens.
- `src/world/villageData.ts` contém definições de vila, casas e personagens com linhas de diálogo e dados de missão.
- `src/world/renderer25d.ts` cuida da renderização 2.5D e composição do mundo.
- `src/world/betiThoughts.ts` contém pensamentos/inspeções de ambiente da Beti.
- `src/utils/spriteLoader.ts` carrega/pré-carrega sprites e imagens.

## Áudio e backend

- `src/audio/soundEngine.ts` controla efeitos, música, mute e sons de ambiente.
- `src/audio/voiceEngine.ts` decide a ordem dos MP3s empacotados, IndexedDB, TTS remoto selecionado e voz local.
- `src/audio/generatedVoiceManifest.json` guarda os metadados das falas gravadas; `generatedVoiceManifest.ts` é derivado automaticamente pelos scripts de empacotamento FreeTTS e ElevenLabs.
- `public/voice-assets/` contém MP3s com nomes hash. Não renomeie manualmente: os caminhos são vinculados ao manifesto.
- `server.ts` é o backend Express/WebSocket: API de voz, caches, integração opcional ElevenLabs/TTS.ai/FreeTTS e conversa Gemini Live. Segredos são exclusivamente de servidor.

## Assets e entrega

- `src/assets/images/` e `public/assets/aistudio/` contêm imagens e sprites usados no jogo.
- `make_single.py` transforma o build Vite em um HTML autocontido e embute assets públicos/referenciados.
- `scripts/generate_freetts_pack.mjs` e `scripts/generate_elevenlabs_pack.mjs` geram MP3s a partir de falas fixas do roteiro, preservam clipes existentes e param em HTTP 429. O gerador ElevenLabs aceita voz customizada ou fallback stock; o lote atual adicionou 61 clipes (57 Beti/Laura e 4 Ranger/Sarah), elevando o manifesto a 145 entradas e preservando os 50 clipes legados.
- `scripts/create_elevenlabs_voices.mjs` gerencia a criação dos três perfis ficcionais personalizados; `src/audio/elevenLabsVoiceConfig.json` guarda IDs de voz/modelo, nunca a chave. Beti usa Laura como fallback stock separado do perfil customizado ainda vazio; Ranger usa Sarah para manter timbres distintos. Voice Design retornou `403 feature_not_available` no plano Free; apenas Gato e Goblin continuam sem clipes ElevenLabs. O request ID e os próximos passos estão em `docs/ELEVENLABS_INTEGRATION.md`.
- `docs/ELEVENLABS_INTEGRATION.md` explica segurança, cotas e requisitos para publicar o backend com TTS dinâmico.
- `scripts/package_release.py` copia o HTML pronto e empacota o projeto sem `.env`, cache local, dependências ou `dist`.
- `docs/voice-dialogues.md` é o roteiro de referência das falas; placeholders não são falas fixas.

## Interfaces que merecem cuidado

- `DialogueLine` conecta dados de fala às telas; preservar `speaker`, `mood`, `text` e `npcId`.
- `voiceEngine.speakLine(text, speaker, mood, npcId)` é chamado pelo diálogo visual. A chave do manifesto depende de personagem, humor e texto exato normalizado com `trim()`.
- `NpcDef.lines` e `alternateLines` ligam NPCs às missões; `questHandlerId` direciona interações especiais.
- `ForestRpg` recebe callbacks de fase/HUD do `App`; preserve `onReachCinematic`, `onExitToTitle` e `onHudStepChange` ao reorganizar componentes.

## Como adicionar ou retirar uma feature

Para uma feature pequena, altere o componente/dado dono e preserve o contrato público. Para uma feature nova com lógica própria, crie `src/features/<nome>/` e separe, conforme necessário, tipos, regras puras e UI; faça o componente central apenas fornecer contexto e conectar callbacks. Antes de remover, busque a feature pelo identificador, função, rótulo da UI e asset, e confirme referências em `App.tsx`, `ForestRpg.tsx`, tipos e dados. Apague apenas o alvo pedido e valide que os outros caminhos continuam disponíveis.
