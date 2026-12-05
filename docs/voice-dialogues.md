# Roteiro de vozes — Para a Beti

Documento preparado a partir dos arquivos atuais do jogo. Reúne falas de diálogo, respostas condicionais, pensamentos/inspeções, enigmas das casas, falas curtas de ambiente e balões de proximidade, organizados por personagem. O código contém **falas com áudio** e também muitos balões apenas visuais; cada seção informa a diferença.

## Como usar este roteiro

- Cada fala indica humor e referência de origem. `{{...}}` marca valor dinâmico que o jogo preenche (quantidade, nome, progresso etc.); não é parte literal da fala. Quando houver `variante`, cada alternativa corresponde a um estado/condição do jogo.
- Os nomes Gemini e estilos abaixo são os presets atualmente no servidor. No TTS.ai, o código usa `pf_dora` para personagens mapeados como femininos e `pm_alex` para os demais — não há uma voz distinta exclusiva por personagem nesse provedor.
- Ritmo/pitch são parâmetros relativos do fallback `SpeechSynthesis` do navegador (1.0 é o valor padrão); não são gravações nem instruções de atuação do Gemini Live. Para as gravações MP3, siga o perfil e o humor da fala.
- Para sincronizar áudio com texto, grave **um MP3 por fala fixa**, agrupado por personagem. Os trechos com placeholders ou alternativas dinâmicas precisam de variantes gravadas; uma única gravação não cobre todas as quantidades/nomes possíveis.

## Legenda de intenção emocional do código

- **normal** — neutra / suave; dica textual do código: “soft, sweet, conversational”.
- **happy** — feliz / sorridente; dica textual do código: “bright, cute, smiling”.
- **angry** — brava, mas caricata e fofa; dica textual do código: “cute, mock-angry, dramatic”.
- **scared** — assustada, mais aguda e soprosa; dica textual do código: “higher, breathy, startled”.
- **blush** — corada, tímida e hesitante; dica textual do código: “shy, sweet, hesitating”.
- **wink** — piscadela, leve e provocadora; dica textual do código: “playful, light, teasing”.
- **playful** — brincalhona, viva e provocadora; dica textual do código: “lively, cute, teasing”.
- **curious** — curiosa, leve, com final ascendente; dica textual do código: “curious, light, rising”.
- **sad** — triste, terna, chorosa e mais lenta; dica textual do código: “tender, tearful, slower”.
- **determined** — determinada, focada e resoluta; dica textual do código: “focused, bright, resolute”.

No fallback local, o código soma ritmo/pitch nesta ordem: normal `+0 / +0`; happy `+0.03 / +0.04`; angry `+0.02 / −0.01`; scared `+0.09 / +0.10`; blush `−0.04 / +0.05`; wink `+0.03 / +0.03`; playful `+0.06 / +0.04`; curious `+0.02 / +0.06`; sad `−0.07 / −0.08`; determined `−0.02 / −0.02` (ritmo / pitch).

## Beti — `beti`

- **Voz/preset Gemini:** `Leda`; estilo-base: “light, high-pitched, sweet, youthful”.
- **Fallback do navegador:** ritmo `0.91`, pitch `1.28`; voz TTS.ai no servidor: `pf_dora`.
- **Instrução Gemini Live:** português brasileiro; timbre feminino muito leve, fino, fofo e agudo; doce e emotiva, com pausas naturais. Assustada: mais aérea e trêmula; brava: dramática e fofa; corada: tímida e hesitante; triste: delicadamente chorosa. Conversa próxima e espontânea, com brincadeiras sobre Kyo e sobre estar dentro do jogo; resposta curta.

1. **[curious]** Onde é que eu tô...? Uma vila na névoa ligada por uma ponte à enorme Vila Pelicano!
   - Origem: `src/components/ForestRpg.tsx:793`
2. **[angry]** Kyo!! Se você me jogou aqui sem instruções, eu vou te dar uma bronca enorme! (Dica: segure Shift para correr!)
   - Origem: `src/components/ForestRpg.tsx:798`
3. **[determined]** Vou conversar com os moradores, entrar nas casas e explorar a praça, o ferreiro, o museu e o Lago Sereno em Vila Pelicano!
   - Origem: `src/components/ForestRpg.tsx:803`
4. **[scared]** Ufa... a criatura recuou para dentro do arco e deixou aquela caixa brilhando!
   - Origem: `src/components/ForestRpg.tsx:840`
5. **[blush]** .... sera que o kyo ta.. GOSTANDO DE MIM??? ..
   - Origem: `src/components/ForestRpg.tsx:845`
6. **[blush]** {h.riddle} Você pegou: {h.itemLabel}!
   - Origem: `src/components/ForestRpg.tsx:951`
7. **[emoção dinâmica (expressão do código: `total === 3 ? 'determined' : 'curious`) — variante: `total === 3`]** Já tenho os três itens antigos! Agora só falta subir pelo beco esquerdo até o altar no arco de pedra ao norte...
   - Origem: `src/components/ForestRpg.tsx:956`
8. **[emoção dinâmica (expressão do código: `total === 3 ? 'determined' : 'curious`) — variante: `NÃO (total === 3)`]** Faltam {3 - total} relíquias. Melhor continuar procurando nas outras casas da vila.
   - Origem: `src/components/ForestRpg.tsx:956`
9. **[curious]** A água morna ondula sem ninguém tocar. Sob a espuma, três riscos formam uma sequência: fogo, água, descanso. “É uma senha... ou o jeito mais dramático de me mandar tomar banho.”
   - Origem: `src/components/ForestRpg.tsx:988`
10. **[emoção dinâmica (expressão do código: `h.theme === 'mirrors' ? 'scared' : 'curious`) — variante: `h.item && s.inventory[h.item]`]** Já peguei {h.itemLabel}. {h.riddle}
   - Origem: `src/components/ForestRpg.tsx:997`
11. **[emoção dinâmica (expressão do código: `h.theme === 'mirrors' ? 'scared' : 'curious`) — variante: `NÃO (h.item && s.inventory[h.item])`]** {{h.riddle}}
   - Origem: `src/components/ForestRpg.tsx:997`
12. **[determined]** Achei o Martelo de Forja caído perto do Pavilhão do Chá! Vou devolver para o Ferreiro Anão lá na Vila da Névoa.
   - Origem: `src/components/ForestRpg.tsx:1025`
13. **[curious]** Eca... isso é um calção roxo com bordado dourado atrás do Trailer da Pam?! Só pode ser do Prefeito Lewis!
   - Origem: `src/components/ForestRpg.tsx:1046`
14. **[curious]** Encontrei um Fóssil Antigo preservado entre as pedras do Cemitério! O Curador Gunther no Museu vai adorar!
   - Origem: `src/components/ForestRpg.tsx:1067`
15. **[sad]** O altar sob o arco de pedra tem três encaixes vazios... ainda preciso encontrar todas as relíquias ({count}/3).
   - Origem: `src/components/ForestRpg.tsx:1138`
