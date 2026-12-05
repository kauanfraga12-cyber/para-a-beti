# Guia de atualização por IA

## Começar com o contexto certo

1. Leia `AGENTS.md`, `docs/FEATURE_MAP.md`, `README_ATUALIZACAO.md` e a seção relevante de `docs/voice-dialogues.md`.
2. Localize o comportamento pedido com `rg -n "termo ou identificador" src server.ts`. Leia o dono e os pontos que o chamam antes de editar.
3. Resuma para si o contrato atual, os arquivos que realmente precisam mudar e os comportamentos vizinhos que devem permanecer. Não reconstrua o jogo nem reescreva `ForestRpg.tsx` para uma mudança localizada.

## Implementar mudanças pequenas e isoladas

- Para uma alteração de diálogo, confira o texto, personagem e humor em `ForestRpg.tsx` ou `villageData.ts`; não duplique a mesma regra em UI e dados.
- Para mundo/NPC/casas, preserve os tipos e dados compartilhados em `src/types/game.ts` e `src/world/villageData.ts`; mantenha movimento, colisão, interação e progressão existentes.
- Para áudio, conserve o contrato de `DialogueLine` e a ordem de fallback em `voiceEngine.ts`. Beti e Ranger usam a chave v7 no runtime para não reutilizar áudio antigo; mantenha os fallbacks de clipes v6/v5. Atualize áudio/manifesto apenas com autorização para consumir cota; não edite `generatedVoiceManifest.ts` manualmente.
- Para feature complexa nova, crie um módulo em `src/features/<nome>/` com regras tipadas e mantenha a integração em `ForestRpg.tsx` ou `App.tsx` pequena. Evite estado global novo e imports circulares.
- Para remover uma função autorizada, localize todas as chamadas, handlers, listeners, campos de estado, tipos, dados e assets relacionados; retire somente o conjunto pertencente àquela função.

## Validar e empacotar

1. Para verificar TypeScript, regressões sociais e narrativas (horários, relações, rotas, lembranças e variantes do final), validação do save (schema, dados inválidos e round-trip) e o build de produção sem gastar cotas, rode `npm run check:update`.
2. Se a mudança requer o HTML single-file, rode `python3 make_single.py` depois do build.
3. Para atualizar os downloads, rode `npm run package:release`. O empacotador exclui `.env`, `.cache`, `node_modules`, `dist` e artefatos de preview.
4. Confira o diff quando houver Git; sem metadados Git, revise diretamente os arquivos tocados. Audite a lista de arquivos incluídos no ZIP. Não copie credenciais para frontend, README, HTML, MP3, logs ou arquivos de exemplo.

Geração de voz é uma etapa opcional e separada. `npm run voice:generate` consome cota FreeTTS; `npm run voice:eleven:setup -- --create` cria perfis personalizados e consome prévias; `npm run voice:eleven:generate` sintetiza falas fixas ausentes para personagens com voz customizada ou fallback stock configurado, deixando os demais pendentes. O fallback stock da Beti (Laura) fica em `stockFallbackVoiceIds.beti` e não marca o perfil personalizado como criado; Ranger usa Sarah separadamente. Só rode o provedor que o usuário autorizou naquele momento. Os geradores consultam limites, preservam clipes existentes e param em HTTP 429; não repita automaticamente uma síntese incerta. Para cenas offline, reconstrua o build e o HTML depois de atualizar o manifesto.

## Limites conhecidos na entrega de voz

O manifesto pode conter clipes FreeTTS e ElevenLabs: preserve os existentes e não invente a assinatura FreeTTS em clipes de outro provedor. O HTML single-file empacota apenas falas fixas; para falas dinâmicas em produção, hospede o backend junto e configure `ELEVENLABS_API_KEY` no gerenciador de segredos do host. A publicação estática sem backend mantém os clipes empacotados, mas usa `SpeechSynthesis` nas falas dinâmicas não gravadas.

## Relato da alteração

Ao entregar uma mudança, diga o que mudou, liste os arquivos/áreas afetados, informe `npm run check:update` e/ou reconstrução concluídos e destaque limitações restantes. Não diga que uma feature foi removida ou que todas as vozes estão cobertas sem conferir isso no código e no manifesto.
