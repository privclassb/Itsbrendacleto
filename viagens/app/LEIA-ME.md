# Inglês para Viagens: versão de teste interno

Primeira versão funcional e navegável do curso. Ainda não está pronta para venda.

## Estrutura

- `index.html`: casca da página
- `styles.css`: identidade visual (creme da plataforma, Fraunces + DM Sans, azul de viagem)
- `content/`: todo o conteúdo editável, separado da lógica
  - `course.json`: módulos, cenas, diálogos e atividades (Production Kit V2, sem alterações)
  - `review_bank.json`: banco de revisões
  - `translations.pt.json`: traduções PT-BR. É um rascunho: revisar antes da venda
  - `audio.json`: índice dos áudios do manifesto (id, script, quem fala, arquivos natural/slow)
  - `meta.json`: nomes dos módulos em português, ícones, dias de revisão (1, 3, 7, 14, 30) e modo de áudio
  - `survival_card.json`: frases do Survival English Card por categoria

Para mudar uma aula, edite o JSON. Não é preciso mexer em `app.js`.

## Atividades (Production Kit V2)

Cada tipo de atividade do `course.json` tem um componente próprio em `activities.js`, com a mecânica descrita no README do kit. Nenhuma atividade foi convertida em quiz genérico.

| Tipo | Mecânica no app |
|---|---|
| ListenChoose | Ouvir e escolher; opções embaralhadas; oral_model no final |
| NumberBuilder | Peças de dezenas e unidades |
| MysteryAudio, ListenType | Campo de texto com correção tolerante (números, horários, datas, pontuação) |
| Elevator | Painel de elevador com os andares de `buttons` |
| MapSelect | Mapa esquemático com ruas clicáveis à direita e modelo oral |
| Keypad | Teclado numérico |
| Calendar | Calendário real do mês (`month`), com as datas já marcadas |
| Clock | Relógio com hora, minuto e AM/PM |
| OrderBuilder | Carrinho com `menu` e soma exata em centavos; total dito em voz alta |
| Bingo | Grade 3x3 (`board`) |
| DocumentSelect | Cartões selecionáveis |
| ProfileMatch | Perfil com campos separados |
| Match | Falas em áudio ligadas às respostas; o texto aparece depois do par certo |
| FormFill | Formulário com um campo e um áudio por informação |
| ScenarioChoice | Situação + opções + modelo para dizer em voz alta |
| VisualResponse | Igual ao anterior, revelando a anotação (`visual_response`) depois da tentativa |
| ListenRecover | Áudio, botão de pedir repetição (`request`) e áudio de recuperação |
| BuildIt | Ordenar peças da resposta |
| OrderSequence | Ordenar cartões do diálogo |
| SpotMistake | Ver a resposta inadequada e escolher a correção |
| GuidedRoleplay | Fala, pausa, dica opcional, modelo, nova tentativa e autoavaliação; `document` e `branches` |

Regras seguidas: o texto ouvido só aparece depois da tentativa ou quando o aluno pede apoio, e pedir apoio antecipa a revisão. O app não avalia a fala: a autoavaliação é do aluno.

As cenas dos módulos 1 a 8 seguem a `architecture` de cada lição: Your Mission → Vocabulary preview → Listen to Scene → Decode Conversation (atividade-base) → Good to Know → Build Toolkit → Speak Along → Your Turn (GuidedRoleplay) → Beyond the Script → Mission Check. As unidades do Módulo 0 seguem: Your Mission → Vocabulary → Good to Know → Context in Action → atividades → Mission Check.

## Conteúdo pedagógico (`teaching`)

Cada unidade/lição tem um objeto `teaching` (pacote pedagógico integrado V3), mesclado por `id` sem alterar nenhuma atividade, diálogo ou mecânica existente. É a fonte de:
- `your_mission` (texto completo da missão, usado no step Your Mission)
- `listen_repeat` / `vocabulary` (vocabulário bilíngue com áudio próprio — substitui `vocabulary`/`travel_phrases` quando presente)
- `good_to_know` e `english_around_world` (dica de uso e nota de sotaque — step novo "Good to Know", a explicação de estrutura que faltava)
- `context_in_action` (Módulo 0: frases de exemplo em contexto, step novo)

Ainda não integrados neste pacote (ficam para uma próxima consolidação, para não arriscar as mecânicas já testadas): `listen_for_clues` (checagem de compreensão), `spaced_review` como tela própria (hoje só o sistema de revisão por repetição espaçada do app já existente), e a reescrita de `listen_to_scene`/`decode_conversation`/`build_toolkit`/`speak_along`/`your_turn`/`beyond_the_script`/`mission_check` para usar o texto bilíngue embutido em vez do `dialogue` original (ambos têm o mesmo conteúdo; só a fonte mudaria).

## Áudio

Dois manifestos juntos em `content/audio.json` (1736 entradas): os 872 originais (`a0xxx`, com voz fixa Julia/Daniel + atendentes, arquivos em `audio/`) e os 864 novos do pacote V3 (`v3_xxx`, por enquanto só roteiro — sem MP3 ainda). `"audio_mode": "files"` em `content/meta.json`. Quando falta o arquivo (todo `v3_xxx` hoje), o app cai de volta para a voz do navegador automaticamente — sem quebrar a reprodução.

## Dados do aluno

O progresso, as revisões e o My Travel Card ficam só no aparelho (localStorage). Nada vai para o servidor. Na integração com a plataforma, o progresso poderá ir para o Supabase. Os dados do Travel Card continuam só locais.

## Para integrar na plataforma (Claude Code)

- Copiar esta pasta para `viagens/app/` no repositório, numa branch separada.
- Proteger o acesso por login e pela tabela de produtos (curso de viagens) antes de publicar.
- Não publicar no ar até a revisão de conteúdo terminar.

## Pendências antes da venda

- Gerar os MP3 dos 864 áudios novos (`v3_xxx`); até lá, essas falas usam a voz do navegador
- Integrar `listen_for_clues`, `spaced_review` como tela própria e o texto bilíngue de `listen_to_scene`/`build_toolkit`/etc. (ver seção "Conteúdo pedagógico" acima)
- Pendências que o próprio kit V2 lista: traduções, diálogos ampliados, vocabulário temático, variações do Beyond the Script, guias e banco de revisões
- Revisar traduções, alternativas e naturalidade
- Conferir o Beyond the Script do m02_l01, que gera "Sure. Sure, here is my return ticket."
- Títulos das atividades-base nos módulos 1 a 8 vêm com o nome do tipo (ex.: "BuildIt"); o app mostra um nome amigável até o título ser definido
- Funcionamento offline
- Acessibilidade, testes em vários celulares, checkout e liberação de acesso
- Miles (fase 2)