16. **[scared]** Coloquei o Papel, o Sino e o Graveto no altar... Espere— o chão de pedra está tremendo!!
   - Origem: `src/components/ForestRpg.tsx:1158`
17. **[scared]** TEM ALGO SAINDO DO TÚNEL ESCURO! Preciso me esconder naquele arbusto do beco à esquerda AGORA!
   - Origem: `src/components/ForestRpg.tsx:1163`
18. **[blush]** Não foi nada demais... Agora cumpre sua parte do trato!
   - Origem: `src/components/ForestRpg.tsx:1247`
19. **[wink]** Uau! A minha lanterna e todos os lampiões das duas vilas ficaram bem mais fortes e quentes!
   - Origem: `src/components/ForestRpg.tsx:1314`
20. **[playful]** Hehe, eu avisei que eu era boa nisso!
   - Origem: `src/components/ForestRpg.tsx:1374`
21. **[determined]** Hmph! Com ou sem escudo, nada nessa vila me assusta... muito!
   - Origem: `src/components/ForestRpg.tsx:1435`
22. **[playful]** Hihihi, não se preocupe, senhor Prefeito... meu segredo custa só uma medalha brilhante!
   - Origem: `src/components/ForestRpg.tsx:1652`
23. **[blush]** Fofo... quer dizer, obrigada pela bênção, gato esquisito!
   - Origem: `src/components/ForestRpg.tsx:1848`
24. **[curious]** Um arbusto gigante bem no beco esquerdo... Dá perfeitamente para alguém pequena como eu sumir aqui dentro!
   - Origem: `src/components/ForestRpg.tsx:1899`
25. **[blush]** Espera... o Kyo fez esse esconderijo pensando na minha altura?! Ei!! Eu nem sou tão baixinha assim!!
   - Origem: `src/components/ForestRpg.tsx:1904`
26. **[scared]** AAAH!! UM GATO FALANDO EM CIMA DA PEDRA?! Meu coração quase saiu pela boca!!
   - Origem: `src/components/ForestRpg.tsx:2570`
27. **[scared]** AAAH! Ela quase me pegou!! Preciso ficar escondida dentro do arbusto do beco até ela ir embora!
   - Origem: `src/components/ForestRpg.tsx:2631`
28. **[curious]** Um poço de pedra coberto de musgo... A água lá embaixo está escura igual um espelho.
   - Origem: `src/world/betiThoughts.ts:219`
29. **[scared]** Ué... por um segundo achei ter visto dois olhinhos brilhando no fundo?! Kyo, para com essas brincadeiras!!
   - Origem: `src/world/betiThoughts.ts:224`
30. **[playful]** Esse poço perto da Cabana da Pam parece bem mais limpinho do que o da Vila da Névoa!
   - Origem: `src/world/betiThoughts.ts:234`
31. **[blush]** Se eu pedir bem baixinho para o Kyo aparecer logo... será que funciona? Ah, esquece o que eu disse!!
   - Origem: `src/world/betiThoughts.ts:239`
32. **[happy]** Ai, que alívio sentir esse calorzinho no meio da chuva fria! A panela de ferro ainda tá até morna.
   - Origem: `src/world/betiThoughts.ts:250`
33. **[curious]** Quem será que acendeu essa fogueira antes de eu chegar? Será que alguém esteve esperando por mim?
   - Origem: `src/world/betiThoughts.ts:255`
34. **[normal]** As brasas estalam tão gostoso aqui... Quase dá vontade de ficar só olhando pro fogo.
   - Origem: `src/world/betiThoughts.ts:262`
35. **[wink]** Ei, Kyo! Se tiver marshmallow aí nos bastidores do jogo, pode ir mandando!
   - Origem: `src/world/betiThoughts.ts:267`
36. **[curious]** Um totem entalhado à mão com runas roxas brilhantes... Dá um arrepio só de chegar perto.
   - Origem: `src/world/betiThoughts.ts:277`
37. **[emoção dinâmica (expressão do código: `ctxInfo.relicCount === 3 ? 'determined' : 'blush`) — variante: `ctxInfo.relicCount === 3`]** As runas estão vibrando junto com as três relíquias na minha bolsa! Acho que falta pouco...
   - Origem: `src/world/betiThoughts.ts:282`
38. **[emoção dinâmica (expressão do código: `ctxInfo.relicCount === 3 ? 'determined' : 'blush`) — variante: `NÃO (ctxInfo.relicCount === 3)`]** Kyo colocou símbolos misteriosos até nas árvores! Ele deve achar que eu sou alguma detetive corajosa... hmph, e sou mesmo!
   - Origem: `src/world/betiThoughts.ts:282`
39. **[curious]** Um baú de ferro antigo preso na lama entre as lápides... Tá trancado com um cadeado enferrujado!
   - Origem: `src/world/betiThoughts.ts:295`
40. **[angry]** Ei!! Não abre?! Kyo, colocar um baú brilhante no cemitério só de enfeite é maldade pura!
   - Origem: `src/world/betiThoughts.ts:300`
41. **[curious]** Uma carroça de madeira com a roda quebrada no meio da lama. Parece que abandonaram tudo com pressa.
   - Origem: `src/world/betiThoughts.ts:344`
42. **[playful]** Se o Kyo fosse o cocheiro, aposto que teria deixado cair todas as maçãs tentando olhar pro mapa!
   - Origem: `src/world/betiThoughts.ts:349`
43. **[curious]** A caixa de correio do Prefeito Lewis está entupida de envelopes... um deles tá até escrito "URGENTE · ROXO".
   - Origem: `src/world/betiThoughts.ts:360`
44. **[playful]** Hihihi... esse prefeito guarda cada segredo estranho!
   - Origem: `src/world/betiThoughts.ts:365`
45. **[curious]** Espiei dentro da caixa de correio... só cartas antigas cheirando a chuva e papel amarelado.
   - Origem: `src/world/betiThoughts.ts:372`
46. **[blush]** Por um segundo achei que ia achar um bilhetinho meu ou do Kyo aqui dentro... b-boba!
   - Origem: `src/world/betiThoughts.ts:377`
47. **[happy]** Ufa, sentar um segundinho nesse banco faz um bem danado pras pernas...
   - Origem: `src/world/betiThoughts.ts:387`
48. **[blush]** Cabe direitinho duas pessoas aqui, né? Quer dizer— só tô conferindo o espaço! Vamos logo!
   - Origem: `src/world/betiThoughts.ts:392`
49. **[curious]** A placa de madeira diz: "{label || 'Caminho da Floresta'}". Pelo menos aqui alguém sabe dar direção!
   - Origem: `src/world/betiThoughts.ts:402`
50. **[wink — variante: `ctxInfo.village === 'Vila da Névoa'`]** Diferente de certas pessoas que me soltam no meio da neblina sem GPS, né, Kyo?!
   - Origem: `src/world/betiThoughts.ts:407`
51. **[wink — variante: `NÃO (ctxInfo.village === 'Vila da Névoa')`]** Vila Pelicano é bem mais organizada! Só falta um quiosque de chocolate quente.
   - Origem: `src/world/betiThoughts.ts:407`
