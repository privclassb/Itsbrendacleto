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

As cenas dos módulos 1 a 8 seguem a `architecture` de cada lição: Your Mission → Listen to Scene → Decode Conversation (atividade-base) → Build Toolkit → Speak Along → Your Turn (GuidedRoleplay) → Beyond the Script → Mission Check.

## Áudio

Enquanto os MP3 do manifesto não existirem, o app usa a voz do navegador nos ritmos normal e devagar. Para usar os áudios finais:

1. Coloque os arquivos em `audio/`, com os nomes do manifesto (ex.: `a0001_natural.mp3`).
2. Troque `"audio_mode": "tts"` por `"audio_mode": "files"` em `content/meta.json`.

## Dados do aluno

O progresso, as revisões e o My Travel Card ficam só no aparelho (localStorage). Nada vai para o servidor. Na integração com a plataforma, o progresso poderá ir para o Supabase. Os dados do Travel Card continuam só locais.

## Para integrar na plataforma (Claude Code)

- Copiar esta pasta para `viagens/app/` no repositório, numa branch separada.
- Proteger o acesso por login e pela tabela de produtos (curso de viagens) antes de publicar.
- Não publicar no ar até a revisão de conteúdo terminar.

## Pendências antes da venda

- Documento Norteador Pedagógico: não veio no pacote
- Vocabulary preview com substantivos e verbos contextualizados: hoje mostra as frases-chave do módulo
- Pendências que o próprio kit V2 lista: traduções, diálogos ampliados, vocabulário temático, variações do Beyond the Script, guias e banco de revisões
- Revisar traduções, alternativas e naturalidade
- Conferir o Beyond the Script do m02_l01, que gera "Sure. Sure, here is my return ticket."
- Títulos das atividades-base nos módulos 1 a 8 vêm com o nome do tipo (ex.: "BuildIt"); o app mostra um nome amigável até o título ser definido
- Gerar e testar os áudios (vozes Julia e Daniel)
- Funcionamento offline
- Acessibilidade, testes em vários celulares, checkout e liberação de acesso
- Miles (fase 2)
