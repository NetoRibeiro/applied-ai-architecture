# Suporte a Espanhol (pt + es)

## Intenção

O site e a trilha completa (32 semanas) passam a atender falantes de português
e de espanhol (Espanha e América Latina). Tudo é construído na branch
`feat/i18n-es`; o espanhol só fica disponível depois do merge na `main`.

## Decisões

- **Variante:** espanhol neutro, tratamento por "tú", sem regionalismos
  ("computadora"/"ordenador" evitados em favor de "equipo"/"dispositivo").
  Termos técnicos seguem em inglês, como no português.
- **URLs:** português continua sem prefixo (`/`, `/curriculo`, `/semana/01`).
  Espanhol usa `/es` com slugs próprios: `/es`, `/es/curriculo`,
  `/es/semana/01`, `/es/labs`, `/es/mapa-del-sitio`, `/es/privacidad`,
  `/es/logbook`, `/es/gobernanza`, `/es/cuenta`. Tabela única em
  `src/i18n/routes.ts`, usada pelo React e pelo `seo.ts`.
- **SEO:** cada página entrega `<html lang>`, `hreflang` (pt-BR, es, x-default)
  e canonical próprio; o sitemap lista as duas línguas.
- **Arquivos de conteúdo:** ao lado do original, com sufixo `.es`:
  `Semana-01-Conceitos.es.md`, `semana_01_exercicio.es.ipynb`,
  `semana_01_gabarito.es.ipynb`, `README.es.md`, `PLANO_DE_ESTUDO.es.md`,
  `ADR-template.es.md`, `RFC-template.es.md`. Marcador de lacuna nos
  notebooks em espanhol: `# [TU CÓDIGO AQUÍ]`.
- **Servidor:** as APIs aceitam `?lang=es`; o servidor escolhe o arquivo
  `.es` e cai no português se ele não existir.
- **Interface:** textos de cada componente num objeto `{ pt, es }` no próprio
  componente; o TypeScript (`npm run lint`) falha se faltar uma chave em uma
  das línguas.
- **Preferência:** a URL manda. A escolha fica no `localStorage`; na primeira
  visita, navegador em espanhol abre a versão `/es`.
- **Privacidade:** a versão em espanhol cobre GDPR (Espanha/UE) e leis
  latino-americanas de forma geral. Precisa de revisão jurídica antes do merge.
- **Sincronia:** `scripts/check-i18n.ts` lista arquivos `.es` faltando ou mais
  antigos (pelo git) que o original em português.

## Abordagens consideradas

1. **`/es/` + arquivos `.es` ao lado do original** (escolhida): SEO nas duas
   línguas e a semana continua com seus arquivos juntos.
2. Mesmas URLs com idioma na preferência: simples, mas o Google só indexa o
   português.
3. Árvore `es/` espelhando o repositório: fácil desalinhar as versões.

## Fora do escopo

- Labs interativos traduzidos ficam no mesmo esquema de textos por componente.
- Validação dos notebooks em espanhol no Colab: os gabaritos `.es` mantêm o
  código igual ao português; só textos, comentários, strings e corpora mudam.
  A coluna de validação ES no plano registra o que foi conferido.