52. **[curious]** Toc, toc! Esses barris de carvalho estão bem pesados... Tem cheiro de maçã fermentada e chuva.
   - Origem: `src/world/betiThoughts.ts:420`
53. **[curious]** Um caixote pregado bem firme. Balancei um pouquinho, mas só fez barulho de madeira oca.
   - Origem: `src/world/betiThoughts.ts:429`
54. **[angry]** Eu NÃO sou garotinha, sou a Beti! E tira esse olhar de quem tá medindo minha altura!
   - Origem: `src/world/villageData.ts:868`
55. **[determined]** Perfeito! Vou dar uma espiada ali dentro agora mesmo.
   - Origem: `src/world/villageData.ts:905`
56. **[curious]** Lótus de Cristal? Se eu pescar uma naquela outra vila, o que eu ganho?
   - Origem: `src/world/villageData.ts:937`
57. **[angry]** OLHA QUEM FALA DE ALTURA, SEU ANÃO!! Mas tudo bem... se eu vir um martelo perdido em Vila Pelicano, eu trago.
   - Origem: `src/world/villageData.ts:975`
58. **[curious]** E o que acontece quando eu colocar as três lá?
   - Origem: `src/world/villageData.ts:1005`
59. **[wink]** Obrigada pela dica, velhinho!
   - Origem: `src/world/villageData.ts:1041`
60. **[scared]** Um goblin escondido no beco?! Esconderijo pra quê?!
   - Origem: `src/world/villageData.ts:1071`
61. **[blush]** Nossa, que vila enorme e cheia de vida! Vou conhecer cada cantinho e falar com todo mundo!
   - Origem: `src/world/villageData.ts:1110`
62. **[curious]** Colheitas frescas? Tipo nabos e morangos espalhados pelos jardins da vila?
   - Origem: `src/world/villageData.ts:1141`
63. **[curious]** Que foi, senhor de bigode? Tá cochichando por quê?
   - Origem: `src/world/villageData.ts:1179`
64. **[determined]** Se eu achar esses 3 minérios brilhando por aí, você forja algo bonito pra mim?
   - Origem: `src/world/villageData.ts:1217`
65. **[curious]** E onde eu acho uma peça digna de museu por aqui?
   - Origem: `src/world/villageData.ts:1255`
66. **[curious]** Quantos tipos de peixe vivem aqui agora?
   - Origem: `src/world/villageData.ts:1292`

### Pensamentos contextuais por área (balões; não narrados em áudio pelo código)

- **[Arrepiada]** Essa névoa perto do arco tá gelada... Kyo, juro que se pular algo daí eu te dou um soco! — `src/world/betiThoughts.ts:24`
- **[Pensativa]** Chuva, lanternas e madeira molhada... Bem a cara do Kyo fazer um lugar assustador mas meio fofo. — `src/world/betiThoughts.ts:33`
- **[Curiosa]** Olha o tamanho dessa ponte de madeira! Será que o Kyo colocou algo legal do outro lado? — `src/world/betiThoughts.ts:42`
- **[Encantada]** Pétalas rosas e vaga-lumes?! Tá bom, Kyo... eu admito, essa vila tem seu charme. — `src/world/betiThoughts.ts:51`
- **[Observadora]** Uma fonte bem no meio da praça... Se eu jogar uma moeda, será que o Kyo realiza um desejo meu? — `src/world/betiThoughts.ts:60`
- **[Tensa]** Um cemitério silencioso no meio da vila... Kyo, você tem um senso de humor bem suspeito! — `src/world/betiThoughts.ts:74`
- **[Calma]** A água do Lago Sereno reflete as lanternas tão bonitinho... Dá até vontade de pescar em paz. — `src/world/betiThoughts.ts:86`
- **[Aconchegante]** Essas abóboras tortinhas na varanda parecem até piscar pra mim... que cheirinho bom de canela! — `src/world/betiThoughts.ts:95`
- **[Nostálgica]** Uma fogueira acesa perto do parquinho... Parece cenário daquelas histórias que o Kyo inventa. — `src/world/betiThoughts.ts:105`
- **[Animada]** Folhas de outono e árvores douradas! Meus laços rosas até combinam com essa paleta. — `src/world/betiThoughts.ts:111`
- **[Exploradora]** Bigorna batendo no ferro e uma capela antiga em ruínas... Essa vila é maior do que parecia! — `src/world/betiThoughts.ts:120`
- **[Curiosa]** Mais uma ponte sobre o rio escuro! Adoro o barulhinho das tábuas nos meus sapatos. — `src/world/betiThoughts.ts:130`

### Enigmas / inspeção das casas (quando o jogo mostra o texto de `h.riddle`)

