# Rastreamento do Radar Frente-Mar (GTM)

O site já envia os eventos para o `dataLayer` e controla o consentimento (LGPD + Google Consent Mode v2).
Falta criar as contas, colar os IDs e importar o contêiner.

## 1. GTM no site

Já está ligado: contêiner `GTM-TR3NRR6Z`, em `public/js/config.js`, carregando em todas as páginas.

## 2. Importar o contêiner

GTM → Administrador → Importar contêiner → `radar-frente-mar-gtm.json` → espaço de trabalho novo → **Mesclar**.

Depois, em **Variáveis**, troque os valores de exemplo:

| Variável | Onde pegar |
|---|---|
| CONST - GA4 Measurement ID (`G-…`) | GA4 → Administrador → Fluxos de dados → Web |
| CONST - Google Ads Conversion ID (`AW-…`) | Google Ads → Metas → Conversões → ação → Configurar a tag |
| CONST - Google Ads Label - Lead | Rótulo da ação de conversão "Lead" (formulário) |
| CONST - Google Ads Label - Ferramenta | Rótulo da ação de conversão "Acesso à ferramenta" |
| CONST - Meta Pixel ID | Gerenciador de Eventos da Meta → Fontes de dados |

Teste em **Visualizar** e publique.

## 3. Eventos que o site envia

| Evento | Quando | Parâmetros |
|---|---|---|
| `page_view` | Toda página carregada | `page_type` (home, projeto, legal), `page_path`, `page_location`, `page_title` |
| `form_open` | Abre o pop-up "Enviar os dados do meu imóvel" | `form_name` |
| `generate_lead` | Formulário enviado com sucesso (**conversão**) | `form_name`, `lead_id` (protocolo) |
| `form_error` | Falha no envio | `form_name` |
| `ferramenta_click` | Clique em qualquer botão que leva ao Radar Avalia, Lar Perfeito ou Diagnóstico (**conversão**) | `tool_name`, `link_url`, `click_location`, `click_text` |
| `contact_click` | Clique em WhatsApp, Instagram ou YouTube | `contact_channel` (whatsapp, instagram, youtube), `click_location` |
| `consent_update` | Pessoa escolhe no banner de cookies (ou volta com escolha salva) | `consent_analytics`, `consent_marketing` |

## 4. O que o contêiner já tem

- **Google Analytics 4:** Google tag + eventos acima e vídeos do YouTube incorporados (início, 25/50/75%, fim).
- **Google Ads (inclui campanhas no YouTube):** Conversion Linker, conversão de lead, conversão de acesso à ferramenta, remarketing.
- **Meta (Facebook e Instagram):** Pixel com PageView, Lead, Contact e evento personalizado AcessoFerramenta.

O YouTube não tem pixel próprio. Anúncios no YouTube são medidos pelas conversões do Google Ads, e o canal pode ser vinculado ao Google Ads para públicos de quem viu os vídeos.

No GA4, marque `generate_lead` e `ferramenta_click` como **eventos principais (conversões)**.

## 5. Consentimento

- Padrão: análise e anúncios negados até a pessoa escolher.
- As tags do Google respeitam o Consent Mode sozinhas.
- As tags da Meta exigem `ad_storage` e `ad_user_data` (configurado em cada tag) e só disparam depois do aceite de marketing.
- Mudou a política de cookies? Aumente `consentVersion` em `config.js` para pedir a escolha de novo.

## 6. Recomendado depois

- API de Conversões da Meta (servidor) e conversões otimizadas do Google Ads, para não depender só do navegador.
- Se usar domínio próprio, atualize `canonical`, `sitemap.xml` e `robots.txt` (hoje apontam para radarfrentemar.vercel.app).
