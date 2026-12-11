# Inglês para Viagens: versão de teste interno

Primeira versão funcional e navegável do curso. Ainda não está pronta para venda.

## Estrutura

- `index.html`: casca da página
- `styles.css`: identidade visual (creme da plataforma, Fraunces + DM Sans, azul de viagem)
- `app.js`: lógica e componentes reutilizáveis (frase com áudio, seletores de velocidade e de versão, diálogo, toolkit, múltipla escolha, resposta digitada, roleplay, Beyond the Script, missão, revisão, cards)
- `content/`: todo o conteúdo editável, separado da lógica
  - `course.json`: módulos, cenas, diálogos e atividades (vindo do Production Kit, sem alterações)
  - `review_bank.json`: banco de revisões
  - `translations.pt.json`: traduções PT-BR. É um rascunho: revisar antes da venda
  - `audio.json`: índice dos áudios do manifesto (id, script, quem fala, arquivos natural/slow)
  - `meta.json`: nomes dos módulos em português, ícones, dias de revisão (1, 3, 7, 14, 30) e modo de áudio
  - `survival_card.json`: frases do Survival English Card por categoria

Para mudar uma aula, edite o JSON. Não é preciso mexer em `app.js`.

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
- Vocabulary preview com substantivos e verbos contextualizados: hoje mostra as frases da cena
- Exercícios introdutórios: expandir (várias unidades têm 1 a 3 itens)
- Revisar traduções, alternativas e naturalidade
- Conferir o Beyond the Script do m02_l01, que gera "Sure. Sure, here is my return ticket."
- Gerar e testar os áudios (vozes Julia e Daniel)
- Funcionamento offline
- Acessibilidade, testes em vários celulares, checkout e liberação de acesso
- Miles (fase 2)