- **[curious] Cabana 1 — Cabana 1 • Relógio Parado:** Entre os ponteiros gastos pelo tempo, você encontra um pergaminho antigo dobrado com cuidado. — `src/world/villageData.ts:129`
- **[curious] Loja dos Sinos — Loja 2 • Varanda dos Sinos:** Um sino de bronze frio repousa sob o balcão da loja. Ao tocá-lo, um som cristalino ecoa pela névoa. — `src/world/villageData.ts:151`
- **[curious] Forja do Poço — Forja 3 • Poço & Brasa:** Junto às cinzas da forja ao lado do poço, um graveto entalhado com runas ainda guarda um calor suave. — `src/world/villageData.ts:173`
- **[curious] Cabana das Ervas — Cabana 4 • Ervas & Poções:** Apenas ervas secas e frascos escuros... Um bilhete rabiscado diz: "O arbusto denso no beco à esquerda do arco esconde quem fica imóvel." — `src/world/villageData.ts:195`
- **[curious] Biblioteca — Casarão 5 • Biblioteca Úmida:** Páginas rasgadas sussurram: "Três relíquias despertam o altar no arco de pedra ao norte. Quando ele sair, não fique no meio da rua!" — `src/world/villageData.ts:216`
- **[scared] Oficina — Galpão 6 • Oficina dos Espelhos:** Um espelho rachado encostado na parede mostra uma sombra alta atrás de você mesmo com a sala vazia... Que arrepio! — `src/world/villageData.ts:237`
- **[curious] Torre de Vigia — Torre de Vigia • Ponte Oeste:** Do alto da torre de madeira rangente, vê-se a névoa espessa engolindo o rio e uma figura quieta lá longe perto das lápides... — `src/world/villageData.ts:259`
- **[curious] Salão Antigo — Salão Antigo • Vila Pelicano:** Velas derretidas iluminam mesas antigas de carvalho. Um recado diz: "Traga colheitas e peixes ao lago se quiser manter as luzes acesas." — `src/world/villageData.ts:279`
- **[curious] Cabana do Caçador — Cabana do Caçador • Bosque Norte:** Peles penduradas junto à porta balançam no vento frio. Sobre a mesa há uma nota: "O ferreiro anão perdeu seu martelo entre as árvores daqui fora." — `src/world/villageData.ts:300`
- **[curious] Botica do Harvey — Botica do Harvey • Vila Pelicano:** Frascos de tônico escuro e ervas secas repousam na estante empoeirada. O relógio de parede parou faz tempo. — `src/world/villageData.ts:321`
- **[curious] Armazém do Pierre — Armazém do Pierre • Praça Central:** Sacas de sementes e potes empoeirados! Pierre deixou um pedido: "Quem colher 3 colheitas silvestres para a feira da praça ganha Botas de Campo!" — `src/world/villageData.ts:342`
- **[curious] Depósito Leste — Depósito Antigo • Margem Leste:** Caixotes lacrados e prateleiras frias cobertas de teias de aranha... Ninguém entra neste depósito há meses. — `src/world/villageData.ts:363`
- **[curious] Cabana da Pam — Cabana da Pam & Penny:** Livros didáticos da Penny estão empilhados perto de uma vela. Há um bilhete na mesa: "Vi algo roxo caído perto dos arbustos aqui atrás..." — `src/world/villageData.ts:383`
- **[curious] Taberna Estrelar — Taberna Fruta Estrelar:** A lareira crepita fraco enquanto copos vazios reluzem no balcão escuro. Gus deixou uma nota: "Não ande perto do cemitério sem lanterna." — `src/world/villageData.ts:404`
- **[curious] Casa do Prefeito — Casa do Prefeito Lewis:** Um livro de registros antigo da Vila Pelicano e uma vela quase no fim enfeitam a mesa do Prefeito Lewis. — `src/world/villageData.ts:425`
- **[curious] Ferreiro Clint — Ferreiro do Clint • Leste do Rio:** O calor da forja estala forte aqui dentro! Clint precisa de 3 minérios brilhantes para temperar um novo talismã. — `src/world/villageData.ts:446`
- **[curious] Capela Gunther — Capela & Arquivo do Gunther:** Paredes de pedra em ruínas abrigam vitrines antigas! Há um espaço vazio reservado para o Fóssil Antigo do Cemitério. — `src/world/villageData.ts:467`
- **[curious] Casa das Abóboras — 1 Rua do Salgueiro • Casa das Abóboras:** Abóboras tortas iluminam a varanda sombria. Lá dentro, um cheiro leve de canela contrasta com os rangidos da madeira. — `src/world/villageData.ts:487`
- **[curious] Casa da Jodi — 2 Rua do Salgueiro • Jodi & Sam:** Uma janela amarelada brilha tímida na chuva enquanto um relógio quebrado marca sempre a mesma hora. — `src/world/villageData.ts:508`
- **[curious] Casa da Emily — 3 Rua do Salgueiro • Emily & Haley:** Cristais escuros e panos antigos descansam no quarto silencioso. Alguém deixou uma lanterna apagada na mesa. — `src/world/villageData.ts:529`
- **[curious] Cabana do Píer — Cabana do Pescador • Píer do Lago:** Redes úmidas e um diário manchado de chuva: "6 espécies nadam nessas águas escuras — inclusive a Lótus de Cristal." — `src/world/villageData.ts:550`

### Inscrições nas lápides (variantes selecionadas por lápide)

- **[curious] Primeira fala:** “Aqui repousa quem esqueceu a lanterna antes de cruzar a ponte.” Que frase mais macabra! — `src/world/betiThoughts.ts:310`
- **[scared] Segunda fala:** Ainda bem que eu tô segurando a minha bem firme! — `src/world/betiThoughts.ts:310`
- **[curious] Primeira fala:** As letras estão quase apagadas pelo musgo... Só dá pra ler “Sussurros sob as raízes de outono”. — `src/world/betiThoughts.ts:315`
- **[curious] Segunda fala:** Por que todo lugar bonito de jogo indie tem um cemitério escondido no meio? — `src/world/betiThoughts.ts:315`
- **[curious] Primeira fala:** Alguém deixou uma florzinha seca em cima dessa lápide antiga. — `src/world/betiThoughts.ts:320`
- **[sad] Segunda fala:** Mesmo sendo assustador, dá uma sensação meio melancólica e gentil ao mesmo tempo... — `src/world/betiThoughts.ts:320`
- **[curious] Primeira fala:** Tem uns arranhões perto da base dessa pedra... Espero que seja só coisa do Gato da Pedra! — `src/world/betiThoughts.ts:325`
- **[angry] Segunda fala:** Kyo, se aparecer uma mão saindo da terra agora, eu desinstalo esse mapa! — `src/world/betiThoughts.ts:325`
- **[curious] Primeira fala:** Uma lápide antiga inclinada pelo tempo. O musgo cobriu quase o nome inteiro. — `src/world/betiThoughts.ts:331`
- **[scared' as Mood] Segunda fala:** Melhor não ficar encarando por muito tempo... vai que a pedra responde. — `src/world/betiThoughts.ts:331`
- **[scared] Fallback para lápide sem texto próprio, primeira fala:** Uma lápide antiga inclinada pelo tempo. O musgo cobriu quase o nome inteiro.
- **[scared] Fallback para lápide sem texto próprio, segunda fala:** Melhor não ficar encarando por muito tempo... vai que a pedra responde.

## Gato da Pedra — `cat`

- **Voz/preset Gemini:** `Algieba`; estilo-base: “low, dry, languid”.
- **Fallback do navegador:** ritmo `0.87`, pitch `0.82`; voz TTS.ai no servidor: `pm_alex`.
- **Instrução Gemini Live:** português brasileiro; calma felina, preguiçosa e esperta, ironia suave e pausas elegantes; breve e natural.

1. **[normal]** Miau!! Isso é cheiro de peixe fresco do Lago Sereno?! Nhac... DELÍCIA! Toma meu Olhar Felino — você vai se esconder 35% mais rápido no arbusto!
   - Origem: `src/components/ForestRpg.tsx:1843`
2. **[normal — variante: `s.sideQuests.cat_fish === 'done'`]** Miau~ Aquele peixinho tava ótimo! Lembre-se: Papel, Sino e Graveto vão no altar ao norte, e depois corra pro arbusto!
   - Origem: `src/components/ForestRpg.tsx:1861`
3. **[normal — variante: `NÃO (s.sideQuests.cat_fish === 'done')`]** O Papel, o Sino e o Graveto estão nas casas da Vila da Névoa. Aliás... se pescar um Peixinho ou Carpa em Vila Pelicano e trouxer pra mim, eu te ajudo!
   - Origem: `src/components/ForestRpg.tsx:1861`
4. **[normal]** Calma, baixinha... Há 6 casas na Vila da Névoa, mas só 3 guardam o Papel, o Sino e o Graveto para abrir o Arco do Norte.
   - Origem: `src/components/ForestRpg.tsx:2575`
5. **[normal]** E se atravessar a ponte ao leste até a Vila Pelicano e pescar um Peixinho fresco no Lago Sereno pra mim, eu te dou uma bênção felina!
   - Origem: `src/components/ForestRpg.tsx:2580`

## Goblin do Beco — `goblin`

- **Voz/preset Gemini:** `Puck`; estilo-base: “mischievous, nimble, bright”.
- **Fallback do navegador:** ritmo `1.06`, pitch `1.12`; voz TTS.ai no servidor: `pm_alex`.
- **Instrução Gemini Live:** português brasileiro; travesso, ágil, cochichado, empolgado, com risadinhas curtas e energia brincalhona.

1. **[normal]** Hehe, joguei umas folhas mágicas nos seus laços! Agora o monstro do arco tem bem mais dificuldade de te notar!
   - Origem: `src/components/ForestRpg.tsx:1539`
2. **[normal]** Shhh! Fala baixo! Esse arbusto aqui na minha frente é o melhor esconderijo da vila!
   - Origem: `src/world/villageData.ts:1065`
3. **[normal]** Quando você mexer no altar lá em cima perto do arco escuro, pula aqui pro arbusto e fica paradinha!
   - Origem: `src/world/villageData.ts:1076`

## Vulto / ??? — `mystery`

- **Voz/preset Gemini:** `Enceladus`; estilo-base: “low, breathy, distant”.
- **Fallback do navegador:** ritmo `0.82`, pitch `0.76`; voz TTS.ai no servidor: `pm_alex`.

1. **[scared]** Ps...... oi, garotinha.
   - Origem: `src/components/ForestRpg.tsx:2569`

## Aldeão genérico / Quadro de Avisos — `villager_m`

- **Voz/preset Gemini:** `Achird`; estilo-base: “friendly, casual, grounded”.
- **Fallback do navegador:** ritmo `0.94`, pitch `0.94`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** AVISOS DA PRAÇA: Pierre busca 3 colheitas frescas · O Prefeito procura algo roxo perdido · Clint precisa de 3 minérios · Gunther aceita fósseis e relatos das casas!
   - Origem: `src/components/ForestRpg.tsx:1118`

## Cavaleiro da Entrada — `knight`

- **Voz/preset Gemini:** `Alnilam`; estilo-base: “calm, resonant, steady”.
- **Fallback do navegador:** ritmo `0.90`, pitch `0.87`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal — variante: `unvisitedNevoa.length > 0`]** Tome a bênção do meu escudo! Você ainda não entrou em {unvisitedNevoa.length} casa(s) da Vila da Névoa (como {unvisitedNevoa[0].shortName}).
   - Origem: `src/components/ForestRpg.tsx:1426`
