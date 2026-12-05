# Integração ElevenLabs — Para a Beti

## Arquitetura e segurança

`ELEVENLABS_API_KEY` é lida exclusivamente pelo servidor. A autenticação oficial usa o cabeçalho `xi-api-key`; não colocar a chave em variáveis `VITE_*`, bundles, HTML single-file, ZIP, logs ou arquivos de configuração distribuídos. O endpoint `/api/tts` mantém cache de servidor e fallback para os provedores já existentes. A versão single-file toca clipes empacotados sem conexão; síntese nova de falas dinâmicas requer o backend na mesma origem e a chave configurada como segredo no host de produção.

Antes de síntese em lote, consultar `/v1/user/subscription` e limitar o lote ao saldo incluído, sem overage. Beti e Ranger usam o namespace `natural-ptbr-v7` no TTS ao vivo e nos clipes recentes para evitar reutilizar áudio antigo; o cliente e o servidor ainda aceitam clipes/cache v6 e v5 como fallback. Os clipes existentes não são sobrescritos pelo empacotador ElevenLabs.

## Modelos e perfis

O perfil confirmado para a conta foi Free, com limite mensal de 10.000 caracteres e 3 slots de voz personalizada; a consulta atualizada ao fim do último lote reportou 7.023 caracteres usados. Os perfis customizados reservados para Beti, Gato da Pedra e Goblin do Beco ainda estão vazios. O usuário escolheu Laura, uma voz stock, para Beti; o ID é guardado em `stockFallbackVoiceIds.beti` para não marcar o campo de perfil customizado como criado. Ranger usa a voz stock Sarah separadamente. NPCs restantes mantêm IDs distintos, sem clonagem de pessoas reais.

O Eleven v4 foi confirmado via `GET /v1/models` como modelo habilitado para TTS na conta e é a opção padrão para síntese expressiva. Vozes personalizadas criadas com Voice Design v3 usam o modelo compatível informado pela resposta da API; a configuração pode escolher `eleven_v3` caso a voz não ofereça suporte a v4. `language_code` enviado para o endpoint é `pt`. Tags de atuação são prefixos reconhecidos pelo modelo e a chave do manifesto continua baseada no texto original do jogo.

## Estado do Voice Design

O onboarding oficial `npx -y @elevenlabs/cli@latest onboard init` detectou uma chave ativa no ambiente de shell. `server.ts` carrega `.env` por `dotenv/config` e lê `process.env.ELEVENLABS_API_KEY`; não foi instalado SDK, pois o backend já usa REST. A chave cuja tela havia sido inspecionada antes era outra, então os estados de escopo/IP vistos naquela tela não podem ser atribuídos à chave do shell. Na tela da chave real, a busca confirmou o rótulo **Geração de Voz**, mas não foi possível ler seu estado nem o controle IP; o formulário foi fechado sem salvar qualquer alteração.

Uma simulação local, sem criar vozes, consultou a chave de `ELEVENLABS_API_KEY` ativa no shell e confirmou o plano Free, 10.000 caracteres disponíveis e 3 slots livres. O estado coincidiu com a consulta de leitura feita pelo conector da sessão, embora isso não prove que as duas chaves sejam literalmente iguais. A simulação reservava 7.022 caracteres para falas fixas e estimava até 1.569 caracteres de prévias. `onboard check --written --env-path .env` reconheceu a chave, e o teste curto aprovado pelo usuário retornou HTTP 200; o MP3 de teste ficou apenas em `/tmp` e não entrou no projeto.

Uma única tentativa autorizada de Voice Design para Beti retornou HTTP 403 `authorization_error`, código `feature_not_available`, request ID `ebb2e6e4d9d5e5bb7a79d2805aea3acc`. A documentação oficial define esse código como recurso indisponível no plano atual; como a conta é Free, esse é o diagnóstico indicado pela API. Não atribuir a falha a scope/IP, pois esses estados não foram confirmados para a chave do shell. Nenhum perfil foi criado; o script removeu o marcador de operação em andamento e não repetiu a chamada. Para prosseguir, será necessário usar uma conta/plano que disponibilize Voice Design ou consultar o suporte ElevenLabs com o request ID.

