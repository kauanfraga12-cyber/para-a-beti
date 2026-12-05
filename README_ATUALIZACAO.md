# Para a Beti — atualização da vila e interiores

Esta entrega preserva o projeto React/Vite original, a direção de arte e a aparência da Beti.

## Interiores funcionais

- Cada casa agora tem duas áreas conectadas: quarto/banho e cozinha; uma porta interna no topo do cômodo alterna entre elas, enquanto o tapete sul continua sendo a saída para a vila.
- Os layouts anteriores de sala única foram substituídos por móveis funcionais e pela referência de sprites enviada pelo usuário (`src/assets/images/house_interior_reference_atlas.jpg`). Os recortes são carregados no atlas e incorporados também na versão single-file.
- Na cozinha, Beti pode cozinhar e comer; no quarto, pode tomar banho e descansar. Cada ação muda o progresso da casa, inicia uma animação visual curta e revela falas/fragmentos de história.
- O enigma doméstico combina fogo, água e descanso: cozinhar, comer, tomar banho e então deitar libera uma nota ligada ao carinho de Kyo por Beti. A pista dialoga com as falas e relíquias existentes.
- Cada casa mantém uma assinatura visual derivada de seu tema. Colisões, saída, movimento, relíquias e missões externas continuam preservados.

## Rotinas sociais e circulação

- Os 13 NPCs agora seguem quatro fases diárias (dia de jogo com 180 segundos), combinando seus pontos de patrulha existentes com destinos de encontro próprios e paradas de descanso. A rota é calculada ao mudar o destino, evita obstáculos por A* e tenta se recuperar com cooldown se o NPC não conseguir avançar.
- Conversar com cada personagem uma vez por dia soma afinidade; concluir uma missão também fortalece o vínculo com quem a ofereceu. O diário mostra a atividade e o destino previstos de cada personagem na fase atual, além de até cinco corações e uma barra individual de afinidade. Relógio, afinidade, conversas diárias e missões que já concederam vínculo são preservados no save.
- A Praça da Névoa recebeu uma clareira de pedra e foram conectados o caminho da fogueira e a entrada do píer. Casas, portas e âncoras de missão não foram deslocadas.
- O relógio social pausa em interiores, diálogos e painéis. A nova rotina não modifica os diálogos, a ordem de voz ou os MP3s existentes.

## Jornada adaptativa e final do capítulo

- Depois de reunir as três relíquias, Beti precisa encontrar duas das três lembranças ambientais da vila antes de ativar o altar. O objetivo e a bússola indicam o próximo ponto; o terceiro eco é opcional, mas pode mudar a revelação.
- A cinemática agora considera missões concluídas, afinidade, casas visitadas, rituais domésticos e ecos encontrados. Esses dados definem o tom da revelação, a lembrança principal, a voz de maior vínculo e o texto dos pós-créditos; o gancho de terror permanece.
- A sequência final foi ampliada para dar espaço às lembranças e vínculos acumulados. O perfil do final continua derivado dos dados efetivos da campanha, em vez de armazenar um final separado.

## Salvamento entre sessões

- A campanha é gravada no `localStorage` deste navegador em formato JSON versionado (`src/features/save-system/saveSystem.ts`). O autosave roda a cada cinco segundos, ao fechar/recarregar a página e nos checkpoints de estado já usados pelas interações.
- O save preserva posição/mapa/casa/quarto, relíquias, peixes, missões e seus itens, recursos coletados, casas visitadas, rituais domésticos, ecos, estado do altar/monstro e escolhas de relações sociais. Ao retomar, diálogos, minijogos e animações transitórias não são reabertos.
- A tela de título oferece **Continuar Jornada** e **Nova Jornada** quando há progresso válido. Nova jornada pede confirmação antes de apagar um save válido ou inválido; cancelar mantém o progresso existente.
- Dados carregados são validados contra versão do esquema, ids canônicos e limites. Dados incompatíveis/corrompidos são ignorados, sem execução de conteúdo do JSON, e não são aplicados parcialmente.
- O armazenamento é local ao navegador e à origem: não há sincronização automática entre dispositivos, navegadores ou cópias do HTML. Limpar os dados do site pode apagar a campanha; faça backup do perfil do navegador para preservá-la. Em `file://`, suporte e escopo de armazenamento variam entre navegadores.

## Voz e robustez