2. **[normal — variante: `NÃO (unvisitedNevoa.length > 0)`]** Você já explorou todas as casas da Vila da Névoa! Mantenha meu escudo de coragem firme ao subir para o Arco do Norte!
   - Origem: `src/components/ForestRpg.tsx:1426`
3. **[normal]** Alto lá, garotinha de laços rosas! O portão sul continua selado pelo tal do Kyo.
   - Origem: `src/world/villageData.ts:862`
4. **[normal]** Haha, calma! Entre na Casa 1 aqui à esquerda — e se quiser espairecer, atravesse a ponte para a Vila Pelicano ao leste!
   - Origem: `src/world/villageData.ts:873`

## Aldeão da Tocha — `torchVillager`

- **Voz/preset Gemini:** `Umbriel`; estilo-base: “weary, hushed, understated”.
- **Fallback do navegador:** ritmo `0.91`, pitch `0.90`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** Toma uma faísca da minha tocha na sua lanterna, garotinha! Assim você enxerga bem longe nessa névoa escura!
   - Origem: `src/components/ForestRpg.tsx:1456`
2. **[normal]** A forja aqui perto do poço azul ainda guarda brasa... mas ninguém ousa acender de noite.
   - Origem: `src/world/villageData.ts:899`

## Pescadora Hana — `ranger`

- **Voz/preset Gemini:** `Vindemiatrix`; estilo-base: “curious, clear, outdoorsy”.
- **Fallback do navegador:** ritmo `0.98`, pitch `1.02`; voz TTS.ai no servidor: `pf_dora`.

1. **[normal]** INACREDITÁVEL! Você capturou todas as {FISH_POOL.length} espécies do Lago Sereno — até a Lótus de Cristal!
   - Origem: `src/components/ForestRpg.tsx:1368`
2. **[normal]** Fique com a Boia Dourada! Ela aumenta bastante a barra verde de captura na pesca!
   - Origem: `src/components/ForestRpg.tsx:1379`
3. **[normal]** Mestre Pescadora Beti! A Boia Dourada combina direitinho com seus laços rosas.
   - Origem: `src/components/ForestRpg.tsx:1394`
4. **[normal]** Faltam {missingFish.length} espécie(s) no seu diário do Lago Sereno: {list}. Vá até a ponta do píer e aperte [Espaço]!
   - Origem: `src/components/ForestRpg.tsx:1404`
5. **[normal]** Ei, viajante dos laços rosas! O Lago Sereno de Vila Pelicano tá transbordando de vida! Caminhe até o píer e aperte [E] ou [Espaço] para lançar o anzol!
   - Origem: `src/world/villageData.ts:1286`
6. **[normal]** São 6 espécies incríveis — incluindo a Truta Arco-Íris, o Bagre da Chuva e a Lótus de Cristal! Pegue todas para ganhar a Boia Dourada!
   - Origem: `src/world/villageData.ts:1297`

## Guardiã da Ponte — `warrior`

- **Voz/preset Gemini:** `Laomedeia`; estilo-base: “bright, confident, energetic”.
- **Fallback do navegador:** ritmo `1.02`, pitch `1.12`; voz TTS.ai no servidor: `pf_dora`.

1. **[normal — variante: `hasHammer`]** Adoro ver as borboletas dançando na Praça Pelicano! Visite o Saloon, o Museu e o Lago Sereno quando quiser.
   - Origem: `src/components/ForestRpg.tsx:1561`
2. **[normal — variante: `NÃO (hasHammer)`]** Dica da ponte: siga a trilha nordeste até o Pavilhão do Chá — alguém viu um martelo dourado caído entre as árvores!
   - Origem: `src/components/ForestRpg.tsx:1561`
3. **[normal]** Bem-vinda à Vila Pelicano! Aqui tem a Praça da Fonte, o Armazém do Pierre, o Saloon Fruta Estrelar, o Ferreiro Clint, o Museu e o Lago Sereno ao sul!
   - Origem: `src/world/villageData.ts:1104`

## Bruxa da Taverna — `witch`

- **Voz/preset Gemini:** `Gacrux`; estilo-base: “knowing, smoky, theatrical”.
- **Fallback do navegador:** ritmo `0.91`, pitch `0.93`; voz TTS.ai no servidor: `pf_dora`.

1. **[normal]** Oh!! Você pescou mesmo uma Lótus de Cristal no Lago Sereno?! Hihihi, você é incrível, garotinha!
   - Origem: `src/components/ForestRpg.tsx:1241`