Os perfis customizados de Beti, Gato da Pedra e Goblin continuam vazios em `elevenLabsVoiceConfig.json`; não os substitua por IDs padrão, pois isso faria o script de criação tratá-los como concluídos. O fallback stock Laura da Beti é configurado separadamente, enquanto Ranger usa Sarah; esses timbres são distintos. O gerador de pacote considera perfis customizados ou fallback stock. Assim, apenas Gato e Goblin continuam sem clipes ElevenLabs e pendentes até Voice Design estar disponível.

O lote anterior havia ampliado o manifesto de 50 para 84 entradas. A geração autorizada mais recente adicionou 61 clipes: 57 da Beti com Laura e 4 da Ranger com Sarah. O manifesto atual contém 145 entradas, sendo 50 clipes legados e 95 ElevenLabs; os clipes anteriores foram preservados. O lote estimou 5.823 caracteres incluindo tags de emoção; no início, a assinatura reportou 7.807 disponíveis, e o orçamento local reservado foi 7.307. A execução terminou sem overage. Ao final, a API reportou 7.023/10.000 caracteres usados; como esse total não corresponde exatamente à estimativa local somada ao contador anterior, trate o número como a leitura reportada pela assinatura, não como consumo exato deste lote.

Após as mudanças de integração, um POST curto de Beti para `/api/tts` retornou HTTP 200 com `audio/mpeg`; o arquivo temporário decodificou com duração positiva via `ffprobe` e foi removido, sem entrar no projeto ou no pacote.

## Fontes oficiais

- Autenticação e segredo `xi-api-key`: [API Authentication](https://elevenlabs.io/docs/api-reference/authentication).
- Permissão `voice_generation` nos endpoints de Voice Design e código `missing_permissions`: [Changelog de 17 de novembro de 2026](https://elevenlabs.io/docs/changelog/2026/11/17).
- Restrição de IP e allowlist de API key: [API Authentication](https://elevenlabs.io/docs/api-reference/authentication) e [Update API key](https://elevenlabs.io/docs/api-reference/service-accounts/api-keys/update).
- Listagem dos escopos e allowlist de chaves de service account, caso a conta disponibilize esse endpoint: [Get API keys](https://elevenlabs.io/docs/api-reference/service-accounts/api-keys/list).
- Descoberta de service accounts no workspace: [Get service accounts](https://elevenlabs.io/docs/api-reference/service-accounts/list).
- Síntese e parâmetros do endpoint: [Create speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).
- Voice Design e IDs de prévia: [Design a voice](https://elevenlabs.io/docs/api-reference/text-to-voice/design).
- Persistir uma prévia como voz da conta: [Create a voice](https://elevenlabs.io/docs/api-reference/text-to-voice/create).
- Saldo, limite, overage e slots: [Get user subscription](https://elevenlabs.io/docs/api-reference/user/subscription/get).
- Tipos de erro, incluindo HTTP 403 de autorização: [API errors](https://elevenlabs.io/docs/eleven-api/resources/errors).
- Idiomas e diferenças de modelos: [Models](https://elevenlabs.io/docs/overview/models).
- Direção de emoção, tags, ritmo e recomendações de TTS: [Best practices](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices).

Para a síntese expressiva, a documentação oficial de Eleven v4 recomenda tags de atuação por frase e pontuação natural; exemplos documentados incluem `[worried]`, `[whispers]`, `[excited]`, `[curious]`, `[sarcastic]`, `[crying]` e `[laughs]`. Eleven v4 não usa pausas SSML; prefira reticências, travessões e tags. As tags podem variar por voz, então as falas devem ser ouvidas antes de produção. Fonte: [Eleven v4](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4) e [Emotional TTS com Eleven v4](https://elevenlabs.io/blog/emotional-text-to-speech-with-eleven-v4).

## Publicação

Para o jogo publicado funcionar com áudio de falas fixas, refazer `npm run check:update`, `python3 make_single.py` e `npm run package:release` depois de atualizar o manifesto. Para TTS remoto de linhas dinâmicas, publicar o servidor `server.ts` junto com o frontend e configurar `ELEVENLABS_API_KEY` no gerenciador secreto do host. Uma publicação somente estática não tem como acessar a chave nem gerar fala nova; nesse caso, as falas empacotadas continuam funcionando offline e textos dinâmicos usam o fallback local do navegador.
