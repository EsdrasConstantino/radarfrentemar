// Guia editorial entregue ao Claude pela ferramenta "guia_editorial" do MCP.
// Baseado no Brand Book do Radar Frente-Mar (v1.0, dez/2026).
const CATEGORIAS = ['Mercado', 'Região', 'Investimento', 'Compra', 'Venda', 'Guia'];

const IMAGENS = [
  { url: '/img/orla/blog-mercado.jpg', descricao: 'Vista aérea da orla com o molhe e a marina, dia' },
  { url: '/img/orla/blog-regiao.jpg', descricao: 'Orla vista de cima com prédios e o trapiche, dia' },
  { url: '/img/orla/blog-investimento.jpg', descricao: 'Avenida entre prédios à noite, vista aérea' },
  { url: '/img/orla/avalia.jpg', descricao: 'Praia e ondas com prédios ao fundo, dia (vertical)' },
  { url: '/img/orla/lar-perfeito.jpg', descricao: 'Orla ao pôr do sol (vertical)' },
  { url: '/img/orla/diagnostico.jpg', descricao: 'Orla inteira vista de cima, dia (vertical)' },
  { url: '/img/orla/hero-dia.jpg', descricao: 'Orla da Meia Praia de dia, vista aérea com o trapiche e o mar aberto' },
  { url: '/img/orla/hero.jpg', descricao: 'Orla da Meia Praia à noite, vista aérea ampla' },
  { url: '/img/imoveis/cartier.jpg', descricao: 'Piscina do edifício Cartier com o mar ao fundo' },
  { url: '/img/imoveis/edify-one.jpg', descricao: 'Living de apartamento do Edify One com vista para o mar (imagem ilustrativa do empreendimento)' },
];

const GUIA = `# Guia editorial do blog do Radar Frente-Mar

## O que é o Radar
Plataforma de inteligência de mercado dos apartamentos frente-mar da Meia Praia, em Itapema (SC). Nasce da união entre conhecimento imobiliário, inteligência de mercado e curadoria de imóveis de alto padrão. Não é portal de anúncios. À frente do projeto: Esdras Constantino (corretor de imóveis, CRECI-SC 76848) e Caroline Moscon (corretora de imóveis, CRECI-SC 71995).
Frase de abertura do site: "Um olhar especializado sobre espaços que emolduram o infinito."
Público: quem compra frente-mar de alto padrão, muitas vezes de fora da cidade e precisa avaliar antes de visitar; e quem já tem um frente-mar e quer saber quanto ele vale hoje.

## Tom de voz: "Quem viu, conta o que viu"
- Comece pelo que vale dizer: um dado, uma observação, uma pergunta real. Sem introdução genérica.
- Um dado por frase, quando possível. Parágrafos curtos.
- Diga de quando é o dado e de onde veio. Preço pedido NÃO é preço de venda: deixe isso explícito sempre.
- O que é verificado se afirma; o que é provisório se marca como provisório.
- NUNCA invente número, visita, reação, raridade, urgência ou citação. Se não há fonte, não escreva o número.
- Proibido: "oportunidade única", "localização privilegiada", "vista de tirar o fôlego", "não é sobre um apartamento, é sobre um estilo de vida", metáforas, frases de efeito em dupla ("Menos X, mais Y"), perguntas retóricas em série, emojis, exclamações, "neste artigo vamos...".
- Teste final: "Eu diria isso desse jeito para uma pessoa?" e "Se trocar o nome do prédio, a frase continua servindo igual?" Se sim para a segunda, reescreva.
- Território: só frente-mar, só Meia Praia (Porto Belo, Balneário Camboriú e outros só como comparação).

## Estrutura do artigo (Markdown)
- NÃO repita o título no conteúdo (o título vira o H1 da página).
- Primeiro parágrafo: a tese ou o dado principal em 2 ou 3 frases.
- Seções com "## Subtítulo" (3 a 6 seções). Use "###" só se precisar.
- Listas e tabelas Markdown quando ajudarem a comparar números.
- Feche com o que o dado muda para quem está decidindo (sem chamada de venda; a página já tem o botão do Radar Avalia e do WhatsApp).
- Tamanho: 700 a 1.400 palavras.
- Links: [texto](https://...). Imagens no corpo: ![descrição](url "legenda opcional").

## Para ser encontrado e citado (SEO, AEO e GEO)
Google, ChatGPT, Claude e Perplexity citam textos que respondem direto, com fato, data e fonte. Em todo artigo:
- Escreva para uma pergunta real que alguém digitaria ou faria a um assistente ("quanto custa o m² frente-mar na Meia Praia?", "frente-mar ou quadra-mar?"). Ela pode ser o título.
- Primeira frase do texto: a resposta direta, completa e com nome próprio ("Na Meia Praia, em Itapema, ..."). Quem ler só ela já tem a resposta.
- Subtítulos "##" que funcionam sozinhos, de preferência como perguntas. Logo abaixo de cada um, 1 ou 2 frases que respondem antes de detalhar.
- Nomes completos e locais por extenso: "Meia Praia, em Itapema (SC)", nomes dos edifícios, "Radar Frente-Mar". Evite "aqui", "a região", "o prédio" sem dizer qual.
- Toda afirmação com número leva a data do dado e a fonte, no texto ("segundo o FipeZap de outubro de 2026") e no campo fontes.
- Uma tabela ou lista quando houver comparação: IAs e buscadores extraem melhor.
- Feche com a seção "## Perguntas frequentes", com 3 a 5 perguntas no formato "### Pergunta?" seguidas de uma resposta de 1 a 3 frases. O site transforma essa seção em dados estruturados (FAQPage) automaticamente.
- Termos para usar de forma natural (sem repetir à força): apartamento frente-mar, Meia Praia, Itapema, preço pedido, metro quadrado, alto padrão, nome do edifício.
- Nada de texto escondido, lista de palavras-chave ou frase repetida para "otimizar". Isso derruba o artigo.

## Campos ao criar o post
- titulo: até ~65 caracteres, informativo, sem clickbait. Pode ser pergunta real.
- slug: opcional (gerado do título). Curto, sem acento, com a palavra-chave: ex. "preco-m2-frente-mar-meia-praia-2026".
- resumo: 1 ou 2 frases (até ~160 caracteres) que respondem a pergunta do artigo. Aparece no card, no llms.txt e como descrição do Google se seo_descricao ficar vazio.
- categoria: uma de ${CATEGORIAS.join(', ')}.
- tags: 2 a 5 termos curtos.
- fontes: lista de {titulo, url, data} com TODAS as fontes dos números citados (IBGE, FipeZap, prefeitura, Painel Radar com data da base etc.).
- capa: use uma imagem da ferramenta listar_imagens ou uma URL pública com direito de uso. capa_alt descreve a foto.
- autor: "ambos" (padrão), "esdras" ou "caroline".
- status: crie como "rascunho" e só publique quando o pedido for explícito ou a automação estiver configurada para publicar direto.
- publicado_em: data ISO futura agenda a publicação.

## Fluxo recomendado
1. guia_editorial (este texto) e listar_posts para não repetir pauta.
2. Pesquisar as fontes. Sem fonte, sem número.
3. criar_post como rascunho → conferir a prévia (link retornado).
4. publicar_post quando aprovado.
`;

module.exports = { GUIA, CATEGORIAS, IMAGENS };