2. **[normal]** Prontinho! Amuleto de Brisa ativado nos seus laços — sua velocidade aumentou em 25% permanentemente!
   - Origem: `src/components/ForestRpg.tsx:1252`
3. **[normal]** Minhas poções brilham como nunca! Aproveite a leveza do Amuleto de Brisa!
   - Origem: `src/components/ForestRpg.tsx:1267`
4. **[normal]** Hihihi... misturei pó de vaga-lume pra você, mas ainda preciso da Lótus de Cristal do Lago Sereno lá a leste!
   - Origem: `src/components/ForestRpg.tsx:1283`
5. **[normal]** Hihihi... Adorei seus cachos, pequena! Minhas poções secaram todas porque me falta uma Lótus de Cristal do Lago Sereno, lá em Vila Pelicano.
   - Origem: `src/world/villageData.ts:931`
6. **[normal]** Eu encanto seus laços com o Amuleto de Brisa! Você vai andar bem mais rápido pelas duas vilas!
   - Origem: `src/world/villageData.ts:942`

## Mago do Casarão — `wizard`

- **Voz/preset Gemini:** `Rasalgethi`; estilo-base: “measured, thoughtful, mellow”.
- **Fallback do navegador:** ritmo `0.88`, pitch `0.83`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal — variante: `missingRelics.length > 0`]** Pela minha Visão Arcana, você ainda busca: {missingRelics.join(' · ')}.
   - Origem: `src/components/ForestRpg.tsx:1480`
2. **[normal — variante: `NÃO (missingRelics.length > 0)`]** Todas as três relíquias brilham com você! Suba até o Altar sob o Arco do Norte — e prepare-se para correr ao arbusto!
   - Origem: `src/components/ForestRpg.tsx:1480`
3. **[normal]** Três relíquias antigas — Papel, Sino e Graveto — respondem ao altar sob o arco de pedra lá no norte.
   - Origem: `src/world/villageData.ts:999`
4. **[scared]** Algo desperta do túnel escuro. Não tente lutar... esconda-se no arbusto do beco!
   - Origem: `src/world/villageData.ts:1010`

## Ferreiro Anão — `dwarf`

- **Voz/preset Gemini:** `Sadachbia`; estilo-base: “lively, textured, gruff”.
- **Fallback do navegador:** ritmo `0.98`, pitch `1.03`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** MEU MARTELO DE FORJA!! Achou ele lá em Vila Pelicano?! Hahaha, toma aqui minha Lanterna Rúnica!
   - Origem: `src/components/ForestRpg.tsx:1308`
2. **[normal]** Com o martelo de volta na mão, sua Lanterna Rúnica não vai te deixar no escuro nunca mais!
   - Origem: `src/components/ForestRpg.tsx:1328`
3. **[normal]** CLANG! Se achar meu Martelo brilhando perto das cerejeiras do Pavilhão do Chá, eu forjo uma Lanterna Rúnica pra você!
   - Origem: `src/components/ForestRpg.tsx:1344`
4. **[normal]** Ei, baixinha! Além de procurar o Sino na loja de toldo azul, faz um favor pra mim? Esqueci meu Martelo de Forja lá no Pomar Dourado ao lado do Pavilhão do Chá!
   - Origem: `src/world/villageData.ts:969`

## Sábio da Loja — `elder`

- **Voz/preset Gemini:** `Schedar`; estilo-base: “patient, gentle, mature”.
- **Fallback do navegador:** ritmo `0.85`, pitch `0.79`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** Ouço seus passos nas tábuas antigas... você já investigou {s.visitedHouses.size} de {HOUSES.length} construções das duas vilas. Cada porta guarda uma pista!
   - Origem: `src/components/ForestRpg.tsx:1502`
2. **[normal]** A loja com o grande toldo listrado logo atrás de mim guarda o Sino que ecoa pela vila inteira.
   - Origem: `src/world/villageData.ts:1035`

## Prefeito Lewis — `mayor`

- **Voz/preset Gemini:** `Orus`; estilo-base: “firm, warm, authoritative”.
- **Fallback do navegador:** ritmo `0.92`, pitch `0.88`; voz TTS.ai no servidor: `pm_alex`.

1. **[scared]** SHHH!! Você realmente encontrou meu calção roxo atrás do Trailer da Pam?! R-rápido, me dê isso antes que alguém veja!
   - Origem: `src/components/ForestRpg.tsx:1646`
2. **[normal]** Aqui está a Medalha Dourada de Vila Pelicano! E... obrigada pela discrição, jovem!
   - Origem: `src/components/ForestRpg.tsx:1657`
3. **[normal]** Ahem! Um excelente dia para um passeio pela nossa Praça da Fonte, não é mesmo?
   - Origem: `src/components/ForestRpg.tsx:1671`
4. **[scared]** Por favor, olhe com discrição perto dos arbustos entre o Trailer da Pam e o rio leste... meu calção roxo precisa voltar pra mim!
   - Origem: `src/components/ForestRpg.tsx:1686`
5. **[normal]** Saudações, jovem visitante! Como Prefeito de Vila Pelicano, fico feliz em ver alguém explorando nossa vila... ei, psiu!
   - Origem: `src/world/villageData.ts:1173`
6. **[scared]** Perdi meu... meu Calção Roxo da Sorte perto da margem do rio atrás do Trailer da Pam! Se você encontrar em segredo e trouxer para mim, eu te recompenso com uma Medalha da Vila!
   - Origem: `src/world/villageData.ts:1184`

## Pierre do Armazém — `pierre`

- **Voz/preset Gemini:** `Zubenelgenubi`; estilo-base: “friendly, practical, brisk”.
- **Fallback do navegador:** ritmo `0.99`, pitch `0.96`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** Que colheita fresquinha! Nabo Dourado, Morango Silvestre e Chirívia! Nossa barraca na praça vai ser um sucesso!
   - Origem: `src/components/ForestRpg.tsx:1586`
2. **[normal]** Como prometido, aqui estão as Botas de Campo (+18% de velocidade permanente para suas caminhadas)!
   - Origem: `src/components/ForestRpg.tsx:1592`
3. **[normal]** Sementes de qualidade não faltam no meu armazém! Aproveite bem suas Botas de Campo, Beti!
   - Origem: `src/components/ForestRpg.tsx:1606`
4. **[normal]** Você já colheu {s.collectedCrops.size} de 3 frutos nos canteiros da Vila Pelicano (Parque/Centro, aqui perto do Armazém e na Rua do Salgueiro).
   - Origem: `src/components/ForestRpg.tsx:1622`
5. **[normal]** Olá, mocinha dos laços rosas! Estou preparando a barraca da feira na Praça Pelicano, mas ainda faltam 3 colheitas frescas!
   - Origem: `src/world/villageData.ts:1135`
6. **[normal]** Isso mesmo! Traga os 3 brotos brilhando nos canteiros perto do Centro Comunitário, aqui da loja e da Rua do Salgueiro que eu te dou Botas de Campo (+18% velocidade)!
   - Origem: `src/world/villageData.ts:1146`

## Ferreiro Clint — `clint`

