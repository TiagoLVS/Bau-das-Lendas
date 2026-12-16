# Fontes e referências das lendas

Atualizado em 16/12/2026. As **60 lendas** do catálogo têm pelo menos uma fonte (81 referências no total: 77 da integração de 15/12 e 4 do fechamento de 16/12). Isso
**não** significa que as 60 histórias foram integralmente verificadas: muitas fontes sustentam só uma variante, o
contexto ou a circulação de um boato, e várias foram consultadas apenas pelo resumo. A coluna “Nível de consulta”
diz o que foi lido de fato.

Base desta etapa: o documento de pesquisa *Referências para as lendas pendentes* (15/12/2026, feito sobre o commit
`a493ffc`), relacionado ao catálogo **pelo ID estável**, mais as conferências próprias desta integração (15/12/2026) e do
fechamento das atribuições (16/12/2026).

## Onde ficam e como aparecem

- Campo `fontes` de `public/lendas-ra.json`: lista de `{ titulo, url, nota }`. O sincronizador
  (`node scripts/sincronizar-catalogo.mjs`) leva o campo a `src/data/lendas.ts` e a `database/02_catalogo.sql`
  (coluna `attributes`); nenhuma migration é necessária.
- Na carta de duas faces (Álbum e câmera), o verso tem o controle discreto **Fontes**, fechado por padrão. Aberto,
  mostra o título com link e, abaixo, a **nota**: o que a fonte sustenta, o limite e o nível da consulta. O painel
  abre por cima do relato, dentro da carta, e rola se for longo; tocar nele não vira a carta.
- A nota usa estas fórmulas:
  - “Texto/Trecho conferido em 15/12/2026” (ou 16/12/2026): lido nesta integração;
  - “Trecho(s) consultado(s) (pesquisa de 15/12/2026)”: passagem lida na pesquisa anexada;
  - “Resumo e metadados (pesquisa de 15/12/2026)”: só o resumo; não sustenta detalhes além dele;
  - “fonte contextual”: não sustenta o enredo, só o contexto.

## Conferências feitas nesta integração (15/12/2026)

- **Endereços:** os links foram testados (os DOIs, pela página de destino do artigo). Respondem normalmente, salvo: bloqueio a acesso automatizado (HTTP 403)
  em Zócalo, PBS Hawaiʻi, Wayne State, Zennor, Utrecht (por isso o artigo usa o DOI), Atlas Obscura, The Ghost In My
  Machine, UW Press e IIAS; tempo esgotado em `ojs.uel.br` (os artigos usam o DOI, que redireciona para lá), no
  arquivo de Guanajuato e no turismo do Rajastão; o boletim da NZTA entra em redirecionamento infinito. Essas
  páginas ficaram com a consulta da pesquisa anexada.
- **Mount Victoria (1931):** conferido na ficha oficial dos tribunais da Nova Zelândia (morte em 1931, corpo nas
  escavações do túnel, Coats condenado e executado em 17/12/1931) e na reportagem da 1News (buzinas).
- **Flautista:** a página da cidade de Hameln com a versão dos Grimm traz 1284 e as 130 crianças.
- **Tamamo-no-Mae:** o texto da Agência de Turismo do Japão (Nasu) sustenta a versão de nove caudas e a Sesshō-seki;
  o artigo da Nippon.com (Kagawa Masanobu) diz que as nove caudas são do período Edo e que versões antigas têm duas.
- **Umibōzu:** o verbete BYU Bakemono sustenta o pedido de balde/barril e a saída de entregar um sem fundo.
- **La Ursa:** o PDF do catálogo do CNFCP abre e trata das La Ursas nas p. 15–16. O título do artigo de Marília
  Santos foi completado com o título publicado.
- **Kappa:** o PDF antigo do periódico responde 404; ficou a cópia da Biblioteca Nacional do Japão. Em 15/12 a página
  dela não abriu por acesso automatizado; em 16/12 o PDF baixado pela NDL foi conferido (ver abaixo).

## Fechamento das atribuições (16/12/2026)

Cinco frases atribuíam algo a uma reportagem, a um registro ou a um órgão sem fonte cadastrada. Cada uma ganhou fonte
lida ou foi reescrita retirando só a atribuição; a narrativa amparada pelas fontes existentes ficou igual.

