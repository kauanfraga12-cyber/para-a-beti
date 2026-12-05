# Pesquisa aplicada — vida social e robustez do jogo

Data: 2026-12-02. Escopo: padrões úteis para rotinas/afinidade de NPCs, navegação, organização da vila, legibilidade de caixas de missão e prevenção de bugs em um jogo React/TypeScript com Canvas 2D. A pesquisa orienta uma adaptação original para *Para a Beti*; não recomenda copiar diálogos, mapas, itens ou arte de Stardew Valley.

## Rotinas sociais e calendário

A documentação de modding de Stardew descreve agendas como pontos de rota associados a horários/destinos, com condições e prioridade para exceções; a própria documentação avisa que a agenda resultante pode depender do NPC e das condições do dia. O calendário lista festivais e aniversários em datas definidas. A conclusão prática é usar poucos destinos nomeados e horários estáveis, com fallback explícito, em vez de selecionar novos pontos aleatórios continuamente. [1] [2]

Para a vila da Beti, isso se traduz em rotinas curtas por período do dia, deslocamento para trabalho/descanso/encontro e chegada com pausa. Eventos especiais podem ser acrescentados depois; primeiro devem ser validados os caminhos e o ciclo diário básico.

## Afinidade por personagem

Em Stardew, amizade é individual por aldeão, aparece em corações e afeta falas, eventos e acesso a conteúdo; conversa e presentes alteram a relação, com limites e regras específicas do jogo. Os números exatos, limites de presente, nomes e gatilhos são próprios de Stardew e não devem ser transplantados como requisito. Uma adaptação coerente para Beti é um nível de laço visível por NPC, aumento por conversa diária e conclusão de favores existentes, e marcos narrativos próprios. [3]

Como o projeto não possui um sistema geral de salvamento de progresso, afinidade/relógio devem permanecer coerentes com o ciclo de vida atual do jogo e não prometer persistência após reinício, a menos que seja criado e testado um save completo em uma etapa separada.

## Navegação e comportamento sem loops

A* escolhe uma rota em uma representação de nós e conexões; não executa por si só o movimento visual do personagem. A documentação do Godot separa pathfinding, seguimento de caminho e avoidance, alerta que recalcular caminhos em excesso pode causar jitter e que avoidance local não substitui a navegação em torno de obstáculos estáticos. [4] [5]

Para a Beti, a consequência é manter a meta de cada NPC enquanto ela for válida, recalcular o caminho somente ao mudar destino ou detectar falta de progresso, avançar por waypoints até uma tolerância e ter uma recuperação limitada: tentar novamente uma vez e, se não houver rota, esperar ou escolher um destino seguro conhecido. As fontes não impõem um limiar universal de “NPC preso”; esse valor precisa ser calibrado com a escala e velocidade do jogo.

## Layout e encontros

A composição de level design pode usar marcos e contraste visual para comunicar destinos. Um gargalo pode guiar a atenção, mas um corredor estreito usado em toda rotina diária cria atrito e congestionamento. A Wiki de Stardew afirma que aldeões têm rotinas e mudam de lugar conforme horário/clima; isso sustenta previsibilidade de localização, mas não prova detalhes internos de pathfinding ou colisão. [6] [7]

No mapa existente, é mais seguro preservar casas, portas e posições ligadas a missões e tornar as conexões/hubs mais legíveis, com pequenos grupos de encontro e caminhos transitáveis validados, do que reposicionar construções críticas em massa.

## Caixas de missão translúcidas

A WCAG recomenda contraste mínimo de 4,5:1 para texto comum e 3:1 para texto grande; para informação visual significativa de componentes/ícones, o critério de contraste não textual é 3:1. O contraste deve ser avaliado após a composição com o cenário, que muda sob uma caixa semitransparente. Diretrizes de acessibilidade para jogos também recomendam contraste elevado e opções de leitura. Não há um valor universal de alpha ou blur que garanta legibilidade. [8] [9] [10]

No jogo, aplicar transparência apenas à superfície da caixa, nunca ao texto, usar fundo escuro, borda/sombra discreta e testar a combinação sobre áreas claras, escuras e animadas do mapa. A transparência é preferência visual, não substitui contraste suficiente.

## Loop de jogo e regressões

A MDN descreve o ciclo de um jogo web como entrada, atualização de estado e apresentação. A análise de timestep de Glenn Fiedler explica como delta de tempo irrestrito pode causar comportamento instável ou dependente de frame rate; passos fixos e limite de acúmulo ajudam, embora não garantam determinismo entre ambientes por si sós. [11] [12]

A implementação deve preservar a separação existente entre simulação e renderização, clamp de delta e estado atual. Rotinas e relações devem ser dados e transições testáveis, sem efeitos colaterais de renderização. Casos importantes incluem virada do dia, conversa repetida no mesmo dia, destino bloqueado, corredor sem rota, colisão com NPC, janela suspensa/retomada e missão já concluída.

## Referências

[1]: https://stardewvalleywiki.com/Modding:Schedule_data "Stardew Valley Wiki — Modding: Schedule data"
[2]: https://stardewvalleywiki.com/Calendar "Stardew Valley Wiki — Calendar"
[3]: https://stardewvalleywiki.com/Friendship "Stardew Valley Wiki — Friendship"
[4]: https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationagents.html "Godot Engine — Using NavigationAgents"
[5]: https://www.redblobgames.com/pathfinding/a-star/introduction.html "Red Blob Games — Introduction to the A* Algorithm"
[6]: https://www.gamedeveloper.com/design/composition-in-level-design "Game Developer — Composition in Level Design"
[7]: https://stardewvalleywiki.com/Villagers "Stardew Valley Wiki — Villagers"
[8]: https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html "W3C WAI — WCAG 2.1 Contrast Minimum"
[9]: https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html "W3C WAI — WCAG 2.1 Non-text Contrast"
[10]: https://gameaccessibilityguidelines.com/full-list/ "Game Accessibility Guidelines — Full list"
[11]: https://developer.mozilla.org/en-US/docs/Games/Anatomy "MDN — Anatomy of a video game"
[12]: https://gafferongames.com/post/fix_your_timestep/ "Glenn Fiedler — Fix Your Timestep!"