- **Voz/preset Gemini:** `Algenib`; estilo-base: “reserved, gravelly, quiet”.
- **Fallback do navegador:** ritmo `0.86`, pitch `0.80`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** Uau... Ametista da Névoa, Cobre do Pomar e Minério de Ferro! Isso sim é material de primeira para a bigorna!
   - Origem: `src/components/ForestRpg.tsx:1711`
2. **[normal]** Forjei este Talismã de Brasa pra você — ele amplia em 25% a chama da sua lanterna na névoa!
   - Origem: `src/components/ForestRpg.tsx:1717`
3. **[normal]** A fornalha está tinindo! Com o Talismã de Brasa, nenhuma névoa te segura.
   - Origem: `src/components/ForestRpg.tsx:1731`
4. **[normal]** Ainda preciso de {3 - s.collectedOres.size} minério(s) brilhante(s). Procure perto do Arco Norte, no Pomar Dourado e atrás da minha ferraria!
   - Origem: `src/components/ForestRpg.tsx:1746`
5. **[normal]** Hmm... oi. Eu sou o Clint, ferreiro da Vila Pelicano. Minhas encomendas atrasaram porque faltam 3 minérios raros para fundir um amuleto.
   - Origem: `src/world/villageData.ts:1211`
6. **[normal]** Com certeza! Procure perto das pedras do Arco do Norte, no Pomar Dourado e aqui atrás da minha ferraria — eu te forjo o Talismã de Brasa!
   - Origem: `src/world/villageData.ts:1222`

## Curador Gunther — `gunther`

- **Voz/preset Gemini:** `Charon`; estilo-base: “clear, measured, scholarly”.
- **Fallback do navegador:** ritmo `0.90`, pitch `0.86`; voz TTS.ai no servidor: `pm_alex`.

1. **[normal]** MAGNÍFICO! O Fóssil Antigo do Cemitério e os relatos de {pelicanVisited} construções de Vila Pelicano! Nosso Museu voltou à vida!
   - Origem: `src/components/ForestRpg.tsx:1775`
2. **[normal]** Aceite a Coroa de Cerejeira! Pétalas encantadas vão acompanhar cada passo seu pelas duas vilas!
   - Origem: `src/components/ForestRpg.tsx:1781`
3. **[normal]** O Fóssil Antigo brilha na vitrine central! Obrigado por restaurar a memória de Vila Pelicano.
   - Origem: `src/components/ForestRpg.tsx:1795`
4. **[normal]** Progresso do Museu: Fóssil do Cemitério ({s.hasAncientFossil ? 'Sim' : 'Não'}) · Casas de Vila Pelicano visitadas ({pelicanVisited}/6).
   - Origem: `src/components/ForestRpg.tsx:1810`
5. **[normal]** Ah, uma exploradora! Bem-vinda às escadarias do Museu de Vila Pelicano! Nossa coleção está quase vazia ainda...
   - Origem: `src/world/villageData.ts:1249`
6. **[normal]** Encontre o Fóssil Antigo no Cemitério da Vila e visite pelo menos 6 construções de Vila Pelicano. Em troca, te dou a Coroa de Pétalas de Cerejeira!
   - Origem: `src/world/villageData.ts:1260`

## Balões de proximidade e quips de ambiente (não narrados em áudio pelo código)

### Beti — Trovão / relâmpago · sugestão `Leda`, ritmo `0.91`, pitch `1.28`

1. **[scared]** AAAH!! Que trovão alto!! Kyo, abaixa o volume desse céu! — `src/world/betiThoughts.ts:142`
2. **[scared]** Iek! Quase derrubei minha lanterna com esse relâmpago! — `src/world/betiThoughts.ts:143`
3. **[scared]** M-meu cabelo até arrepiou! Não gosto nada de tempestade... — `src/world/betiThoughts.ts:144`

### Beti — Parada / espera · sugestão `Leda`, ritmo `0.91`, pitch `1.28`

1. **[normal]** Kyo? Você tá aí olhando ou foi pegar alguma coisa pra comer? — `src/world/betiThoughts.ts:148`
2. **[normal]** Se eu ficar parada aqui na chuva, meus laços rosas vão ficar todos encharcados... — `src/world/betiThoughts.ts:149`
3. **[normal]** Ei... por que eu sinto que tem alguém rindo da minha cara enquanto eu não ando? — `src/world/betiThoughts.ts:150`
4. **[normal]** Hmm... o Kyo realmente caprichou nos detalhes dessa floresta, né? Não que eu vá elogiar na cara dele! — `src/world/betiThoughts.ts:151`

### Beti — Escondida no arbusto · sugestão `Leda`, ritmo `0.91`, pitch `1.28`

1. **[scared]** Shhh... nem respira, Beti... finge que você é uma folha... — `src/world/betiThoughts.ts:155`
2. **[scared]** Se o Kyo estiver vendo eu encolhida nesse mato, nunca mais olho na cara dele! — `src/world/betiThoughts.ts:156`
3. **[scared]** Coração, para de bater tão alto! A criatura tá ali perto! — `src/world/betiThoughts.ts:157`

### Beti — Ambiente — Vila da Névoa · sugestão `Leda`, ritmo `0.91`, pitch `1.28`

1. **[normal]** Por que todo mundo nessa vila fala por enigmas? Típico do Kyo... — `src/world/betiThoughts.ts:161`
2. **[normal]** Minha lanterna até que deixa o escuro menos assustador. Só um pouquinho! — `src/world/betiThoughts.ts:162`
3. **[normal]** Se aparecer mais um espelho estranho, eu passo reto fingindo que não vi. — `src/world/betiThoughts.ts:163`
4. **[normal]** Será que o Kyo pensou em mim quando escolheu esses laços rosas...? — `src/world/betiThoughts.ts:164`

### Beti — Ambiente — Vila Pelicano · sugestão `Leda`, ritmo `0.91`, pitch `1.28`

1. **[curious]** Os moradores daqui têm cada mania esquisita... mas eu gosto dessa calma. — `src/world/betiThoughts.ts:168`
2. **[curious]** Olha as borboletas! Quase dá pra esquecer que há um vulto lá do outro lado do rio. — `src/world/betiThoughts.ts:169`
3. **[curious]** Aposto que o Kyo acha que eu não consigo completar todas as missões dessa vila. Hmph! — `src/world/betiThoughts.ts:170`
4. **[curious]** Esse cheirinho de chuva limpa com flores é tão gostoso... — `src/world/betiThoughts.ts:171`

### Gato da Pedra — Gato — proximidade · sugestão `Algieba`, ritmo `0.87`, pitch `0.82`

1. **[normal]** Miau... já achou as três relíquias? — `src/world/villageData.ts:836`
2. **[normal]** Tô com fome de peixinho fresco do Lago Sereno... — `src/world/villageData.ts:837`
3. **[normal]** O arbusto do beco é seu melhor amigo, baixinha. — `src/world/villageData.ts:838`
4. **[normal]** Já atravessou a ponte para a Vila Pelicano? — `src/world/villageData.ts:839`

