# Fontes e referências das lendas

Atualizado em 30/11/2026. **Não se pode afirmar que as 60 histórias foram verificadas.**
Nesta etapa, 4 lendas receberam fontes conferidas por leitura direta da página; as demais
continuam sem referência. Folclore tradicional, lendas urbanas e ficções declaradas (filmes,
creepypastas) são tipos diferentes de material: a origem de cada lenda no catálogo já indica
isso (ex.: "Ficção cinematográfica", "Folclore digital", "Mitologia clássica").

## Fontes verificadas (incluídas no catálogo)

Ficam no campo opcional `fontes` de `public/lendas-ra.json` e aparecem de forma discreta no
fim do relato (face 2) da carta, dentro do livro. Data de consulta: 30/11/2026.

| Lenda | Fonte (instituição/autor) | URL | Afirmações do texto sustentadas | Correções / pendências |
| --- | --- | --- | --- | --- |
| Kiyohime (`kiyohime`) | *Dōjōji engi emaki*, coleção de narrativas ilustradas medievais — Museu de História da Província de Hyogo | <https://rekihaku.pref.hyogo.lg.jp/en/digital_museum/ebanashi/sakuhin/st0004> | Kiyohime se apaixona pelo monge Anchin em peregrinação; ele promete voltar e não volta; ela se torna serpente; ele se esconde no sino de Dōjōji; ela envolve o sino e ele morre queimado. | Nenhuma correção. A fonte diz que o próprio Anchin baixou o sino; o texto diz que os monges o esconderam (variação comum entre versões). |
| As Sereias de Odisseu (`as-sereias-de-odisseu`) | Homero, *Odisseia*, canto 12, trad. A. T. Murray — Perseus Digital Library, Tufts University | <https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0136:book=12> | O canto das sereias leva quem o ouve à morte; cera nos ouvidos dos companheiros; Odisseu amarrado ao mastro. | Nenhuma. |
| Negrinho do Pastoreio (`negrinho-do-pastoreio`) | TAMBARA, Elomar. "A leitura escolar como construção ideológica: o caso na lenda do Negrinho do Pastoreio (1857-1906)". *Revista História da Educação* (ASPHE/UFRGS) | <https://seer.ufrgs.br/index.php/asphe/article/view/29202> | Versões da lenda com o formigueiro e Nossa Senhora; cristianização da lenda e versão de João Simões Lopes Neto, que entrou nos currículos escolares do RS. | O artigo cita, nas versões analisadas, um cavalo e um novilho; o texto do catálogo fala em "cavalos". Sem correção necessária. |
| O Flautista de Hamelin (`o-flautista-de-hamelin`) | Prefeitura de Hameln — comunicado "Gute Nachricht von der Deutschen UNESCO-Kommission" | <https://www.hameln.de/fileadmin/media/Dokumente/Immaterielles_Kulturerbe/Gute_Nachricht.pdf> | Apenas que a Rattenfängersage é tradição viva de Hameln, incluída na lista nacional alemã de patrimônio imaterial. | **Pendente:** a frase "O Museu de Hamelin preserva documentos sobre uma tradição que associa o desaparecimento de 130 crianças ao ano de 1284" não é sustentada por essa fonte. Manter até encontrar fonte do museu ou da crônica, ou reescrever. |

## Buscas feitas sem fonte utilizável (pendentes)

| Lenda | Fonte candidata | Por que não foi incluída |
| --- | --- | --- |
| Baba Yaga | Encyclopaedia Britannica, "Baba Yaga" — <https://www.britannica.com/topic/Baba-Yaga> | Página bloqueou a leitura automática (HTTP 403); conteúdo não conferido. |
| Tamamo-no-Mae (Sesshō-seki) | Smithsonian Magazine, nota sobre a pedra partida em 2022 — <https://www.smithsonianmag.com/smart-news/ancient-japanese-stone-said-to-contain-demon-cracks-open-180979729/> | HTTP 403 na leitura; conteúdo não conferido. |
| Licaão | Ovídio, *Metamorfoses* I.163 ss. (Perseids/Tufts) — <https://fgh.perseids.org/read/latinLit/phi0959/phi006/perseus-eng3/1.163> | Servidor indisponível (HTTP 502 duas vezes). Reconsultar. |
| Boitatá | Carta de José de Anchieta (1560) | Nenhuma edição online identificável encontrada na busca; o texto do catálogo cita o registro de 1560 sem referência. |
| Meng Jiangnü | Inscrição no patrimônio imaterial nacional da China | Não localizada fonte institucional nesta etapa. |

## Menções já presentes nos textos (a confirmar)

| Nº | ID | Menção | Falta |
| --- | --- | --- | --- |
| 1 | `loira-do-banheiro` | "Uma reportagem da Folha de S.Paulo, publicada em 2024, entrevistou um historiador…" | Título, data e URL. |
| 24 | `the-crying-boy` | "reportagem publicada pelo jornal The Sun em setembro de 1985" | Referência da edição. |

As outras 51 lendas não têm fonte nem pesquisa registrada. Próximo passo: consultar
Câmara Cascudo (*Dicionário do Folclore Brasileiro*) e instituições como Fundaj/IPHAN para as
brasileiras; Perseus/Theoi para as clássicas; e registrar apenas o que for lido e conferido.

## Como registrar uma fonte

Em `public/lendas-ra.json`, na lenda:

```json
"fontes": [
  { "titulo": "Título — instituição ou autor", "url": "https://endereco-real", "nota": "o que ela sustenta; data de consulta" }
]
```

Depois rode `npm start` (ou `node scripts/sincronizar-catalogo.mjs`) e execute
`database/02_catalogo.sql` no pgAdmin. Nenhuma migration é necessária (o campo fica em
`attributes`). Não use resultado de busca como comprovação: abra a página e confira o trecho.
