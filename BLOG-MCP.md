# Blog do Radar Frente-Mar via MCP

O blog é alimentado por um servidor MCP que roda no próprio site. O Claude escreve, revisa e publica os artigos por ele, e as páginas ficam no ar na hora.

- Lista: `https://radarfrentemar.vercel.app/blog` (com filtro por categoria e paginação)
- Artigo: `https://radarfrentemar.vercel.app/blog/<slug>`
- RSS: `/blog/rss.xml` · Sitemap com os artigos: `/sitemap.xml`
- A home mostra os 3 últimos artigos publicados. Sem nenhum artigo, a seção some.

## 1. Configuração na Vercel (uma vez)

| Variável | O que é |
|---|---|
| `DATABASE_URL` | Conexão do Postgres (Neon) onde os posts ficam guardados. A tabela é criada sozinha no primeiro uso. |
| `MCP_TOKEN` | Senha do MCP. Uma sequência longa e aleatória. Quem tiver o token consegue publicar no blog. |
| `SITE_URL` (opcional) | Domínio final, ex.: `https://radarfrentemar.com.br`. Padrão: radarfrentemar.vercel.app. |

Depois de criar ou mudar variáveis, publique o site de novo.

## 2. Conectar no Claude

**Claude (app, web ou celular):** Configurações → Conectores → Adicionar conector personalizado

- Nome: `Blog Radar Frente-Mar`
- URL: `https://radarfrentemar.vercel.app/mcp/<MCP_TOKEN>`

**Claude Code (terminal):**

```
claude mcp add --transport http radar-blog https://radarfrentemar.vercel.app/api/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```

Não compartilhe a URL com o token: ela dá acesso de escrita ao blog.

## 3. Ferramentas do MCP

| Ferramenta | Faz |
|---|---|
| `guia_editorial` | Entrega o tom de voz do Brand Book, a estrutura e as regras do blog |
| `listar_posts` | Lista artigos (todos, publicados ou rascunhos) |
| `ler_post` | Traz um artigo completo pelo slug |
| `criar_post` | Cria um artigo (rascunho por padrão) e devolve o link de prévia |
| `atualizar_post` | Edita campos; `novo_slug` muda a URL |
| `publicar_post` | Publica agora ou agenda (`publicado_em` no futuro) |
| `despublicar_post` | Tira do ar sem apagar |
| `excluir_post` | Apaga de vez (exige `confirmar: true`) |
| `listar_imagens` | Fotos do acervo do site para capa |

O link de prévia de um rascunho só abre aquele rascunho e não aparece no Google.

## 4. Automação (exemplo de tarefa agendada)

Crie uma tarefa agendada no Claude (por exemplo, toda segunda às 8h) com o conector ligado e este pedido:

> Use o conector Blog Radar Frente-Mar. Chame guia_editorial e listar_posts. Escolha uma pauta sobre o mercado frente-mar da Meia Praia que ainda não foi coberta. Pesquise fontes públicas e recentes (IBGE, FipeZap, prefeitura de Itapema, notícias regionais) e só use números que tenham fonte. Escreva o artigo seguindo o guia, com capa de listar_imagens, e crie como rascunho com todas as fontes. No fim, me mande o título, o resumo e o link de prévia.

Para publicar direto sem revisão, troque o final por "e publique com publicar_post". O recomendado é revisar a prévia antes, porque o texto sai com o nome do Esdras e da Carol.

## 5. Rodar localmente

`npm install` e `npm start`. Sem `DATABASE_URL`, os posts ficam em `data/posts.json`. O MCP local fica em `http://localhost:3000/api/mcp` e, sem `MCP_TOKEN`, não pede senha.

Mudou o menu ou o rodapé do site? Rode `npm run partials` para as páginas do blog acompanharem.