### Cavaleiro da Entrada — NPC — proximidade · sugestão `Alnilam`, ritmo `0.90`, pitch `0.87`

1. **[normal]** A Casa 1 à esquerda guarda um segredo antigo! — `src/world/villageData.ts:857`
2. **[normal]** A ponte ao leste leva direto à Vila Pelicano! — `src/world/villageData.ts:858`
3. **[normal]** Cuidado com as pedras molhadas da praça! — `src/world/villageData.ts:859`

### Aldeão da Tocha — NPC — proximidade · sugestão `Umbriel`, ritmo `0.91`, pitch `0.90`

1. **[normal]** Minha tocha quase apagou nessa chuva... — `src/world/villageData.ts:894`
2. **[normal]** A forja do poço ainda solta faíscas! — `src/world/villageData.ts:895`
3. **[normal]** Já espiou dentro da Forja do Poço? — `src/world/villageData.ts:896`

### Bruxa da Taverna — NPC — proximidade · sugestão `Gacrux`, ritmo `0.91`, pitch `0.93`

1. **[normal]** Preciso muito de uma Lótus de Cristal do lago... — `src/world/villageData.ts:926`
2. **[normal]** Hihihi... que laços fofos! — `src/world/villageData.ts:927`
3. **[normal]** Tem um bilhete escondido na taverna... — `src/world/villageData.ts:928`

### Ferreiro Anão — NPC — proximidade · sugestão `Sadachbia`, ritmo `0.98`, pitch `1.03`

1. **[normal]** Perdi meu Martelo perto das cerejeiras... — `src/world/villageData.ts:964`
2. **[normal]** O sino antigo tá na loja lá em cima! — `src/world/villageData.ts:965`
3. **[normal]** Finalmente alguém do meu tamanho na vila! — `src/world/villageData.ts:966`

### Mago do Casarão — NPC — proximidade · sugestão `Rasalgethi`, ritmo `0.88`, pitch `0.83`

1. **[normal]** Três relíquias despertam o arco norte... — `src/world/villageData.ts:994`
2. **[normal]** Já leu os livros do Casarão? — `src/world/villageData.ts:995`
3. **[normal]** Não enfrente o que mora lá em cima! — `src/world/villageData.ts:996`

### Sábio da Loja — NPC — proximidade · sugestão `Schedar`, ritmo `0.85`, pitch `0.79`

1. **[normal]** Ouve esse som? Vem da loja aqui atrás... — `src/world/villageData.ts:1030`
2. **[normal]** O sino antigo descansa logo ali dentro. — `src/world/villageData.ts:1031`
3. **[normal]** A névoa anda densa perto do arco norte. — `src/world/villageData.ts:1032`

### Goblin do Beco — NPC — proximidade · sugestão `Puck`, ritmo `1.06`, pitch `1.12`

1. **[normal]** Shhh! Pula pro arbusto quando precisar! — `src/world/villageData.ts:1060`
2. **[normal]** Eu tô escondido primeiro, tá?! — `src/world/villageData.ts:1061`
3. **[normal]** O arco escuro lá em cima dá medo... — `src/world/villageData.ts:1062`

### Guardiã da Ponte — NPC — proximidade · sugestão `Laomedeia`, ritmo `1.02`, pitch `1.12`

1. **[normal]** Bem-vinda à Vila Pelicano! — `src/world/villageData.ts:1099`
2. **[normal]** A Praça Central fica logo à frente, com o Armazém do Pierre! — `src/world/villageData.ts:1100`
3. **[normal]** Desça pela Rua do Salgueiro até o Lago Sereno para pescar! — `src/world/villageData.ts:1101`

### Pierre do Armazém — NPC — proximidade · sugestão `Zubenelgenubi`, ritmo `0.99`, pitch `0.96`

1. **[normal]** Sementes frescas de chirívia e morango todo dia! — `src/world/villageData.ts:1130`
2. **[normal]** Colha 3 frutos da praça para mim e ganhe Botas de Campo! — `src/world/villageData.ts:1131`
3. **[normal]** Melhor atendimento que o Empório Estrela, pode apostar! — `src/world/villageData.ts:1132`

### Prefeito Lewis — NPC — proximidade · sugestão `Orus`, ritmo `0.92`, pitch `0.88`

1. **[normal]** Ah... onde foi parar aquele meu calção roxo da sorte?! — `src/world/villageData.ts:1168`
2. **[normal]** Não conte para ninguém o que estou procurando, mocinha! — `src/world/villageData.ts:1169`
3. **[normal]** A Praça de Vila Pelicano nunca esteve tão floridinha! — `src/world/villageData.ts:1170`

### Ferreiro Clint — NPC — proximidade · sugestão `Algenib`, ritmo `0.86`, pitch `0.80`

1. **[normal]** A bigorna precisa de cobre, ferro e ametista... — `src/world/villageData.ts:1206`
2. **[normal]** O calor da forja nunca para desse lado do rio! — `src/world/villageData.ts:1207`
3. **[normal]** Se achar minérios brilhantes, traga para mim! — `src/world/villageData.ts:1208`

### Curador Gunther — NPC — proximidade · sugestão `Charon`, ritmo `0.90`, pitch `0.86`

1. **[normal]** Nosso Museu precisa de novos artefatos antigos! — `src/world/villageData.ts:1244`
2. **[normal]** Há um Fóssil Antigo escondido no Cemitério da vila... — `src/world/villageData.ts:1245`
3. **[normal]** Já visitou todas as casas históricas de Vila Pelicano? — `src/world/villageData.ts:1246`

### Pescadora Hana — NPC — proximidade · sugestão `Vindemiatrix`, ritmo `0.98`, pitch `1.02`

1. **[normal]** Suba no píer e aperte Espaço ou E para pescar! — `src/world/villageData.ts:1281`
2. **[normal]** Quando aparecer "!", puxe a linha rápido! — `src/world/villageData.ts:1282`
3. **[normal]** Tem 6 espécies lendárias no Lago Sereno agora! — `src/world/villageData.ts:1283`

## Observações para os MP3

- As falas formais passam pelo componente de diálogo e chamam `voiceEngine.speakLine`; os balões ambientais/proximidade são texto visual e **não geram áudio no código atual**. Incluí-os à parte para você decidir se quer gravá-los também.
- Nos trechos dinâmicos, preserve pontuação, pausas, maiúsculas e interjeições. Grave uma versão por ramo ou deixe a linha sem MP3 para o fallback continuar funcionando.
- O jogo ainda não lê arquivos MP3 externos automaticamente. Quando você enviar os áudios, posso ligar cada clipe à fala correspondente e manter o cache/fallback sem embutir chaves no cliente.

### Fontes consultadas

Extração dos arquivos TypeScript/TSX em `src/`; perfis e parâmetros verificados em `src/audio/voiceEngine.ts`, `src/components/VisualNovelDialogue.tsx` e `server.ts`. As referências ao lado das falas apontam para a localização no código.