| Lenda | Afirmação | Resultado |
| --- | --- | --- |
| Loira do Banheiro | Reportagem da Folha de S.Paulo (2024) com historiador; incêndio de 1916 | **Reescrito.** A reportagem não foi localizada (uma busca achou só republicações sem data confiável) e o plano de turismo de Guaratinguetá, lido em PDF, não fala de incêndio em 1916. As duas frases saíram; o resumo não as citava. |
| Boitatá | “Registro de 1560” (campo origem) | **Fonte acrescentada:** carta de Anchieta de 31/05/1560, em tradução portuguesa publicada no *Digesto Econômico* n. 477 (2014), p. 39: “baêtatá, isto é ‘coisa de fogo’”, que aparece de noite e ataca os índios. O original latino não foi lido. A versão do relato continua creditada a Simões Lopes Neto. |
| Procissão das Almas | “aparece em fontes [...] incluindo a Secretaria de Estado da Cultura” | **Fonte acrescentada:** página *Procissão dos Penitentes* do portal da Secretaria de Estado da Cultura de Goiás, seção “Lendas” (vela entregue pelo encapuzado, osso humano na gaveta). Relato mantido. |
| Meng Jiangnü | “reconhecida como patrimônio cultural imaterial na China” | **Fonte acrescentada e frase precisada:** ficha da lista **nacional** chinesa (ihchina.cn, item I-8, literatura popular; a ficha lida é a extensão de 2014 para Laiwu, Shandong). Não é lista da UNESCO. O relato agora diz “consta da lista nacional de patrimônio cultural imaterial da China”. |
| Kuldhara | “protegidas pelo patrimônio histórico” | **Reescrito:** “As ruínas existem e recebem visitantes.” Uma busca não achou o ato de proteção (notificação estadual ou lista do ASI); uma reportagem e uma petição judicial falam em proteção, mas não são o ato formal. Não foi afirmado que o lugar *não* é protegido. |

Em seguida, no mesmo dia, as duas ações que restavam foram fechadas:

- **Kappa:** o PDF baixado pela NDL (`dl.ndl.go.jp/view/prepareDownload?itemId=info:ndljp/pid/10209528`, 24 p.) é o
  artigo de Foster em *Asian Folklore Studies* v. 57 (1998), p. 1–24. A p. 4 traz a versão de Okayama exatamente como
  o relato: menino desconhecido, desafio de sumô, água no prato da cabeça, crianças sacodem a cabeça, o Kappa imita,
  derrama a água e vai embora sem forças (Foster cita Ishikawa 1985). A nota deixou de ser “referência do autor”. O
  link cadastrado continua o permanente (`dl.ndl.go.jp/pid/10209528`).
- **Hachishakusama:** o artigo de Asari Itsuki (朝里樹) na web ムー diz que o primeiro relato foi postado em
  **26/08/2008**, na thread “死ぬほど洒落にならない怖い話を集めてみない？196” do fórum de ocultismo do 2channel. Isso
  sustenta o “publicada em 2008” da origem da carta. A página não mostra a data de publicação do artigo. O texto também
  confirma o “ぽぽぽ”, os avós e o quarto vedado.

O **Umibōzu** saiu das decisões: o verbete da BYU (conferido em 15/12) atribui ao próprio Umibōzu o pedido do
recipiente e a saída do recipiente sem fundo, e o relato não menciona funayūrei.

## Tabela das 60 lendas

A coluna “Observação” usa os mesmos rótulos das seções seguintes: **Ação** (algo a fazer), *Limite* (o que a fonte
não cobre, registrado e sem tarefa), *Candidata* (pesquisa futura opcional) e *Tipo de fonte* (só descreve a fonte).