- **Conversa Gemini Live:** abra o jogo React/Vite com o servidor ativo e use o botão “Voz ao Vivo”; escolha Beti, Gato da Pedra ou Goblin. O modo aceita texto e microfone, responde com áudio em tempo real e pausa a narração roteirizada enquanto a janela está aberta. É necessária permissão de microfone para falar por voz.
- A chave `GEMINI_API_KEY` fica somente no `.env` local do servidor (ignorado pelo controle de versão e pelos pacotes). O teste de ponta a ponta confirmou resposta transcrita, áudio e conclusão de turno. O servidor envia o sinal de pronto somente após configurar o listener WebSocket, para não perder a primeira mensagem.
- Conversa ao vivo é um modo interativo separado. Para as falas roteirizadas, o motor toca clipes empacotados primeiro e pede `/api/tts` para falas não gravadas quando o jogo está online. O HTML aberto por `file://` não consegue usar o servidor nem o Gemini Live.
- O servidor prioriza ElevenLabs para TTS, depois tenta TTS.ai, FreeTTS e Gemini conforme as chaves configuradas. O usuário escolheu Laura como voz stock da Beti; esse ID fica em `stockFallbackVoiceIds.beti`, separado dos perfis customizados ainda pendentes. Ranger usa Sarah para manter timbres distintos. Voice Design retornou `403 feature_not_available` na conta Free; `voices.beti`, `voices.cat` e `voices.goblin` continuam vazios, sem perfil customizado criado. Gato e Goblin ainda aguardam Voice Design para clipes ElevenLabs. Os novos clipes da Beti/Ranger e o TTS dinâmico usam o namespace v7; o cliente/servidor mantêm fallback para caches antigos. Cada fala remota concluída fica em cache no servidor e no navegador, evitando nova geração do mesmo texto/humor/personagem. O request ID está em `docs/ELEVENLABS_INTEGRATION.md`.
- Configure `ELEVENLABS_API_KEY`, `TTS_AI_API_KEY`, `FREETTS_API_KEY` e `GEMINI_API_KEY` apenas como segredos no backend/host. As chaves compartilhadas no chat foram omitidas dos arquivos: revogue e substitua quaisquer chaves expostas. Nunca coloque credenciais no frontend, HTML, ZIP ou repositório.
- Para FreeTTS, configure `FREETTS_API_KEY` no `.env` local do servidor ou no gerenciador de segredos do host. O backend envia a chave somente no cabeçalho `x-api-key`; ela nunca vai ao navegador.
- A API oficial FreeTTS documenta no plano grátis até 5.000 caracteres por geração, 5.000 por dia e 15.000 por mês. A rota REST pode ser usada como fallback, mas isso não elimina cotas nem garante que o provedor esteja sempre disponível. Se todos os provedores remotos falharem, o cliente usa a síntese local.
- O cache IndexedDB e o cache de servidor são consultados antes de qualquer geração. Falas já sintetizadas podem ser repetidas sem nova chamada à API; novas frases ainda consomem os limites do provedor. A API TTS.ai informa que mantém o texto e o áudio gerado associados ao job por um período que depende do plano.
- Sem cache ou clipe empacotado, falas curtas podem pedir síntese remota no backend. Erro, falta de rede, cota esgotada ou `file://` acionam `SpeechSynthesis` local como fallback; as chaves permanecem fora do cliente.
- O HTML single-file aberto via `file://` toca MP3s empacotados offline e usa `SpeechSynthesis` para falas dinâmicas não gravadas. Uma publicação estática funciona para os clipes empacotados; para sintetizar falas dinâmicas na versão publicada, hospede também `server.ts` na mesma origem e configure `ELEVENLABS_API_KEY` como segredo do host.

### Clipes MP3 empacotados

- `npm run voice:generate` empacota falas fixas com FreeTTS. `npm run voice:eleven:setup -- --create` tenta criar as três vozes personalizadas; `npm run voice:eleven:generate` sintetiza falas fixas ausentes para personagens com perfil customizado ou fallback stock configurado. O último lote adicionou 61 clipes (57 da Beti/Laura e 4 da Ranger/Sarah), preservando os anteriores; o manifesto atual tem 145 entradas (50 legadas e 95 ElevenLabs). Os geradores atualizam `generatedVoiceManifest.json` e `generatedVoiceManifest.ts` e salvam novos MP3s em `public/voice-assets/`.
- O gerador FreeTTS mantém teto local de 4.700 caracteres por dia, com intervalo mínimo de 6,2 segundos entre pedidos. O gerador ElevenLabs limita cada execução ao saldo incluído menos a reserva local de 500 caracteres; este lote terminou sem overage. Ambos pulam clipes existentes; em HTTP 429, a geração ElevenLabs para imediatamente, e falhas incertas não são repetidas automaticamente.
- Clipes incluídos no manifesto são reproduzidos antes de qualquer chamada remota, funcionam offline e são embutidos no single-file por `python3 make_single.py`. Linhas com placeholders não são pré-gravadas; quando não estão em cache, dependem do backend na versão hospedada.
- O gerador lê `FREETTS_API_KEY` do `.env` local. Não compartilhe esse arquivo nem o inclua no HTML ou ZIP.
- Em amostra real da API REST, o MP3 adicionou “Generated with freetts.org” ao final da fala; os clipes deste pacote preservam essa assinatura. As páginas oficiais divergem sobre licença comercial, então confirme os termos atuais do plano/API antes de um lançamento comercial.

## Executar e reconstruir

Para abrir imediatamente, use `para-a-beti-original.html` no navegador. Para editar o projeto, consulte `AGENTS.md`, `docs/FEATURE_MAP.md` e `docs/AI_UPDATE_GUIDE.md` antes de iniciar. Esses arquivos explicam onde cada sistema mora e como modificar ou remover uma feature sem reescrever o jogo.

Para iniciar o projeto:

```bash
npm install --legacy-peer-deps
npm run dev
```

Para validar alterações de código sem consumir cota de voz:

```bash
npm run check:update
```

`npm run check:update` executa lint de TypeScript, regressões sociais (`check:social`), progressão narrativa (`check:story`), validação de serialização/recuperação (`check:save`) e build de produção. Se a alteração exigir novos MP3s e o usuário tiver autorizado a síntese, use apenas o gerador do provedor autorizado e configure a respectiva chave no ambiente local do servidor. Para reconstruir e empacotar o HTML:

```bash
npm run check:update
python3 make_single.py
npm run package:release
```

O empacotador copia o HTML para a pasta acima do projeto e reconstrói o ZIP, excluindo `.env`, `.cache`, `node_modules`, `dist` e artefatos de preview.