| Nº | Lenda (ID) | Fonte principal | Tipo · papel | Nível de consulta | Alteração de conteúdo | Observação |
| ---: | --- | --- | --- | --- | --- | --- |
| 01 | Loira do Banheiro (`loira-do-banheiro`) | [BATISTA, Sunair Pereira Fonseca. Práticas de letramento literário a partir de narrativas o (+1)](https://profletras.ufrn.br/wp-content/uploads/2025/08/SUNAIR-PEREIRA-FONSECA-BATISTA.pdf) | Dissertação · enredo | trecho/texto (pesquisa) | 16/12: retirados o incêndio de 1916 e a reportagem da Folha de 2024 (não localizados). | Limite: a urna de vidro é atribuída à tradição; o plano municipal fala em velório na casa da mãe até o túmulo ficar pronto. |
| 02 | Saci Pererê (`saci-perere`) | [COSTA, Andriolli. O Saci centenário: uma análise mitocrítica de Saci Pererê – resultado de](https://doi.org/10.5433/boitata.2021v16.e42406) | Artigo acadêmico · enredo | resumo/metadados | Relato e resumo: “Ele não mata ninguém” → “nas histórias mais conhecidas, prefere a travessura”; relato cita o lado castigador. | — |
| 03 | Negrinho do Pastoreio (`negrinho-do-pastoreio`) | [TAMBARA, Elomar. A leitura escolar como construção ideológica: o caso da lenda do Negrinho](https://seer.ufrgs.br/index.php/asphe/article/view/29202) | Artigo acadêmico · enredo | texto conferido em 30/11/2026 | — | — |
| 04 | Ana Jansen (`ana-jansen`) | [ABRANTES, Elizabeth Sousa. A Senhora do Maranhão: Ana Jansen em São Luís do século XIX](https://doi.org/10.18764/2966-1196v3n1e29849) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | — | — |
| 05 | A Boneca da Xuxa (`a-boneca-da-xuxa`) | [BRUM, Lucas Pacheco. Imagens de referência: uma trama entre cultura visual e a educação da (+1)](https://repositorio.unb.br/handle/10482/24513) | Dissertação · enredo | trecho/texto (pesquisa) | — | — |
| 06 | A Faca do Fofão (`a-faca-do-fofao`) | [OLIVEIRA, Larissa Nascimento Lopes de. Gestos nostálgicos na televisão brasileira](https://repositorio.ufpb.br/jspui/handle/123456789/22808) | Dissertação · enredo | trecho/texto (pesquisa) | — | — |
| 07 | A Gangue dos Palhaços (`a-gangue-dos-palhacos`) | [RECORD. Terrores Urbanos: A Gangue dos Palhaços, 8 jan (+1)](https://recordtvjapan.com/record/2019/01/08/terrores-urbanos-a-gangue-dos-palhacos/) | Adaptação televisiva · enredo | trecho/texto (pesquisa) | — | Tipo de fonte: adaptação televisiva e jornalismo, sem artigo acadêmico específico. |
| 08 | O ET de Varginha (`o-et-de-varginha`) | [FUNDAÇÃO CULTURAL DO MUNICÍPIO DE VARGINHA. Processo de registro de bem imaterial: O Caso  (+1)](https://turismo.varginha.mg.gov.br/wp-content/uploads/2024/05/DOSSIE-DE-REGISTRO-CASO-ET-DE-VARGINHA.pdf) | Dossiê de patrimônio cultural · enredo | trecho/texto (pesquisa) | — | — |
| 09 | Romãozinho (`romaozinho`) | [ANJOS, Ana Carolina Costa dos; BIANO, Vanilza de Aguiar; VIEIRA, Paulo Alberto dos Santos.](https://abpnrevista.org.br/site/article/view/1729) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 10 | A Procissão das Almas (`a-procissao-das-almas`) | [MARTINS FILHO, José Reinaldo Felipe. Mística e espiritualidade vivencial na literatura de  (+1)](https://doi.org/10.18224/cam.v21i2.13379) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | 16/12: fonte da Secretaria de Estado da Cultura de Goiás acrescentada; relato mantido. | Limite: a página da Secretaria não tem data; nela o encapuzado volta na semana seguinte (no relato, no dia seguinte). |
| 11 | Bárbara dos Prazeres (`barbara-dos-prazeres`) | [FORNI, Luísa da Silva. Bárbara dos prazeres: um caso de infanticídio no Rio de Janeiro Oit](https://www.encontro2024.rj.anpuh.org/anais/trabalhos/lista) | Trabalho acadêmico · enredo | resumo/metadados | — | Limite: texto integral do trabalho não lido (PDF não abriu na pesquisa). |
| 12 | Homem do Saco (`homem-do-saco`) | [PIRES, Flávia. Ser adulta e pesquisar crianças: explorando possibilidades metodológicas na](https://doi.org/10.1590/S0034-77012007000100006) | Artigo acadêmico · contexto | trecho/texto (pesquisa) | — | Limite: fonte contextual. |
| 13 | Boitatá (`boitata`) | [BERTUSSI, Lisana. Simões Lopes Neto: lendas e mitos gaúchos (+2)](https://doi.org/10.5433/boitata.2006v1.e30670) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | Relato e resumo creditam a versão de Simões Lopes Neto (“A Mboitatá”, 1913); “muitas” → “outras versões”. 16/12: carta de Anchieta (1560) cadastrada para a origem. | Limite: carta de 1560 lida em tradução (Digesto Econômico), não no original latino; conto de 1913 só pelo registro bibliográfico. |
| 14 | La Ursa (`la-ursa`) | [CNFCP/IPHAN. Entre máscaras e gigantes: Os Juliões do carnaval de Olinda (+1)](https://www.gov.br/iphan/pt-br/unidades-especiais/centro-nacional-de-folclore-e-cultura-popular/CatlogoOnlineSAP214.pdf) | Catálogo de instituição pública · enredo | texto conferido nesta integração | — | — |
| 15 | Almamula (`almamula`) | [DÍAZ LEDESMA, Lucas Gabriel. Magia, desposesión y poder soberano: análisis de relaciones d](https://sedici.unlp.edu.ar/handle/10915/102250) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 16 | El Hombre Caimán (`el-hombre-caiman`) | [ACEVEDO-MERLANO, Álvaro-Alfonso; LLINAS-PIZARRO, Raiza-Andrea; MARTINEZ-CASTIBLANCO, Danny](https://funjdiaz.net/folklore/07ficha.php?ID=4557&NUM=455) | Pesquisa etnográfica · enredo | trecho/texto (pesquisa) | — | — |
| 17 | A Ilha das Bonecas (`a-ilha-das-bonecas`) | [VARGAS BALDERAS, Dalinka Belequi; BOLAÑOS RODRÍGUEZ, Ernesto; NAVARRO GALVEZ, Maribel. Bla](https://repository.uaeh.edu.mx/revistas/index.php/MBR/article/download/13531/12147/93209) | Artigo acadêmico · contexto | trecho/texto (pesquisa) | — | Limite: fonte contextual. |
| 18 | A Bruxa de Guadalupe (`a-bruxa-de-guadalupe`) | [GRUPO ZÓCALO. Relatos y Leyendas: La bruja de Guadalupe, el caso que estremeció a Nuevo Le](https://www.zocalo.com.mx/relatos-y-leyendas-la-bruja-de-guadalupe-el-caso-que-estremecio-a-nuevo-leon/) | Jornalismo  · enredo | trecho/texto (pesquisa) | — | Limite: recontagem jornalística, não o boletim policial. Tipo de fonte: sem artigo acadêmico. |
| 19 | A Freira do Hospital de Torreón (`a-freira-do-hospital-de-torreon`) | [EL SIGLO DE TORREÓN (org.). Habla el desierto: leyendas de La Laguna](https://www.torreon.gob.mx/archivo/pdf/libros/39%20Habla%20el%20Desierto%20Leyendas%20de%20la%20Laguna.pdf) | Coletânea de lendas em arquivo público · enredo | trecho/texto (pesquisa) | — | — |
| 20 | María de Ávila (`maria-de-avila`) | [CANCINO VÁZQUEZ, Juan Carlos. La monja ahorcada del Convento de la Concepción: orígenes de](https://archivogeneralgto.guanajuato.gob.mx/biblioteca_digital/boletin/nva_2023/Peldanios-de-la-H.-12.pdf) | Pesquisa histórica · enredo | trecho/texto (pesquisa) | — | — |
| 21 | Slender Man (`slender-man`) | [TOLBERT, Jeffrey A. “The Sort of Story That Has You Covering Your Mirrors”: The Case of Sl](https://semioticreview.com/sr/index.php/srindex/article/view/44) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 22 | Polybius (`polybius`) | [IWANIUK, Phil. Coin-op conspiracy: uncovering Polybius, the arcade’s enduring urban legend](https://www.pcgamesn.com/polybius/polybius-arcade-conspiracy-VR) | Jornalismo especializado · enredo | trecho/texto (pesquisa) | — | Tipo de fonte: sem artigo acadêmico específico. |
| 23 | The Hands Resist Him (`the-hands-resist-him`) | [STONEHAM, Bill. The Hands Resist Him / Haunted](https://stonehamstudios.com/haunted/) | Relato do próprio artista · enredo | trecho/texto (pesquisa) | — | — |
| 24 | Morgan's Corner (`morgan-s-corner`) | [PBS HAWAIʻI. Morgan’s Corner with Stephany Sofos](https://www.pbshawaii.org/the-legend-of-morgans-corner/) | Narrativa oral em emissora pública · enredo | trecho/texto (pesquisa) | — | Limite: episódio da PBS não ouvido. Candidata: Honolulu Magazine. |
| 25 | Annabelle (`annabelle`) | [NEW ENGLAND SOCIETY FOR PSYCHIC RESEARCH (NESPR). Annabelle (+1)](https://warrens.net/annabelle/) | Relato dos próprios divulgadores · enredo | trecho/texto (pesquisa) | — | Limite: fonte principal é parte interessada (NESPR), sem confirmação independente. |
| 26 | As Escadas no Meio da Floresta (`as-escadas-no-meio-da-floresta`) | [BURKART, Gregory. Season 3 of CHANNEL ZERO is Based on This Infamous Creepypasta](https://www.the13thfloor.tv/2018/02/07/season-3-of-channel-zero-is-based-on-this-infamous-creepypasta/) | Jornalismo sobre ficção digital · enredo | trecho/texto (pesquisa) | — | **Decisão editorial (separada):** a carta está no Canadá, mas a creepypasta se apresenta como relato do US Forest Service (EUA). Não alterado. |
| 27 | A Dama Pé-de-Cabra (`a-dama-pe-de-cabra`) | [ALVES, Carla Carvalho. “A Dama Pé-de-Cabra”: entre o histórico e o fantástico](https://doi.org/10.11606/issn.2175-3180.v6i11p48-59) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 28 | Barba Azul (`barba-azul`) | [HENNARD DUTHEIL DE LA ROCHÈRE, Martine; HEIDMANN, Ute. “New Wine in Old Bottles”: Angela C](https://digitalcommons.wayne.edu/marvels/vol23/iss1/3/) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 29 | The Crying Boy (`the-crying-boy`) | [CLARKE, David. Tears for Fears: The Curse of the Crying Boy](https://www.revenantjournal.com/contents/tears-for-fears-the-curse-of-the-crying-boy/) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | — | Limite: a reportagem do The Sun (set./1985) é citada via Clarke; a edição original não foi lida. |
| 30 | Sereias (`sereias`) | [ZENNOR PARISH COUNCIL. The Mermaid of Zennor (versão de William Bottrell, 1873)](https://www.zennor-pc.gov.uk/the-mermaid-of-zennor/) | Fonte literária reproduzida pelo conselho local · enredo | trecho/texto (pesquisa) | — | — |
| 31 | Selkie (`selkie`) | [LE COUTEUR, Peter. Slipping Off the Sealskin: Gender, Species, and Fictive Kinship in Selk](https://doi.org/10.18716/ojs/gefo/2015.2682) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 32 | Leprechaun (`leprechaun`) | [NATIONAL FOLKLORE COLLECTION, UCD. A Story (+1)](https://www.duchas.ie/en/cbes/5084791/5040866/5084876) | Arquivo folclórico · enredo | trecho/texto (pesquisa) | — | — |
| 33 | O Holandês Voador (`o-holandes-voador`) | [ANDEWEG, Agnes. Manifestations of the Flying Dutchman: On Materializing Ghosts and (Not) R](https://doi.org/10.3366/cult.2015.0093) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | — | — |
| 34 | O Flautista de Hamelin (`o-flautista-de-hamelin`) | [STADT HAMELN. The Pied Piper — Brothers Grimm (versão das German Legends) (+1)](https://www.hameln.de/en/thepiedpiper/thepiedpiper/brothers-grimm-pied-piper) | Fonte literária (versão dos Grimm) divulgada pela prefeitura · enredo | texto conferido nesta integração | Relato: frase sobre documentos do museu trocada pela versão dos Grimm (1284, 130 crianças); resumo cita os Grimm. | — |
| 35 | Peter Stumpp (`peter-stumpp`) | [BAILLIE, Nathan. Monstrous Lessons: Peter Stumpp, the Werewolf of Bedburg](https://doi.org/10.32396/usurj.v8i2.723) | Artigo universitário · enredo | resumo/metadados | — | — |
| 36 | This Man (`this-man`) | [THIS MAN. Ever dream this man? (+1)](https://www.thisman.org/) | Site de origem da narrativa digital · enredo | trecho/texto (pesquisa) | — | — |
| 37 | Licaão (`licaao`) | [OVÍDIO. Metamorfoses, livro I, episódio de Licaão (trad](https://www.lykaionexcavation.org/literary-references/metamorphoses-lycaons-lycanthropy/) | Fonte literária clássica · enredo | trecho/texto (pesquisa) | — | — |
| 38 | As Sereias de Odisseu (`as-sereias-de-odisseu`) | [Homero, Odisseia, canto 12 (trad. A](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0136:book=12) | Fonte literária clássica · enredo | texto conferido em 30/11/2026 | — | — |
| 39 | Silverpilen (`silverpilen`) | [GRUNDHAUSER, Eric. The Silver Arrow, the Real Ghost Train Haunting the Stockholm Metro](https://www.atlasobscura.com/articles/the-silver-arrow-the-real-ghost-train-haunting-the-stockholm-metro) | Jornalismo cultural · enredo | trecho/texto (pesquisa) | — | Candidata: registro fotográfico no Stockholmskällan (complementar). |
| 40 | Black Volga (`black-volga`) | [CZUBALA, Dionizjusz. The “Black Volga”: Child Abduction Urban Legends in Poland and Russia](https://www.folklore.ee/FOAFtale/ftn21.pdf) | Pesquisa folclórica · enredo | trecho/texto (pesquisa) | — | — |
| 41 | O Pássaro Negro de Chernobyl (`o-passaro-negro-de-chernobyl`) | [HILL, Sharon A. The Myth of Chernobyl’s Black Bird](https://sharonahill.com/the-myth-of-chernobyls-black-bird/) | Investigação crítica · enredo | trecho/texto (pesquisa) | Relato: parágrafo final sobre a circulação posterior (sem registros de 1986; filme de 2002). Resumo: “lenda surgida anos depois”. | Tipo de fonte: investigação crítica independente, sem artigo acadêmico. |
| 42 | Alyoshenka (`alyoshenka`) | [YEGOROV, Oleg. Alyoshenka the Kyshtym Dwarf: the ‘alien from outer space,’ or boy mutant? ](https://www.rbth.com/lifestyle/328148-alyoshenka-kyshtym-dwarf) | Jornalismo retrospectivo · enredo | trecho/texto (pesquisa) | — | Limite: reportagem, não laudo. Tipo de fonte: sem estudo acadêmico. |
| 43 | Baba Yaga (`baba-yaga`) | [AFANASYEV, Aleksandr. The Baba Yaga (trad](https://sites.pitt.edu/~dash/type0510a.html) | Coletânea tradicional · enredo | trecho/texto (pesquisa) | — | — |
| 44 | Bush Baby (`bush-baby`) | [WASAFIRI. An Interview with Chikodili Emelumadu – Caine Prize Shortlist, 13 jun](https://wasafiri.org/content/interview-chikodili-emelumadu-caine-prize-shortlist/) | Entrevista · contexto | trecho/texto (pesquisa) | — | Limite: fonte contextual; não confirma o choro noturno. |
| 45 | Mamlambo (`mamlambo`) | [WOOD, Felicity. Blood money: An examination of oral narratives concerning wealth-giving sn (+1)](https://www.felicitywood.co.za/books/blood_money.pdf) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | — | — |
| 46 | O Jogo do Elevador (`o-jogo-do-elevador`) | [PETERS, Lucia. On The Elevator Game: The History Of A Modern Urban Legend](https://theghostinmymachine.com/2020/04/27/on-the-elevator-game-the-history-of-an-urban-legend-and-its-real-life-connections-consequences-japan-korea-2ch-minato-ward-elevator-accident-elisa-lam-stay-on-main-cecil-hotel/) | Pesquisa jornalística · enredo | trecho/texto (pesquisa) | — | Limite: a fonte trata de versões japonesas e coreanas; a origem nacional (Coreia do Sul na carta) não fica fechada. |
| 47 | Kuldhara (`kuldhara`) | [RAJASTHAN TOURISM. Kuldhara Village History: A Haunted Village near Jaisalmer](https://www.tourism.rajasthan.gov.in/kuldhara.html) | Fonte oficial de turismo · enredo | trecho/texto (pesquisa) | 16/12: “protegidas pelo patrimônio histórico” → “recebem visitantes” (sem fonte de proteção formal). | Limite: a página de turismo não explica as causas do abandono. |
| 48 | Meng Jiangnü (`meng-jiangnu`) | [IDEMA, Wilt L. (trad.) (+1)](https://uwapress.uw.edu/book/9780295987842/meng-jiangnu-brings-down-the-great-wall/) | Livro de editora universitária · enredo | resumo/metadados | 16/12: “patrimônio imaterial na China” → lista nacional chinesa, com fonte (não UNESCO). | Limite: livro só pela apresentação editorial; ano da primeira inclusão na lista nacional não conferido. |
| 49 | A Maldição de Kayako Saeki (`a-maldicao-de-kayako-saeki`) | [YOO, Jennifer M. Dead Wet Girls versus Monstrous Mothers: The Female “Monster” in Japanese](https://iias.asia/the-newsletter/article/dead-wet-girls-versus-monstrous-mothers-female-monster-japanese-horror) | Divulgação acadêmica · enredo | trecho/texto (pesquisa) | Relato: removida a linha solta “japão”; identifica a franquia Ju-On, de Takashi Shimizu. Resumo: “filmes Ju-On”. | — |
| 50 | Kiyohime (`kiyohime`) | [Dojoji engi emaki — Museu de História da Província de Hyogo](https://rekihaku.pref.hyogo.lg.jp/en/digital_museum/ebanashi/sakuhin/st0004) | Acervo de museu · enredo | texto conferido em 30/11/2026 | — | — |
| 51 | Tamamo-no-Mae (`tamamo-no-mae`) | [JAPAN TOURISM AGENCY. The Legend of the Nine-tailed Fox and the “Killing Stone” (Nasu, Toc (+2)](https://www.mlit.go.jp/tagengo-db/en/R2-00679.html) | Texto oficial de turismo · enredo | texto conferido nesta integração | Relato: versões antigas com duas caudas; as nove caudas se firmam no período Edo. Resumo mantido (nove caudas é a versão adotada). | Candidata: McGrath (2016), recepção literária (contexto). |
| 52 | Kisaragi Station (`kisaragi-station`) | [NIPPON.COM. Japanese Urban Legends from the “Slit-Mouthed Woman” to “Kisaragi Station” (en](https://www.nippon.com/en/articles/-/15901) | Entrevista com pesquisador · enredo | trecho/texto (pesquisa) | — | — |
| 53 | Hachishakusama (`hachishakusama`) | [DEVLIN, Tara A. Hasshaku-sama (+1)](https://www.kowabana.net/2017/10/22/hasshaku-sama-2/) | Tradução de narrativa · enredo | trecho/texto (pesquisa) | 16/12: fonte de Asari (web ムー) para a primeira postagem em 26/08/2008, que sustenta o ano da origem. Relato mantido. | Tipo de fonte: tradução e divulgação, sem artigo acadêmico. Limite: a página de Asari não mostra a data de publicação. |
| 54 | Mary-san (`mary-san`) | [DEVLIN, Tara A. Japanese Urban Legends: Mary-san](https://www.kowabana.net/2018/06/09/mary-san/) | Divulgação de lenda urbana · enredo | trecho/texto (pesquisa) | — | Tipo de fonte: divulgação, sem artigo acadêmico. |
| 55 | Ningen (`ningen`) | [GREENLAND, Felicity; HAYWARD, Philip. Ningen: The generation of media-lore concerning a gi](https://doi.org/10.21463/shima.14.1.10) | Artigo acadêmico · enredo | resumo/metadados | — | — |
| 56 | Umibōzu (`umibozu`) | [BYU LIBRARY. Umibōzu (+1)](https://bakemono.lib.byu.edu/yokai/umibozu) | Verbete de acervo universitário · enredo | texto conferido nesta integração | — | Candidata (opcional): comparação com os funayūrei; não sustenta nem condiciona o episódio da carta. |
| 57 | Kappa (`kappa`) | [FOSTER, Michael Dylan. The Metamorphosis of the Kappa: Transformation of Folklore to Folkl](https://dl.ndl.go.jp/pid/10209528) | Artigo acadêmico · enredo | texto conferido nesta integração | 16/12: PDF da Biblioteca Nacional do Japão conferido (p. 4, versão de Okayama); nota atualizada. Relato mantido. | — |
| 58 | Bakunawa (`bakunawa`) | [GABICA, Dexter G. Exploring the ethnomathematics in Philippine folklore: The Legend of Bak (+1)](https://doi.org/10.21831/ej.v6i2.88776) | Artigo acadêmico · enredo | trecho/texto (pesquisa) | — | — |
| 59 | O Fusca Amarelo da Rodovia Karak (`o-fusca-amarelo-da-rodovia-karak`) | [CHAN, Mick. The legend of the Yellow Beetle on the Karak Highway](https://paultan.org/2019/10/31/the-legend-of-the-yellow-beetle-on-the-karak-highway/) | Jornalismo local · enredo | trecho/texto (pesquisa) | — | Tipo de fonte: jornalismo local, sem artigo acadêmico. |
| 60 | A Mulher do Túnel de Mount Victoria (`a-mulher-do-tunel-de-mount-victoria`) | [COURTS OF NEW ZEALAND. Information sheet: Old High Court — dark times (caso George Errol C (+2)](https://www.courtsofnz.govt.nz/assets/2-Learn-About-Our-Courts/Information-sheet-Old-High-Court-dark-times.pdf) | Documento oficial · enredo | texto conferido nesta integração | 1930 → **1931** no relato e no resumo; idade da vítima; crime real separado da assombração e das buzinas. | — |

## Ações pendentes

Nenhuma ação de fonte pendente desde 16/12/2026: as duas que restavam (o ano de 2008 do Hachishakusama e o link da
NDL do Kappa) foram fechadas no fechamento acima. Fica **1 decisão editorial**:

- **Decisão editorial — As Escadas no Meio da Floresta:** a carta está no Canadá, mas a creepypasta se apresenta como
  relato de um funcionário do US Forest Service. O cenário alegado não prova a nacionalidade do autor, e mudar o
  país mexe na bandeira da arte, na ala da casa e na numeração por país. Não foi alterado.

## Limites das fontes

Registrados para não serem lidos como verificação integral; não exigem tarefa:

- **Fontes contextuais** (não sustentam o enredo): Homem do Saco, Ilha das Bonecas, Bush Baby.
- **Parte interessada:** Annabelle (NESPR, divulgadores do caso).
- **Data da fonte:** Hachishakusama (a página de Asari não mostra quando o artigo foi publicado; a data de 2008 é a da
  postagem que ele descreve).
- **Leitura incompleta:** Bárbara dos Prazeres (texto integral não lido), Morgan's Corner (episódio não ouvido),
  Meng Jiangnü (livro só pela apresentação; ano da primeira inclusão na lista nacional não conferido), Boitatá (carta
  de 1560 em tradução; conto de 1913 pelo registro bibliográfico).
- **Fonte secundária para documento histórico:** The Crying Boy (a reportagem do *The Sun* de setembro de 1985 é
  citada a partir do artigo de Clarke; a edição original não foi lida).
- **Alcance da fonte:** Loira do Banheiro (urna de vidro atribuída à tradição; o plano municipal fala em velório na
  casa da mãe), Procissão das Almas (na página da Secretaria, o encapuzado volta na semana seguinte; no relato, no dia
  seguinte — versões diferentes), Bruxa de Guadalupe (recontagem, não o boletim policial), Alyoshenka (reportagem,
  não laudo), Kuldhara (causas do abandono não explicadas), Jogo do Elevador (a fonte fala de versões japonesas e
  coreanas; a origem nacional não fica fechada).
- **Tipo de fonte, sem falha:** Gangue dos Palhaços, Polybius, Pássaro Negro de Chernobyl, Mary-san, Fusca Amarelo,
  Hachishakusama e as já citadas Bruxa de Guadalupe e Alyoshenka não têm artigo acadêmico específico. Isso descreve
  a fonte disponível para lendas recentes; não é, por si, uma pendência.
- Muitas notas dizem “Resumo e metadados”: a fonte sustenta só o que o resumo diz.

Sobreposições: Hachishakusama tem *Tipo de fonte* e *Limite*; Boitatá, Meng Jiangnü e Morgan's Corner têm limite e
candidata ou alteração. Contando IDs únicos, a tabela tem 25 observações: nenhuma ação e 1 decisão; o resto são
limites, candidatas e tipo de fonte.

## Candidatas para pesquisa futura

Ficam fora do catálogo até alguém conferir o conteúdo; nenhuma bloqueia a narrativa já referenciada:

- Honolulu Magazine, *The Real Story Behind Honolulu’s Haunted Morgan’s Corner* (página não abriu na pesquisa).
- Stockholmskällan, *Experimenttåget Silverpilen på T-Centralen 1977* (registro fotográfico, em sueco).
- McGRATH, Paul D., *The Function of the Tamamo no Mae Legend in Alexander Chee’s Edinburgh* (2016): recepção
  literária moderna. As nove caudas e a Sesshō-seki já estão sustentadas pela fonte japonesa.
- Umibōzu: comparação com os funayūrei (o mesmo motivo do recipiente sem fundo). Opcional; a carta não a menciona.
- Cópias alternativas de artigos já cadastrados: Clarke na Sheffield Hallam (SHURA), Greenland e Hayward no site do
  Shima, dissertação de Oliveira em PDF direto, CNFCP pelo link `@@display-file/file`.
- Encyclopaedia Britannica (Baba Yaga) e Smithsonian (Sesshō-seki), ambas com HTTP 403 em 30/11/2026.
- Kuldhara: o ato de proteção (notificação do Departamento de Arqueologia e Museus do Rajastão ou lista do ASI), se
  quiserem voltar a citar a proteção.

O Negrinho do Pastoreio manteve a fonte de 30/11/2026; isso não é pendência.

## Como registrar uma fonte

Em `public/lendas-ra.json`, na lenda (pelo ID):

```json
"fontes": [
  { "titulo": "AUTOR. Título. Periódico ou instituição, ano", "url": "https://endereco-real", "nota": "Tipo. O que sustenta; limite. Nível da consulta (data)." }
]
```

Depois rode `node scripts/sincronizar-catalogo.mjs` e, no banco, `database/02_catalogo.sql`. Não use resultado de
busca como comprovação: abra a página e confira o trecho. Uma fonte nova pode substituir uma jornalística, mas o
registro da fonte efetivamente usada deve continuar na documentação.
