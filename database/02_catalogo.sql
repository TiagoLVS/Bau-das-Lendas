-- =============================================================================
-- Baú das Lendas · 02_catalogo.sql
-- GERADO AUTOMATICAMENTE por scripts/sincronizar-catalogo.mjs a partir de
-- public/lendas-ra.json (fonte oficial). Não edite histórias aqui: edite o JSON e rode
-- "node scripts/sincronizar-catalogo.mjs" (ou npm run build).
-- Conteúdo do catálogo (sha256 do JSON normalizado): a4eed0539a67bb065b85dcdc277876c6ee81ac841d6aa8322347750f11f5fa0e
--
-- ONDE EXECUTAR: Query Tool CONECTADO AO BANCO bau_das_lendas, depois de
-- 01_estrutura.sql. Execute o arquivo inteiro (F5).
--
-- O que faz: insere ou atualiza (UPSERT por id) as 60 lendas com textos,
-- imagens, atributos e posição (a numeração pode mudar). Não apaga nada: contas, cartas conquistadas e sorteios
-- são preservados e os IDs não mudam. Pode ser repetido quantas vezes quiser.
-- Se o banco tiver lendas com IDs fora deste catálogo, ou se o resultado não
-- tiver exatamente as posições 1 a 60, a transação inteira é desfeita.
-- =============================================================================

BEGIN;
SET LOCAL standard_conforming_strings = on;

-- Libera as posições atuais antes de gravar as novas: "numero" é UNIQUE e a ordem do
-- catálogo pode mudar (reorganização por país em 15/12/2026). Lendas fora do catálogo
-- ficam negativas e a conferência abaixo desfaz tudo.
UPDATE legends SET numero = -numero WHERE numero > 0;

INSERT INTO legends (id, numero, nome, origem, historia, imagem, attributes) VALUES
    ('loira-do-banheiro', 1, 'Loira do Banheiro', 'Guaratinguetá, Brasil · Lenda escolar', 'Filha do Visconde de Guaratinguetá, Maria Augusta teve um casamento arranjado ainda adolescente, separou-se e foi para Paris, onde morreu aos 26 anos, em 1891.

Sua trajetória passou a ser associada a uma das assombrações escolares mais famosas do Brasil.

Depois de sua morte, o corpo de Maria Augusta foi levado de volta ao Brasil e, segundo a tradição local, permaneceu durante meses em uma urna de vidro na residência da família.

A mãe não queria se separar definitivamente da filha.

Nesse período, funcionários da casa teriam relatado acontecimentos estranhos: vultos femininos, um piano que parecia tocar e o perfume de rosas brancas.

Posteriormente, a propriedade se tornou uma escola.

As histórias sobre o espírito da jovem continuaram circulando. Estudantes passaram a associá-la aos corredores e banheiros, enquanto funcionários também relatariam manifestações que não conseguiam explicar.

Até hoje, existem relatos de medo entre alunos e afirmações de funcionários sobre acontecimentos estranhos.', '/casa/img/cartas/loira.jpg', '{"subtitulo":"","pais":"Brasil","ameaca":80,"encontro":9,"notaEncontro":"se invocar ou estiver no banheiro que alguem invocou ja era pra vc","categoria":"","provisoria":false,"fontes":[{"titulo":"BATISTA, Sunair Pereira Fonseca. Práticas de letramento literário a partir de narrativas orais de Alto Paraguai – MT. Dissertação (Mestrado Profissional em Letras), UNEMAT, 2019, p. 66","url":"https://profletras.ufrn.br/wp-content/uploads/2025/08/SUNAIR-PEREIRA-FONSECA-BATISTA.pdf","nota":"Dissertação. Registra uma versão escolar da lenda; não é investigação biográfica. Trecho consultado (pesquisa de 15/12/2026)."},{"titulo":"GUARATINGUETÁ. Plano Diretor de Turismo Revisional 2022–2025, seção Escola Estadual Conselheiro Rodrigues Alves, p. 35","url":"https://guaratingueta.sp.gov.br/wp-content/uploads/2023/11/PDTR-Guaratingueta-2022-Nova-versao-Finalizada.pdf","nota":"Documento municipal. Liga a escola à memória de Maria Augusta e à morte dela em 1891; a assombração é atribuição da lenda. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('saci-perere', 2, 'Saci Pererê', 'Brasil · Folclore tradicional de raízes indígenas, africanas e europeias', 'Um menino de uma perna só, gorro vermelho e cachimbo. Nasceu da mistura de crenças indígenas, africanas e europeias e virou o rosto mais conhecido do folclore brasileiro.

Nas histórias mais conhecidas, prefere a travessura ao perigo: esconde objetos, embaraça a crina dos cavalos, apaga o fogo e deixa o leite azedar. Tudo para rir de quem fica procurando. Em outros relatos, porém, também castiga e assusta.

Dizem que dá para prendê-lo jogando uma peneira em cima do redemoinho e tirando o gorro dele. Sem o gorro, ele obedece.', '/casa/img/cartas/saci.jpg', '{"subtitulo":"Se o redemoinho passou, ele estava dentro.","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"COSTA, Andriolli. O Saci centenário: uma análise mitocrítica de Saci Pererê – resultado de um inquérito. Boitatá, v. 16, n. 31, p. 26–36, 2021","url":"https://doi.org/10.5433/boitata.2021v16.e42406","nota":"Artigo acadêmico. Analisa o inquérito de Monteiro Lobato e o Saci ora ajudante, ora castigador. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('negrinho-do-pastoreio', 3, 'Negrinho do Pastoreio', 'Rio Grande do Sul, Brasil · Folclore afro-brasileiro e cristão', 'Um menino escravizado recebe a responsabilidade de cuidar dos cavalos de um fazendeiro cruel.

Quando um dos animais desaparece, o homem o pune violentamente e abandona a criança num formigueiro, esperando que morra.

Na manhã seguinte, encontra uma cena impossível: o menino está vivo, sem ferimentos, acompanhado de Nossa Senhora e dos animais desaparecidos.

A criança parte livre, enquanto o fazendeiro percebe a gravidade de sua crueldade.', '/casa/img/cartas/negrinho-do-pastoreio.jpg', '{"subtitulo":"O menino que foi abandonado num formigueiro","pais":"Brasil","ameaca":null,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false,"fontes":[{"titulo":"TAMBARA, Elomar. A leitura escolar como construção ideológica: o caso da lenda do Negrinho do Pastoreio (1857-1906). Revista História da Educação (ASPHE/UFRGS)","url":"https://seer.ufrgs.br/index.php/asphe/article/view/29202","nota":"Versões da lenda (formigueiro, Nossa Senhora), cristianização e versão de João Simões Lopes Neto. Consultado em 30/11/2026."}]}'::json),
    ('ana-jansen', 4, 'Ana Jansen', 'São Luís, Maranhão · Lenda urbana com figura histórica real', 'Ana Joaquina Jansen foi uma mulher poderosa da elite maranhense do século XIX, cuja memória ficou cercada de controvérsias e narrativas sobre maus-tratos a pessoas escravizadas.

Depois de sua morte, surgiu a tradição de que ela havia sido condenada a percorrer eternamente as ruas de São Luís numa carruagem fantasmagórica.

Algumas versões descrevem cavalos decapitados e um cocheiro igualmente sem cabeça.

O castigo sobrenatural seria consequência das crueldades atribuídas à personagem', '/casa/img/cartas/ana-jansen.jpg', '{"subtitulo":"A carruagem da mulher condenada a vagar pelas ruas","pais":"Brasil","ameaca":9,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false,"fontes":[{"titulo":"ABRANTES, Elizabeth Sousa. A Senhora do Maranhão: Ana Jansen em São Luís do século XIX. Revista Iluminus, v. 3, n. 1, 2026","url":"https://doi.org/10.18764/2966-1196v3n1e29849","nota":"Artigo acadêmico. Distingue a Ana Jansen histórica da personagem da carruagem; a carruagem é tradição narrativa. Resumo e trechos (pesquisa de 15/12/2026)."}]}'::json),
    ('a-boneca-da-xuxa', 5, 'A Boneca da Xuxa', 'Brasil · Anos 1980–1990 · Pânico popular envolvendo brinquedos', 'Famílias brasileiras passaram a contar histórias sobre bonecas da apresentadora Xuxa que se moveriam sozinhas ou tentariam atacar crianças durante a noite.

Algumas versões falavam de olhos que acompanhavam pessoas e de bonecas encontradas em posições diferentes daquelas em que haviam sido deixadas.

Os boatos se misturavam a acusações de mensagens satânicas escondidas em músicas, que eram reproduzidas ao contrário.', '/casa/img/cartas/boneca-da-xuxa.jpg', '{"subtitulo":"O brinquedo que teria sido possuído","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"BRUM, Lucas Pacheco. Imagens de referência: uma trama entre cultura visual e a educação da cultura visual. Dissertação (Mestrado em Artes), UnB, 2017, p. 46","url":"https://repositorio.unb.br/handle/10482/24513","nota":"Dissertação. Registra a circulação das histórias sobre a boneca. Fonte sobre crenças, não sobre fatos sobrenaturais. Trecho consultado (pesquisa de 15/12/2026)."},{"titulo":"OLIVEIRA, Larissa Nascimento Lopes de. Gestos nostálgicos na televisão brasileira. Dissertação, UFPB, 2020, p. 131–133","url":"https://repositorio.ufpb.br/jspui/handle/123456789/22808","nota":"Dissertação. Boatos e acusações de pacto no imaginário religioso e midiático. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-faca-do-fofao', 6, 'A Faca do Fofão', 'Brasil · Anos 1980 · Lenda urbana envolvendo brinquedos', 'Começou a circular o boato de que bonecos do personagem Fofão escondiam um punhal no interior do corpo.

Alguns adultos abriram os brinquedos e encontraram uma peça rígida e pontiaguda, interpretada como evidência da história.

Logo surgiram novas versões, incluindo acusações de pactos malignos e brinquedos que teriam sido enviados para prejudicar crianças.', '/casa/img/cartas/faca-do-fofao.jpg', '{"subtitulo":"O segredo que as famílias encontravam dentro do boneco","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"OLIVEIRA, Larissa Nascimento Lopes de. Gestos nostálgicos na televisão brasileira. Dissertação, UFPB, 2020, p. 129–131","url":"https://repositorio.ufpb.br/jspui/handle/123456789/22808","nota":"Dissertação. Documenta o boato e explica que a “faca” era o encaixe da cabeça no corpo do boneco (segundo reportagens citadas pela autora). Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-gangue-dos-palhacos', 7, 'A Gangue dos Palhaços', 'Brasil, especialmente São Paulo · Anos 1980–1990 · Lenda urbana', 'Crianças começavam a ouvir de colegas que homens vestidos de palhaço estavam circulando pelas ruas em veículos suspeitos.

Segundo as histórias, ofereciam doces ou brinquedos para atrair crianças e sequestrá-las.

Os relatos se espalhavam entre escolas e famílias, criando medo de qualquer desconhecido fantasiado.', '/casa/img/cartas/gangue-dos-palhacos.jpg', '{"subtitulo":"O terror das crianças nas ruas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"RECORD. Terrores Urbanos: A Gangue dos Palhaços, 8 jan. 2019","url":"https://recordtvjapan.com/record/2019/01/08/terrores-urbanos-a-gangue-dos-palhacos/","nota":"Adaptação televisiva. Registra a circulação da história dos palhaços numa Kombi; não comprova uma quadrilha real. Página consultada (pesquisa de 15/12/2026)."},{"titulo":"CORREIO. Série do Canal Brasil revela os bastidores do Notícias Populares, 2023","url":"https://www.correio24horas.com.br/entretenimento/serie-do-canal-brasil-revela-os-bastidores-do-noticias-populares-0923","nota":"Jornalismo. Contexto do jornal Notícias Populares, associado às recontagens. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('o-et-de-varginha', 8, 'O ET de Varginha', 'Minas Gerais, Brasil · 1996 · Mistério e ufologia popular', 'Em 20 de janeiro de 1996, três jovens atravessavam um terreno na cidade de Varginha quando afirmaram ter encontrado uma criatura agachada.

Descreveram pele marrom, aparência oleosa e olhos avermelhados. Uma das testemunhas contou que acreditou ter visto o próprio Diabo.

Logo começaram a circular rumores de que militares haviam capturado seres desconhecidos e levado seus corpos para exames secretos', '/casa/img/cartas/et-de-varginha.jpg', '{"subtitulo":"A criatura que três jovens confundiram com o Diabo","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"FUNDAÇÃO CULTURAL DO MUNICÍPIO DE VARGINHA. Processo de registro de bem imaterial: O Caso do E.T. e a identidade varginhense, 2023–2025, p. 67","url":"https://turismo.varginha.mg.gov.br/wp-content/uploads/2024/05/DOSSIE-DE-REGISTRO-CASO-ET-DE-VARGINHA.pdf","nota":"Dossiê de patrimônio cultural. Registra o relato das três jovens em 20/01/1996 e a memória local; não comprova a criatura. Trechos consultados (pesquisa de 15/12/2026)."},{"titulo":"ALMEIDA, Rafael Antunes. “Objetos intangíveis”: Ufologia, ciência e segredo. Tese (Doutorado em Antropologia), UnB, 2015","url":"https://doi.org/10.26512/2015.08.T.19242","nota":"Tese; fonte contextual sobre como a ufologia produz evidências. Resumo e registro (pesquisa de 15/12/2026)."}]}'::json),
    ('romaozinho', 9, 'Romãozinho', 'Brasil · Goiás', 'Um menino come a refeição que deveria levar ao pai e inventa que sua mãe a entregou a outro homem. Enfurecido, o pai mata a esposa. Antes de morrer, ela amaldiçoa o filho, que passa a vagar pelo mundo sem crescer, assustando pessoas e atormentando animais.', '/casa/img/cartas/romaozinho.jpg', '{"subtitulo":"O menino que condenou a própria família","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"ANJOS, Ana Carolina Costa dos; BIANO, Vanilza de Aguiar; VIEIRA, Paulo Alberto dos Santos. A Lei 10.639/03 e novos olhares para as lendas Romãozinho e O Negrinho do Pastoreio de Luís da Câmara Cascudo. Revista da ABPN, v. 18, n. 46, 2024","url":"https://abpnrevista.org.br/site/article/view/1729","nota":"Artigo acadêmico. Leitura crítica da versão de Câmara Cascudo. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-procissao-das-almas', 10, 'A Procissão das Almas', 'Cidade de Goiás · Tradição oral registrada em literatura regional', 'Uma mulher observa pela janela uma procissão silenciosa. Os participantes usam roupas brancas, carregam velas e caminham pelas ruas escuras, embora não houvesse celebração religiosa prevista.

Um dos encapuzados entrega uma vela à mulher, dizendo que voltará para buscá-la.

No dia seguinte, ela abre a gaveta onde guardou o objeto e encontra um osso humano.

Essa narrativa é especialmente valiosa porque aparece em fontes da própria cultura goiana, incluindo a Secretaria de Estado da Cultura.', '/casa/img/cartas/procissao-das-almas.jpg', '{"subtitulo":"A vela que virou um osso","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"MARTINS FILHO, José Reinaldo Felipe. Mística e espiritualidade vivencial na literatura de Cora Coralina. Caminhos, v. 21, n. 2, p. 380–404, 2023, p. 391–392","url":"https://doi.org/10.18224/cam.v21i2.13379","nota":"Artigo acadêmico. Descreve, a partir do conto de Cora Coralina, a vela que vira osso na manhã seguinte. Resumo e trecho (pesquisa de 15/12/2026)."},{"titulo":"GOIÁS. Secretaria de Estado da Cultura. Procissão dos Penitentes (Semana Santa em Goiás), seção “Lendas”","url":"https://goias.gov.br/cultura/semana-santa-em-goias/procissoes/procissao-dos-penitentes/","nota":"Órgão público. Registra a lenda da vela entregue pelo encapuzado e do osso humano encontrado na gaveta (na versão da página, ele volta na semana seguinte). Texto conferido em 16/12/2026; página sem data."}]}'::json),
    ('barbara-dos-prazeres', 11, 'Bárbara dos Prazeres', 'Arco do Teles, Centro do Rio · Tradição histórica', 'A história fala de uma mulher portuguesa que chega ao Brasil no século XVIII. Após crimes atribuídos a ela, Bárbara acaba vivendo nas proximidades do Arco do Teles.

Com o envelhecimento, passa a temer perder a beleza. Segundo o folclore, recorre à magia e ao sangue de crianças e animais na tentativa de recuperar a juventude.

Sua reputação torna o Arco um lugar temido.', '/casa/img/cartas/barbara-dos-prazeres.jpg', '{"subtitulo":"A bruxa que precisava de sangue para recuperar a juventude","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"FORNI, Luísa da Silva. Bárbara dos prazeres: um caso de infanticídio no Rio de Janeiro Oitocentista. Anais do Encontro de História da ANPUH-Rio, 2024","url":"https://www.encontro2024.rj.anpuh.org/anais/trabalhos/lista","nota":"Trabalho acadêmico sobre a personagem e a construção de sua memória; não confirma os crimes da lenda. Título e resumo; texto integral não consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('homem-do-saco', 12, 'Homem do Saco', 'Brasil, Portugal, Espanha e América Latina · Folclore de advertência', 'Uma criança desobedece aos pais e sai sozinha. Um homem misterioso, carregando um enorme saco, aparece oferecendo doces ou prometendo levá-la para algum lugar.

Segundo versões da história, crianças capturadas são levadas para longe e nunca mais retornam.', '/casa/img/cartas/homem-do-saco.jpg', '{"subtitulo":"O desconhecido que levava crianças","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"PIRES, Flávia. Ser adulta e pesquisar crianças: explorando possibilidades metodológicas na pesquisa antropológica. Revista de Antropologia, v. 50, n. 1, 2007","url":"https://doi.org/10.1590/S0034-77012007000100006","nota":"Artigo acadêmico; fonte contextual. Registra o Homem do Saco no imaginário infantil de Catingueira (PB); não traz enredo único. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('boitata', 13, 'Boitatá', 'Brasil · Folclore tradicional, com registro de 1560', 'Na versão de Simões Lopes Neto, no conto “A Mboitatá” (1913), uma cobra gigantesca atravessa um período de escuridão e enchentes, escondendo-se até que o mundo volte ao normal.

Faminta, começa a devorar os olhos dos animais. Aos poucos, seu corpo ganha uma luminosidade extraordinária.

Ela passa a ser conhecida como Boitatá, uma serpente feita de fogo.

Em outras versões, castiga aqueles que provocam incêndios e destroem a natureza.', '/casa/img/cartas/boitata.jpg', '{"subtitulo":"A serpente de fogo que castigava os destruidores das matas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"BERTUSSI, Lisana. Simões Lopes Neto: lendas e mitos gaúchos. Boitatá, v. 1, n. 2, p. 12–19, 2006","url":"https://doi.org/10.5433/boitata.2006v1.e30670","nota":"Artigo acadêmico. Descreve a versão de “A Mboitatá”: escuridão, enchente, olhos devorados e serpente luminosa. Resumo e trecho (pesquisa de 15/12/2026)."},{"titulo":"LOPES NETO, João Simões. Lendas do sul. Pelotas: Echenique e Irmão, 1913. Conto “A Mboitatá”","url":"https://literaturabrasileira.ufsc.br/documentos?id=144753","nota":"Obra literária de onde vem a versão do relato. Registro bibliográfico da UFSC; o conto não foi relido nesta consulta (pesquisa de 15/12/2026)."},{"titulo":"ANCHIETA, José de. Carta ao P. Diogo Laínes sobre as coisas naturais de São Vicente, 31 de maio de 1560. Em: Digesto Econômico, n. 477, mar./abr. 2014, p. 39 (Associação Comercial de São Paulo)","url":"https://afif.com.br/wp-content/uploads/2015/01/carta-de-anchieta.pdf","nota":"Edição em português da carta (tradução, com notas). Registra o “baêtatá, isto é ‘coisa de fogo’”, que aparece de noite e ataca os índios. Trecho conferido em 16/12/2026; o original em latim não foi consultado."}]}'::json),
    ('la-ursa', 14, 'La Ursa', 'Pernambuco e Paraíba, Brasil · Tradição carnavalesca', 'Durante o Carnaval, um urso mascarado percorre as ruas acompanhado por músicos. Seu corpo é coberto por uma fantasia de estopa, pelúcia ou outros materiais, enquanto uma grande cabeça colorida esconde o rosto de quem está dentro.

Na encenação, um domador conduz o animal, que dança, provoca o público e pode fingir uma tentativa de fuga. Algumas apresentações também incluem um caçador. Enquanto o cortejo avança, seus participantes pedem pequenas contribuições aos moradores.

A aparência do urso causa medo em algumas crianças, mas também desperta curiosidade. Há brincantes que levantam a máscara para mostrar o próprio rosto e tranquilizá-las.

Não existe uma explicação única para a origem da brincadeira. Entre as hipóteses estão antigos espetáculos europeus com ursos adestrados, transformados pelas comunidades brasileiras em uma manifestação própria do Carnaval.', '/casa/img/cartas/la-ursa.jpg', '{"subtitulo":"O urso mascarado que percorre as ruas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"CNFCP/IPHAN. Entre máscaras e gigantes: Os Juliões do carnaval de Olinda. Catálogo da Sala do Artista Popular, n. 214, 2025, p. 15–16","url":"https://www.gov.br/iphan/pt-br/unidades-especiais/centro-nacional-de-folclore-e-cultura-popular/CatlogoOnlineSAP214.pdf","nota":"Catálogo de instituição pública. La Ursa como brincadeira do carnaval pernambucano. Referência entregue pelo autor; PDF conferido em 15/12/2026."},{"titulo":"SANTOS, Marília. “A La Ursa quer dinheiro, quem não dá é pirangueiro”: transformações no carnaval das La Ursas em São Caitano (PE). Orfeu, v. 6, n. 1, 2021","url":"https://doi.org/10.5965/2525530406012021e0009","nota":"Artigo acadêmico. Transformações da brincadeira em São Caitano. Referência entregue pelo autor; texto completo no portal da UDESC."}]}'::json),
    ('almamula', 15, 'Almamula', 'Santiago del Estero · Folclore rural', 'Segundo antigas narrativas, uma mulher é condenada a transformar-se numa mula monstruosa depois de uma relação proibida por normas morais e religiosas de sua comunidade.

Durante as noites de tempestade, ela atravessa povoados arrastando correntes, com fogo saindo da boca e dos olhos.

Seus gritos parecem humanos, como se ainda estivesse sofrendo pelo castigo recebido.', '/casa/img/cartas/almamula.jpg', '{"subtitulo":"A mulher condenada a arrastar correntes","pais":"Argentina","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"DÍAZ LEDESMA, Lucas Gabriel. Magia, desposesión y poder soberano: análisis de relaciones de género en torno a las almamulas y estudiantes de magia en Santiago del Estero, Argentina. La Ventana, 2017","url":"https://sedici.unlp.edu.ar/handle/10915/102250","nota":"Artigo acadêmico (em espanhol). Analisa a almamula em narrativas de Santiago del Estero. Registro e resumo (pesquisa de 15/12/2026)."}]}'::json),
    ('el-hombre-caiman', 16, 'El Hombre Caimán', 'Plato, Colômbia · Lenda regional do rio Magdalena', 'Saúl Montenegro era um homem que desejava observar secretamente as mulheres enquanto elas se banhavam no rio.

Para isso, procura ajuda sobrenatural e consegue uma substância capaz de transformá-lo temporariamente em jacaré.

O plano parece funcionar, mas algo dá errado com o encantamento necessário para recuperar sua aparência humana.

Saúl acaba preso numa forma híbrida, metade homem, metade jacaré.', '/casa/img/cartas/el-hombre-caiman.jpg', '{"subtitulo":"O homem que não conseguiu voltar à forma humana","pais":"Colômbia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"ACEVEDO-MERLANO, Álvaro-Alfonso; LLINAS-PIZARRO, Raiza-Andrea; MARTINEZ-CASTIBLANCO, Danny. Inventario participativo del patrimonio cultural inmaterial del municipio de Plato en Magdalena, Colombia. Revista de Folklore, n. 455, 2020","url":"https://funjdiaz.net/folklore/07ficha.php?ID=4557&NUM=455","nota":"Pesquisa etnográfica (em espanhol). Documenta a lenda como patrimônio imaterial de Plato. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-ilha-das-bonecas', 17, 'A Ilha das Bonecas', 'Xochimilco, México · Lenda contemporânea ligada a um lugar real', 'Don Julián Santana Barrera viveu durante décadas numa área dos canais de Xochimilco.

Segundo a tradição, uma menina teria morrido afogada nas proximidades. Julián passou a acreditar que o espírito dela permanecia no lugar.

Para oferecer proteção ou acalmar a presença, começou a pendurar bonecas entre as árvores.

Com o tempo, centenas de bonecas passaram a cobrir a ilha, criando uma paisagem extremamente inquietante.

O homem e a coleção existiram', '/casa/img/cartas/ilha-das-bonecas.jpg', '{"subtitulo":"O homem que tentou apaziguar uma menina morta","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"VARGAS BALDERAS, Dalinka Belequi; BOLAÑOS RODRÍGUEZ, Ernesto; NAVARRO GALVEZ, Maribel. Black Tourism and the Impact on Society with a Focus on Isla de las Muñecas. Mexican Bioethics Review ICSa, v. 6, n. 12, p. 22–26, 2025","url":"https://repository.uaeh.edu.mx/revistas/index.php/MBR/article/download/13531/12147/93209","nota":"Artigo acadêmico; fonte contextual sobre a ilha como destino turístico. Não confirma a menina afogada. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-bruxa-de-guadalupe', 18, 'A Bruxa de Guadalupe', 'Nuevo León, México · 2004 · Suposto avistamento de bruxa', 'Na madrugada de 16 de janeiro de 2004, um policial chamado Leonardo Samaniego realizava uma ronda em Guadalupe.

Ele afirmou ter visto uma figura semelhante a uma mulher descendo de uma árvore, com características que lhe pareceram monstruosas.

Segundo seu relato, a criatura se aproximou de maneira ameaçadora, e ele acabou entrando em pânico.

O caso foi registrado na imprensa mexicana e passou a ser conhecido como um encontro com uma bruxa voadora.

A alegação do policial é documentada', '/casa/img/cartas/bruxa-de-guadalupe.jpg', '{"subtitulo":"A criatura voadora que teria atacado um policial","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"GRUPO ZÓCALO. Relatos y Leyendas: La bruja de Guadalupe, el caso que estremeció a Nuevo León, 22 out. 2026","url":"https://www.zocalo.com.mx/relatos-y-leyendas-la-bruja-de-guadalupe-el-caso-que-estremecio-a-nuevo-leon/","nota":"Jornalismo (em espanhol); recontagem posterior. Registra o relato do policial Leonardo Samaniego em 16/01/2004. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-freira-do-hospital-de-torreon', 19, 'A Freira do Hospital de Torreón', 'Coahuila, México · Relatos ainda em 1995, coletânea publicada em 1997', 'Pacientes de um hospital afirmavam ter recebido atendimento durante a madrugada de uma freira vestida de branco.

A mulher oferecia ajuda, orientava enfermeiras e cuidava dos doentes que precisavam de medicação.

Quando os pacientes perguntavam quem era aquela religiosa, os funcionários afirmavam não conhecer ninguém com sua descrição.

Algumas enfermeiras tentavam encontrá-la, mas a figura desaparecia antes que pudessem conversar.', '/casa/img/cartas/freira-de-torreon.jpg', '{"subtitulo":"A religiosa que cuidava dos pacientes depois de morta","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"EL SIGLO DE TORREÓN (org.). Habla el desierto: leyendas de La Laguna. Torreón, 1997, p. 27–29. Archivo Municipal de Torreón","url":"https://www.torreon.gob.mx/archivo/pdf/libros/39%20Habla%20el%20Desierto%20Leyendas%20de%20la%20Laguna.pdf","nota":"Coletânea de lendas (em espanhol) em arquivo público. Registra a freira das rondas noturnas do antigo Hospital Civil. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('maria-de-avila', 20, 'María de Ávila', 'Cidade do México, México · Convento da Concepción', 'Segundo a lenda, María era uma jovem de família rica que se apaixonou por um homem chamado Arrutia. Seus irmãos, contrários ao relacionamento, ofereceram dinheiro ao rapaz para desaparecer.

Ele aceitou e abandonou María.

Devastada, a jovem foi enviada ao Convento da Concepción. Lá, seu sofrimento aumentou até que, segundo a narrativa, ela morreu enforcada em uma árvore do jardim.

Mas a história não terminou.

As religiosas passaram a afirmar que, durante a madrugada, viam uma freira pendurada naquela árvore, com os olhos saltados e o rosto terrivelmente deformado.

Em algumas versões, a aparição também surgia refletida na água da fonte do convento, mesmo quando não havia ninguém por perto

O detalhe mais interessante é que existe uma pesquisa histórica sobre María González de Ávila Alvarado (1539–1564), relacionando a morte de uma religiosa real à formação dessa lenda.', '/casa/img/cartas/maria-de-avila.jpg', '{"subtitulo":"A freira enforcada","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"Espíritos e Aparições","provisoria":false,"fontes":[{"titulo":"CANCINO VÁZQUEZ, Juan Carlos. La monja ahorcada del Convento de la Concepción: orígenes de una leyenda de la ciudad de México. Peldaños de la Historia, n. 12, 2022","url":"https://archivogeneralgto.guanajuato.gob.mx/biblioteca_digital/boletin/nva_2023/Peldanios-de-la-H.-12.pdf","nota":"Pesquisa histórica (em espanhol). Confronta a lenda com registros sobre María González de Ávila. Sumário, resumo e trechos (pesquisa de 15/12/2026)."}]}'::json),
    ('slender-man', 21, 'Slender Man', 'Estados Unidos · 2009 ·', 'Fotografias começaram a circular num fórum mostrando um homem extraordinariamente alto, vestido de preto, observando crianças de longe.

Acompanhando as imagens, surgiram histórias sobre desaparecimentos e uma entidade que perseguiria pessoas nas florestas.

O personagem tornou-se conhecido como Slender Man.', '/casa/img/cartas/slender-man.jpg', '{"subtitulo":"O homem que aparecia nas fotografias de crianças desaparecidas","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"TOLBERT, Jeffrey A. “The Sort of Story That Has You Covering Your Mirrors”: The Case of Slender Man. Semiotic Review, n. 2, 2013","url":"https://semioticreview.com/sr/index.php/srindex/article/view/44","nota":"Artigo acadêmico. Criação coletiva do personagem no fórum Something Awful: ficção e folclore digital. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('polybius', 22, 'Polybius', 'Oregon, Estados Unidos · História ambientada em 1981, difundida online por volta de 2000', 'Uma máquina de fliperama desconhecida teria surgido em alguns estabelecimentos de Portland.

Jogadores que experimentavam o jogo passavam a relatar pesadelos, dores de cabeça e perda de memória.

Homens vestidos de preto visitariam os estabelecimentos para recolher informações das máquinas.

De repente, todos os aparelhos desapareceriam, como se o jogo nunca tivesse existido.', '/casa/img/cartas/polybius.jpg', '{"subtitulo":"O jogo de fliperama que apagava a memória","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"IWANIUK, Phil. Coin-op conspiracy: uncovering Polybius, the arcade’s enduring urban legend. PCGamesN, 2020","url":"https://www.pcgamesn.com/polybius/polybius-arcade-conspiracy-VR","nota":"Jornalismo especializado. Investiga a suposta máquina de 1981 como mistura de boato e conspiração. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('the-hands-resist-him', 23, 'The Hands Resist Him', 'Estados Unidos · Lenda online de 2000 · Objeto supostamente amaldiçoado', 'Uma família adquiriu uma pintura que mostrava um menino ao lado de uma boneca, diante de uma porta coberta por mãos.

Segundo o anúncio de venda publicado no eBay, a filha dos antigos proprietários começou a afirmar que os personagens saíam do quadro durante a noite.

Os donos instalaram uma câmera para observar a obra e alegaram encontrar imagens estranhas.

A história viralizou, fazendo pessoas acreditarem que simplesmente olhar para a pintura poderia provocar acontecimentos sobrenaturais.

A obra é real e foi pintada por Bill Stoneham em 1972', '/casa/img/cartas/the-hands-resist-him.jpg', '{"subtitulo":"A pintura que deixava o próprio quadro","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"STONEHAM, Bill. The Hands Resist Him / Haunted. Stoneham Studios","url":"https://stonehamstudios.com/haunted/","nota":"Relato do próprio artista. Identifica a pintura de 1972 e o anúncio de venda de 2000; distingue fatos de especulação. Página consultada (pesquisa de 15/12/2026)."}]}'::json),
    ('morgan-s-corner', 24, 'Morgan''s Corner', 'Oʻahu · Lenda urbana popular nas décadas finais do século XX', 'Um casal estaciona numa estrada isolada. O carro para de funcionar, e o rapaz sai para procurar ajuda.

A namorada permanece sozinha, ouvindo durante a noite um som estranho no teto do veículo.

Quando a polícia chega, pede que ela saia do automóvel sem olhar para trás.

Ela desobedece e descobre o corpo do namorado pendurado numa árvore, com os pés raspando no teto do carro.', '/casa/img/cartas/morgans-corner.jpg', '{"subtitulo":"O namorado que nunca voltou ao carro","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"PBS HAWAIʻI. Morgan’s Corner with Stephany Sofos. What School You Went?, 26 fev. 2024","url":"https://www.pbshawaii.org/the-legend-of-morgans-corner/","nota":"Narrativa oral em emissora pública. Registra as versões locais; o enredo do namorado morto é variante de “The Boyfriend’s Death”. Página consultada, episódio não ouvido (pesquisa de 15/12/2026)."}]}'::json),
    ('annabelle', 25, 'Annabelle', 'Estados Unidos · Década de 1970 · Objeto supostamente amaldiçoado', 'Uma estudante de enfermagem chamada Donna ganhou de sua mãe uma boneca de pano, do modelo Raggedy Ann. Ela dividia um apartamento com sua amiga Angie e, pouco tempo depois, as duas começaram a perceber acontecimentos estranhos.

A boneca aparecia em posições diferentes daquelas em que havia sido deixada. Pequenos bilhetes com pedidos de ajuda também teriam surgido misteriosamente pela casa.

Segundo o relato divulgado pelo casal Warren, uma médium afirmou que o espírito de uma menina chamada Annabelle Higgins estava ligado à boneca. Posteriormente, os investigadores paranormais passaram a alegar que a presença seria uma entidade maligna fingindo ser uma criança.

A boneca acabou sendo levada para a coleção dos Warren, onde ficou guardada numa caixa de vidro.', '/casa/img/cartas/annabelle.jpg', '{"subtitulo":"A boneca que parecia se mover sozinha","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"NEW ENGLAND SOCIETY FOR PSYCHIC RESEARCH (NESPR). Annabelle","url":"https://warrens.net/annabelle/","nota":"Relato dos próprios divulgadores do caso (Warren), não confirmação independente. Sustenta Donna, Angie e a boneca Raggedy Ann. Trechos consultados (pesquisa de 15/12/2026)."},{"titulo":"MEE, Laura. Conjuring a Universe: James Wan, Creepy Dolls and Demon Nuns. Quarterly Review of Film and Video, 2021","url":"https://doi.org/10.1080/10509208.2021.1996311","nota":"Artigo acadêmico; contexto cinematográfico. Resumo e registro (pesquisa de 15/12/2026)."}]}'::json),
    ('as-escadas-no-meio-da-floresta', 26, 'As Escadas no Meio da Floresta', 'canadá · 2015 · Ficção de terror florestal', 'Uma pessoa que se apresenta como integrante de uma equipe de busca e salvamento começa a relatar acontecimentos estranhos em áreas florestais.

Um dos detalhes mais assustadores é o aparecimento de escadarias perfeitamente construídas no meio de lugares isolados, sem qualquer casa ao redor.

Os profissionais experientes afirmariam que é comum encontrá-las, mas ordenam que os novatos nunca se aproximem.

Os relatos também descrevem desaparecimentos misteriosos e pessoas encontradas em condições inexplicáveis.', '/casa/img/cartas/escadas-no-meio-da-floresta.jpg', '{"subtitulo":"A ordem para nunca subir","pais":"Canadá","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"BURKART, Gregory. Season 3 of CHANNEL ZERO is Based on This Infamous Creepypasta. The 13th Floor, 7 fev. 2018","url":"https://www.the13thfloor.tv/2018/02/07/season-3-of-channel-zero-is-based-on-this-infamous-creepypasta/","nota":"Jornalismo sobre ficção digital. Identifica a série publicada no r/NoSleep em 2015 por u/searchandrescuewoods. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-dama-pe-de-cabra', 27, 'A Dama Pé-de-Cabra', 'Portugal · Lenda medieval registrada no século XIV', 'Um nobre, Dom Diogo Lopes, encontra uma mulher extraordinariamente bela nas montanhas. Ela aceita casar-se com ele sob uma condição: o marido não deverá fazer o sinal da cruz diante dela.

Os dois têm filhos e vivem juntos até que, durante uma refeição, um acontecimento envolvendo os animais da casa provoca uma reação religiosa do marido.

A promessa é quebrada. A mulher revela sua verdadeira natureza, com pés de cabra, e desaparece levando uma das crianças.', '/casa/img/cartas/dama-pe-de-cabra.jpg', '{"subtitulo":"O casamento que não podia envolver o sinal da cruz","pais":"Portugal","ameaca":9,"encontro":9,"notaEncontro":"peça para olhar os pés de seus amados antes de se relacionar","categoria":"","provisoria":false,"fontes":[{"titulo":"ALVES, Carla Carvalho. “A Dama Pé-de-Cabra”: entre o histórico e o fantástico. Revista Desassossego, n. 11, p. 48–59, 2014","url":"https://doi.org/10.11606/issn.2175-3180.v6i11p48-59","nota":"Artigo acadêmico sobre a versão literária de Alexandre Herculano. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('barba-azul', 28, 'Barba Azul', 'França · Conto literário publicado por Charles Perrault em 1697', 'Um homem rico se casa com uma jovem e lhe entrega as chaves de sua residência.

Ela pode entrar em qualquer aposento, exceto num quarto cuja abertura é expressamente proibida.

Quando o marido viaja, a curiosidade vence o medo. A jovem abre a porta e encontra os corpos das mulheres com quem ele havia sido casado anteriormente.

Ao retornar, Barba Azul descobre que ela desobedeceu à ordem e decide matá-la também.', '/casa/img/cartas/barba-azul.jpg', '{"subtitulo":"O quarto que nenhuma esposa podia abrir","pais":"França","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"HENNARD DUTHEIL DE LA ROCHÈRE, Martine; HEIDMANN, Ute. “New Wine in Old Bottles”: Angela Carter’s Translation of Charles Perrault’s “La Barbe bleue”. Marvels & Tales, v. 23, n. 1, 2009","url":"https://digitalcommons.wayne.edu/marvels/vol23/iss1/3/","nota":"Artigo acadêmico sobre o conto de Perrault (1697) e suas reescritas. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('the-crying-boy', 29, 'The Crying Boy', 'Reino Unido · 1985 · Objeto amaldiçoado', 'Durante a década de 1980, famílias britânicas começaram a temer uma reprodução de uma pintura que mostrava um menino chorando.

Segundo uma reportagem publicada pelo jornal The Sun em setembro de 1985, bombeiros teriam encontrado cópias do quadro intactas nos escombros de casas destruídas pelo fogo.

A história cresceu rapidamente. Pessoas passaram a acreditar que a imagem atraía incêndios, e algumas queimaram seus quadros para se livrar da suposta maldição.

A pintura existe', '/casa/img/cartas/the-crying-boy.jpg', '{"subtitulo":"O quadro que sobrevivia aos incêndios","pais":"Reino Unido","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"CLARKE, David. Tears for Fears: The Curse of the Crying Boy. Revenant, n. 13, p. 137–158, 2026","url":"https://www.revenantjournal.com/contents/tears-for-fears-the-curse-of-the-crying-boy/","nota":"Artigo acadêmico. Analisa as reportagens de 1985 do The Sun, os bombeiros e a construção da maldição. Resumo e trechos (pesquisa de 15/12/2026)."}]}'::json),
    ('sereias', 30, 'Sereias', 'Cornualha, Inglaterra · Lenda tradicional', 'Na vila de Zennor, um jovem chamado Matthew Trewhella era conhecido por sua belíssima voz no coral da igreja.

Uma mulher misteriosa começou a assistir às celebrações para ouvi-lo cantar. Os dois se apaixonaram, mas ela escondia um segredo: era uma sereia.

Um dia, o rapaz desapareceu. Segundo a lenda, seguiu a amada para o oceano e nunca mais voltou', '/casa/img/cartas/sereia-de-zennor.jpg', '{"subtitulo":"A criatura que levou um jovem para o fundo do mar","pais":"Reino Unido","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"ZENNOR PARISH COUNCIL. The Mermaid of Zennor (versão de William Bottrell, 1873)","url":"https://www.zennor-pc.gov.uk/the-mermaid-of-zennor/","nota":"Fonte literária reproduzida pelo conselho local. Sereia de Zennor e o cantor do coral. Texto e comentário consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('selkie', 31, 'Selkie', 'Ilhas Órcades, Escócia · Folclore tradicional', 'Um homem encontra mulheres misteriosas dançando numa praia. Elas são Selkies, criaturas capazes de abandonar temporariamente a pele de foca e assumir aparência humana.

Encantado por uma delas, o homem esconde sua pele para impedir que retorne ao mar.

A mulher acaba vivendo com ele e tem filhos, mas nunca deixa de sentir saudade do oceano.

Anos depois, uma das crianças encontra a pele escondida. A mulher finalmente recupera sua liberdade e desaparece nas águas.', '/casa/img/cartas/selkie.jpg', '{"subtitulo":"A mulher que teve sua pele de foca roubada","pais":"Escócia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"LE COUTEUR, Peter. Slipping Off the Sealskin: Gender, Species, and Fictive Kinship in Selkie Folktales. gender forum, 2015","url":"https://doi.org/10.18716/ojs/gefo/2015.2682","nota":"Artigo acadêmico sobre a família de contos da mulher-foca e da pele roubada. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('leprechaun', 32, 'Leprechaun', 'Irlanda · Folclore tradicional', 'Em uma história recolhida na Irlanda na década de 1930, um homem encontra um pequeno sapateiro sobrenatural trabalhando perto de uma árvore.

Ele captura o duende e exige saber onde seu ouro está escondido.

O Leprechaun indica uma árvore e o homem decide marcá-la antes de voltar com ferramentas para cavar.

Ao retornar, descobre que o duende colocou a mesma marca em todas as árvores. Agora ele não sabe onde o tesouro está.', '/casa/img/cartas/leprechaun.jpg', '{"subtitulo":"O duende que enganou um homem por causa de ouro","pais":"Irlanda","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"NATIONAL FOLKLORE COLLECTION, UCD. A Story. The Schools’ Collection, v. 0972, p. 014. Belturbet, Co. Cavan","url":"https://www.duchas.ie/en/cbes/5084791/5040866/5084876","nota":"Arquivo folclórico (anos 1930). Contém o motivo da árvore marcada e de todas as árvores marcadas na volta. Transcrição consultada (pesquisa de 15/12/2026)."},{"titulo":"NATIONAL FOLKLORE COLLECTION, UCD. The Leprechaun. The Schools’ Collection, v. 0192, p. 261","url":"https://www.duchas.ie/en/cbes/4602731/4599402/4631968","nota":"Arquivo folclórico. Registra o pequeno sapateiro e o ouro. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('o-holandes-voador', 33, 'O Holandês Voador', 'Tradições marítimas europeias · Lenda de navio fantasma', 'Um capitão enfrenta uma tempestade terrível e se recusa a desistir de sua viagem.

Em algumas versões, desafia a própria vontade divina, jurando que atravessará as águas mesmo que demore até o fim dos tempos.

Sua arrogância provoca uma condenação: ele e seu navio ficam presos numa viagem eterna, sem jamais alcançar um porto.

Marinheiros passam a contar histórias sobre uma embarcação espectral que surge durante tempestades, desaparecendo antes que alguém consiga aproximar-se', '/casa/img/cartas/holandes-voador.jpg', '{"subtitulo":"O capitão condenado a navegar eternamente","pais":"Países Baixos","ameaca":null,"encontro":6,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"ANDEWEG, Agnes. Manifestations of the Flying Dutchman: On Materializing Ghosts and (Not) Remembering the Colonial Past. Cultural History, v. 4, n. 2, p. 187–205, 2015","url":"https://doi.org/10.3366/cult.2015.0093","nota":"Artigo acadêmico. O navio condenado e suas reformulações; nomes e causas variam entre versões. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('o-flautista-de-hamelin', 34, 'O Flautista de Hamelin', 'Hamelin, Alemanha · Lenda medieval', 'Uma cidade sofre com uma infestação de ratos. Um homem misterioso aparece e promete eliminar os animais em troca de pagamento. Ele toca sua flauta, atraindo os ratos para longe da cidade.

Depois de cumprir sua parte, os habitantes se recusam a recompensá-lo.

Furioso, o flautista retorna. Mas dessa vez a música atrai as crianças, que o seguem para fora dos portões e desaparecem.

Na versão registrada pelos irmãos Grimm, que a própria cidade de Hameln divulga, 130 crianças desaparecem no ano de 1284.', '/casa/img/cartas/flautista-de-hamelin.jpg', '{"subtitulo":"A cidade que perdeu suas crianças","pais":"Alemanha","ameaca":9,"encontro":9,"notaEncontro":"pague pelos serviços prestados","categoria":"","provisoria":false,"fontes":[{"titulo":"STADT HAMELN. The Pied Piper — Brothers Grimm (versão das German Legends)","url":"https://www.hameln.de/en/thepiedpiper/thepiedpiper/brothers-grimm-pied-piper","nota":"Versão narrativa divulgada pela cidade: o ano de 1284 e as 130 crianças desaparecidas. Texto conferido em 15/12/2026."},{"titulo":"Prefeitura de Hameln — comunicado sobre a inclusão da Rattenfängersage no inventário nacional alemão de patrimônio cultural imaterial","url":"https://www.hameln.de/fileadmin/media/Dokumente/Immaterielles_Kulturerbe/Gute_Nachricht.pdf","nota":"Sustenta a tradição viva da lenda em Hameln. Consultado em 30/11/2026."}]}'::json),
    ('peter-stumpp', 35, 'Peter Stumpp', 'Bedburg, Alemanha · Processo histórico de 1589', 'No final do século XVI, Peter Stumpp foi acusado de cometer assassinatos e de transformar-se em lobo.

Segundo relatos publicados na época, ele teria recebido do Diabo um objeto mágico que lhe permitiria assumir a forma de uma criatura feroz e atacar pessoas.

Stumpp foi julgado e executado em 1589. O caso se tornou uma das narrativas históricas mais conhecidas sobre lobisomens.', '/casa/img/cartas/peter-stumpp.jpg', '{"subtitulo":"O homem acusado de ser um lobisomem","pais":"Alemanha","ameaca":9,"encontro":9,"notaEncontro":"?","categoria":"","provisoria":false,"fontes":[{"titulo":"BAILLIE, Nathan. Monstrous Lessons: Peter Stumpp, the Werewolf of Bedburg. USURJ, 2024","url":"https://doi.org/10.32396/usurj.v8i2.723","nota":"Artigo universitário. Execução em 31/10/1589 e divulgação por panfletos; acusações, não transformação comprovada. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('this-man', 36, 'This Man', 'Itália e internet mundial · 2008–2009 · Lenda digital fabricada', 'Um site começou a divulgar o desenho do rosto de um homem misterioso. Segundo a história, pacientes de diferentes países teriam descrito a mesma pessoa em seus sonhos, apesar de nunca terem se encontrado.

A imagem viralizou, e internautas começaram a dizer que também haviam sonhado com aquele rosto.

A sensação era de que existia alguém capaz de entrar nos sonhos de desconhecidos.', '/casa/img/cartas/this-man.jpg', '{"subtitulo":"O homem que aparecia nos sonhos de todo mundo","pais":"Itália","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"THIS MAN. Ever dream this man?","url":"https://www.thisman.org/","nota":"Site de origem da narrativa digital. Texto de apresentação consultado (pesquisa de 15/12/2026)."},{"titulo":"VICE. We got hoaxed about that “This Man” dream haunter, 2015","url":"https://www.vice.com/en/article/we-got-hoaxed-about-that-this-man-dream-haunter-979/","nota":"Jornalismo. Registra que a história era um hoax. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('licaao', 37, 'Licaão', 'Arcádia, Grécia · Mitologia antiga', 'Licaão era um governante conhecido por sua violência.

Quando Zeus visita seu palácio disfarçado de viajante, o rei decide colocar à prova a natureza divina do hóspede. Ele prepara uma refeição macabra envolvendo carne humana.

Zeus descobre a atrocidade e pune o governante, transformando-o em lobo.

A metamorfose não apaga sua natureza cruel: o corpo se transforma, mas a violência permanece.', '/casa/img/cartas/licaao.jpg', '{"subtitulo":"O rei que foi transformado em lobo por sua crueldade","pais":"Grécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"OVÍDIO. Metamorfoses, livro I, episódio de Licaão (trad. inglesa de Brookes More). Mt. Lykaion Excavation & Survey Project","url":"https://www.lykaionexcavation.org/literary-references/metamorphoses-lycaons-lycanthropy/","nota":"Fonte literária clássica. O rei testa o deus com carne humana e vira lobo. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('as-sereias-de-odisseu', 38, 'As Sereias de Odisseu', 'Grécia Antiga · Mitologia clássica', 'Odisseu precisa atravessar uma região onde criaturas sobrenaturais atraem marinheiros com uma música irresistível.

Quem escuta o canto perde a capacidade de resistir e acaba encontrando a morte.

Para sobreviver, Odisseu manda que seus companheiros tapem os ouvidos com cera e o amarrem ao mastro do navio. Assim, consegue escutar a música sem abandonar a embarcação.', '/casa/img/cartas/sereias-de-odisseu.jpg', '{"subtitulo":"O canto que levava marinheiros à morte","pais":"Grécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"Homero, Odisseia, canto 12 (trad. A. T. Murray) — Perseus Digital Library, Tufts University","url":"https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0136:book=12","nota":"Canto que leva à morte, cera nos ouvidos dos companheiros e Odisseu amarrado ao mastro. Consultado em 30/11/2026."}]}'::json),
    ('silverpilen', 39, 'Silverpilen', 'Suécia · Estocolmo', 'Uma jovem pega um trem à noite, depois de sair de uma festa.

Os passageiros parecem estranhos, mas ela permanece no vagão. Quando tenta descer, percebe que o trem não para nas estações habituais.

Finalmente, as portas se abrem numa estação abandonada chamada Kymlinge.

Os outros passageiros atravessam uma porta fechada como se não fossem feitos de matéria.

O Silverpilen foi inspirado num trem prateado que realmente circulou em Estocolmo. A estação Kymlinge também existe, mas nunca foi inaugurada', '/casa/img/cartas/silverpilen.jpg', '{"subtitulo":"O metrô que levava passageiros para a morte","pais":"Suécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"GRUNDHAUSER, Eric. The Silver Arrow, the Real Ghost Train Haunting the Stockholm Metro. Atlas Obscura","url":"https://www.atlasobscura.com/articles/the-silver-arrow-the-real-ghost-train-haunting-the-stockholm-metro","nota":"Jornalismo cultural. Separa o trem experimental real das histórias de fantasmas e de Kymlinge. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('black-volga', 40, 'Black Volga', 'Polônia e Europa Oriental · Muito difundida até os anos 1980 · Lenda urbana', 'Crianças eram advertidas para não se aproximar de um carro preto com cortinas nas janelas.

Segundo algumas versões, seus ocupantes sequestravam pessoas para retirar sangue. Em outras, quem dirigia era uma figura demoníaca que perguntava as horas antes de anunciar a morte do desconhecido.

A lenda cresceu num contexto de medo do poder estatal, desaparecimentos e rumores sobre sequestros.

Aqui existe uma fonte excepcional: o folclorista Dionizjusz Czubala publicou um estudo em 1991 com variantes recolhidas em 1984 e descrições da circulação da história', '/casa/img/cartas/black-volga.jpg', '{"subtitulo":"O carro dirigido pelo Diabo","pais":"Polônia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"CZUBALA, Dionizjusz. The “Black Volga”: Child Abduction Urban Legends in Poland and Russia. FOAFtale News, n. 21, mar. 1991","url":"https://www.folklore.ee/FOAFtale/ftn21.pdf","nota":"Pesquisa folclórica. Variantes polonesas e russas do carro preto que sequestra crianças. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('o-passaro-negro-de-chernobyl', 41, 'O Pássaro Negro de Chernobyl', 'Chernobyl · Lenda digital posterior a 2002', 'A história conta que, nas semanas anteriores ao desastre nuclear, trabalhadores começaram a observar uma criatura enorme, de asas negras e olhos vermelhos.

Alguns teriam recebido telefonemas ameaçadores e sofrido pesadelos depois dos encontros.

Quando o reator explodiu, a criatura supostamente apareceu novamente sobre a usina, como se tivesse anunciado a tragédia.

Não há registros desses avistamentos na época do desastre: a história começou a circular anos depois, sobretudo depois que o filme The Mothman Prophecies (2002) mencionou Chernobyl.', '/casa/img/cartas/passaro-negro-de-chernobyl.jpg', '{"subtitulo":"A criatura que teria anunciado o desastre","pais":"Ucrânia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"HILL, Sharon A. The Myth of Chernobyl’s Black Bird","url":"https://sharonahill.com/the-myth-of-chernobyls-black-bird/","nota":"Investigação crítica (não acadêmica). Mostra que a história circulou depois do filme The Mothman Prophecies (2002). Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('alyoshenka', 42, 'Alyoshenka', 'Kyshtym, Rússia · Mistério contemporâneo de 1996', 'Em 1996, Tamara Prosvirina encontra algo extraordinariamente pequeno, com aparência incomum, e leva para casa.

Segundo relatos, ela acreditava que a criatura estava viva e passa a cuidar dela, dando-lhe o nome Alyoshenka.

Depois que Tamara deixa a residência, os restos da suposta criatura são fotografados e filmados.

O material acaba desaparecendo, dando início a histórias sobre alienígenas e experiências secretas.', '/casa/img/cartas/alyoshenka.jpg', '{"subtitulo":"A criatura que uma senhora encontrou perto do cemitério","pais":"Rússia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"YEGOROV, Oleg. Alyoshenka the Kyshtym Dwarf: the ‘alien from outer space,’ or boy mutant? Russia Beyond, 26 abr. 2018","url":"https://www.rbth.com/lifestyle/328148-alyoshenka-kyshtym-dwarf","nota":"Jornalismo retrospectivo. Caso de Tamara Prosvirina em 1996 e versões divergentes; não é laudo. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('baba-yaga', 43, 'Baba Yaga', 'Rússia · Contos populares tradicionais', 'Uma menina é enviada pela madrasta para pedir uma agulha e linha à irmã dela, que na verdade é Baba Yaga.

A bruxa vive numa floresta perigosa, numa casa sobrenatural. A menina recebe ajuda para superar os obstáculos, mas descobre que Baba Yaga pretende devorá-la.

Ela consegue fugir levando objetos que se transformam em barreiras mágicas. A bruxa parte em perseguição, viajando num pilão e apagando os rastros com uma vassoura.', '/casa/img/cartas/baba-yaga.jpg', '{"subtitulo":"A bruxa que vivia numa casa com pernas de galinha","pais":"Rússia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"AFANASYEV, Aleksandr. The Baba Yaga (trad. W. R. S. Ralston, 1873). Org. D. L. Ashliman, University of Pittsburgh","url":"https://sites.pitt.edu/~dash/type0510a.html","nota":"Coletânea tradicional. Variante da menina enviada pela madrasta para pedir agulha e linha. Trecho consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('bush-baby', 44, 'Bush Baby', 'Nigéria · Folclore escolar contemporâneo · Assombração infantil', 'Estudantes de internatos são advertidos de que, durante determinadas noites, podem ouvir o choro de um bebê vindo do lado de fora dos dormitórios.

Alguns contam que o som pertence a uma criatura misteriosa que ninguém deveria procurar.

Quando um aluno decide descobrir de onde vem o choro, a história geralmente termina com seu encontro assustador com uma presença não humana.', '/casa/img/cartas/bush-baby.jpg', '{"subtitulo":"O bebê que chorava nos dormitórios","pais":"Nigéria","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"WASAFIRI. An Interview with Chikodili Emelumadu – Caine Prize Shortlist, 13 jun. 2017","url":"https://wasafiri.org/content/interview-chikodili-emelumadu-caine-prize-shortlist/","nota":"Entrevista; fonte contextual. A autora fala da história ouvida no internato; não confirma todos os detalhes do relato. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('mamlambo', 45, 'Mamlambo', 'África do Sul · 1997 · Folclore aquático e rumores contemporâneos', 'Moradores da região de Mount Ayliff começaram a atribuir mortes próximas ao rio Mzintlava a uma criatura aquática sobrenatural.

A entidade foi descrita em reportagens como um enorme ser de características misturadas, semelhante a uma serpente ou animal aquático fantástico.

Entre janeiro e abril de 1997, diversos falecimentos passaram a ser associados à criatura.

As autoridades apresentaram explicações naturais para parte das lesões observadas nos corpos, mas as histórias continuaram circulando entre moradores', '/casa/img/cartas/mamlambo.jpg', '{"subtitulo":"O mistério das mortes no rio Mzintlava","pais":"África do Sul","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"WOOD, Felicity. Blood money: An examination of oral narratives concerning wealth-giving snakes in the career of Khotso Sethuntsa. Journal of Literary Studies, v. 21, n. 1–2, p. 68–92, 2005","url":"https://www.felicitywood.co.za/books/blood_money.pdf","nota":"Artigo acadêmico. Menciona os relatos de 1997 no rio Mzintlava, perto de Mount Ayliff. Trechos consultados (pesquisa de 15/12/2026)."},{"titulo":"MORROW, Seán; VOKWANA, Nwabisa. ‘Oh hurry to the river’: the meaning of uMamlambo models in the Tyumie Valley, Eastern Cape. Kronos, v. 30, n. 1, p. 184–199, 2004","url":"https://www.scielo.org.za/j/kronos/a/Bj7RF9x6r7NxnycwRmK8W5F/?lang=en","nota":"Artigo acadêmico; contexto etnográfico sobre uMamlambo. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('o-jogo-do-elevador', 46, 'O Jogo do Elevador', 'Coreia do Sul e internet internacional ·', 'Uma lenda digital afirma que existe uma forma de fazer um elevador chegar a um lugar que não pertence ao nosso mundo.

Durante a viagem, uma mulher desconhecida pode entrar e tentar conversar com o passageiro. Segundo o conto, responder a ela seria um erro terrível, pois a visitante não seria humana.

Quando as portas finalmente se abrem, o prédio parece familiar, mas o mundo do lado de fora está completamente vazio.', '/casa/img/cartas/jogo-do-elevador.jpg', '{"subtitulo":"A mulher que entra no quinto andar","pais":"Coreia do Sul","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"PETERS, Lucia. On The Elevator Game: The History Of A Modern Urban Legend. The Ghost In My Machine, 27 abr. 2020","url":"https://theghostinmymachine.com/2020/04/27/on-the-elevator-game-the-history-of-an-urban-legend-and-its-real-life-connections-consequences-japan-korea-2ch-minato-ward-elevator-accident-elisa-lam-stay-on-main-cecil-hotel/","nota":"Pesquisa jornalística. O ritual como lenda digital com versões japonesas e coreanas. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('kuldhara', 47, 'Kuldhara', 'Rajastão, Índia · Lenda de uma povoação abandonada', 'Kuldhara era uma comunidade próspera no deserto. Segundo uma versão da lenda, um poderoso ministro passou a exigir que a filha de um líder local se casasse com ele.

Diante da ameaça, os moradores decidiram abandonar a aldeia, junto com pessoas de comunidades vizinhas, deixando as casas para trás.

Antes de partir, teriam lançado uma maldição: ninguém conseguiria voltar a habitar o lugar.

As ruínas existem e recebem visitantes. O abandono é real.', '/casa/img/cartas/kuldhara.jpg', '{"subtitulo":"A aldeia que desapareceu durante a noite","pais":"Índia","ameaca":1,"encontro":1,"notaEncontro":"cuidado ao andar por desertos","categoria":"","provisoria":false,"fontes":[{"titulo":"RAJASTHAN TOURISM. Kuldhara Village History: A Haunted Village near Jaisalmer. Government of Rajasthan","url":"https://www.tourism.rajasthan.gov.in/kuldhara.html","nota":"Fonte oficial de turismo. A vila abandonada e a tradição de assombração; não explica as causas do abandono. Página consultada (pesquisa de 15/12/2026)."}]}'::json),
    ('meng-jiangnu', 48, 'Meng Jiangnü', 'China · Lenda tradicional associada à Grande Muralha', 'Meng Jiangnü se casa com um jovem que acaba sendo levado para trabalhar compulsoriamente na construção de fortificações.

Sem notícias do marido, decide procurá-lo. Viaja por uma longa distância até descobrir que ele morreu durante o trabalho.

Em uma versão famosa, seu sofrimento é tão profundo que o choro provoca o desabamento de parte da muralha, revelando os restos dos trabalhadores mortos.

Existem versões com desfechos diferentes. A lenda consta da lista nacional de patrimônio cultural imaterial da China.', '/casa/img/cartas/meng-jiangnu.jpg', '{"subtitulo":"A mulher cujo sofrimento derrubou uma muralha","pais":"China","ameaca":null,"encontro":1,"notaEncontro":"grandes lugares escondem muitos segredos de mortes","categoria":"","provisoria":false,"fontes":[{"titulo":"IDEMA, Wilt L. (trad.). Meng Jiangnü Brings Down the Great Wall: Ten Versions of a Chinese Legend. Seattle: University of Washington Press, 2008","url":"https://uwapress.uw.edu/book/9780295987842/meng-jiangnu-brings-down-the-great-wall/","nota":"Livro de editora universitária com dez versões. Apresentação editorial consultada; livro não lido (pesquisa de 15/12/2026)."},{"titulo":"CHINA. Rede do Patrimônio Cultural Imaterial da China (ihchina.cn). 孟姜女传说 (Lenda de Meng Jiangnü), item I-8, literatura popular","url":"https://www.ihchina.cn/project_details/12196.html","nota":"Catálogo de instituição pública. Ficha da lista nacional chinesa (não da UNESCO), item I-8; esta ficha é a extensão de 2014 para Laiwu, Shandong. Texto conferido em 16/12/2026; o ano da primeira inclusão não foi conferido."}]}'::json),
    ('a-maldicao-de-kayako-saeki', 49, 'A Maldição de Kayako Saeki', 'Japão · Ficção cinematográfica', 'Kayako era casada com Takeo e tinha um filho, Toshio. Ela mantinha um diário no qual escrevia sobre seu amor não correspondido por outro homem, professor de seu filho.

Quando Takeo encontrou o diário, acreditou que estava sendo traído. Dominado pelo ciúme, assassinou Kayako. Toshio também se tornou parte da tragédia familiar, com diferenças entre as versões dos filmes.

O rancor extremo deixou uma maldição na casa: quem entrasse em contato com ela corria o risco de ser perseguido pelos espíritos.

A história foi criada para a franquia cinematográfica Ju-On, de Takashi Shimizu, mas utiliza a ideia tradicional do onryō: o espírito vingativo que permanece ligado ao sofrimento e ao rancor.', '/casa/img/cartas/kayako.jpg', '{"subtitulo":"Deu origem ao filme O Grito","pais":"Japão","ameaca":60,"encontro":6,"notaEncontro":"fique longe da casa onde os espiritos vingativos estão","categoria":"","provisoria":false,"fontes":[{"titulo":"YOO, Jennifer M. Dead Wet Girls versus Monstrous Mothers: The Female “Monster” in Japanese Horror Cinema. The Newsletter (IIAS), n. 94, 2023","url":"https://iias.asia/the-newsletter/article/dead-wet-girls-versus-monstrous-mothers-female-monster-japanese-horror","nota":"Divulgação acadêmica. Kayako, Toshio e Takeo nos filmes Ju-On, de Shimizu Takashi: personagem de ficção. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('kiyohime', 50, 'Kiyohime', 'Japão · Tradição do templo Dōjōji · Terror trágico', 'Kiyohime se apaixona por Anchin, um jovem monge que passa pela região durante uma peregrinação. Ele promete retornar, mas a abandona e tenta fugir por outro caminho. Quando descobre a mentira, Kiyohime é consumida pelo desespero e pela fúria, transformando-se em uma serpente gigantesca.

Anchin procura refúgio no templo Dōjōji, onde os monges o escondem debaixo de um grande sino. A criatura descobre seu esconderijo, enrola-se no sino e produz um calor tão intenso que o homem morre lá dentro.

A tragédia ficou preservada em narrativas e representações artísticas relacionadas ao templo.', '/casa/img/cartas/kiyohime.jpg', '{"subtitulo":"A mulher que se transformou numa serpente de fogo","pais":"Japão","ameaca":30,"encontro":2,"notaEncontro":"se vc frequentar templos","categoria":"","provisoria":false,"fontes":[{"titulo":"Dojoji engi emaki — Museu de História da Província de Hyogo","url":"https://rekihaku.pref.hyogo.lg.jp/en/digital_museum/ebanashi/sakuhin/st0004","nota":"Narrativa ilustrada medieval: promessa de Anchin, transformação em serpente, sino de Dōjōji. Consultado em 30/11/2026."}]}'::json),
    ('tamamo-no-mae', 51, 'Tamamo-no-Mae', 'Japão, região de Nasu · Lenda da raposa de nove caudas', 'Uma mulher extraordinariamente bela e inteligente conquista a confiança da corte imperial. Ela é conhecida como Tamamo-no-Mae.

Quando o imperador adoece misteriosamente, suspeitas recaem sobre a visitante. A mulher seria, na verdade, uma raposa sobrenatural disfarçada de humana. Nos relatos mais antigos, a raposa tem duas caudas; a de nove caudas, mais conhecida hoje, se firmou a partir do período Edo.

Perseguida por guerreiros, a criatura acaba sendo morta. Mas sua força maligna permanece ligada a uma pedra, conhecida como Sesshō-seki, que, segundo a tradição, mata os seres vivos que se aproximam dela.

A pedra existe como local cultural em Nasu; seus supostos poderes são parte da lenda.', '/casa/img/cartas/tamamo.jpg', '{"subtitulo":"A mulher cuja morte amaldiçoou uma pedra","pais":"Japão","ameaca":null,"encontro":1,"notaEncontro":"evitar a pedra","categoria":"","provisoria":false,"fontes":[{"titulo":"JAPAN TOURISM AGENCY. The Legend of the Nine-tailed Fox and the “Killing Stone” (Nasu, Tochigi), 2020","url":"https://www.mlit.go.jp/tagengo-db/en/R2-00679.html","nota":"Texto oficial de turismo. Sustenta a raposa de nove caudas, Tamamo no Mae, sua morte e a pedra Sesshō-seki, que mataria quem se aproximasse. Texto conferido em 15/12/2026."},{"titulo":"KAGAWA, Masanobu. Foxy Lady, Foxy “Yōkai”: How Japan’s “Kitsune” Bewitched the World. Nippon.com, 12 abr. 2023","url":"https://www.nippon.com/en/japan-topics/b02508/foxy-lady-foxy-yokai-how-japan%E2%80%99s-kitsune-bewitched-the-world.html","nota":"Divulgação com especialista. As nove caudas datam do período Edo; versões antigas têm duas. Trecho conferido em 15/12/2026."},{"titulo":"KYOTO UNIVERSITY LIBRARY. Otogi Zoshi, Ninth Story: Tamamo-no-mae. Rare Materials Digital Archive","url":"https://rmda.kulib.kyoto-u.ac.jp/en/item/rb00013524/explanation/otogi_09","nota":"Sinopse de acervo universitário da versão antiga (raposa de duas caudas): corte, doença do soberano, descoberta e caçada. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('kisaragi-station', 52, 'Kisaragi Station', 'Japão · Folclore digital · Terror psicológico', 'Em janeiro de 2004, uma usuária identificada como Hasumi começou a publicar mensagens num fórum japonês. Segundo seu relato, o trem que pegava habitualmente havia passado muito tempo sem parar.

Quando finalmente desceu, encontrou uma estação deserta chamada Kisaragi. Não reconhecia o lugar, não conseguia localizá-lo e ouvia sons estranhos ao redor. Outros internautas tentavam orientá-la enquanto suas mensagens se tornavam cada vez mais preocupantes.

A narrativa ganhou fama como uma estação que transportaria passageiros para outro mundo.', '/casa/img/cartas/kisaragi.jpg', '{"subtitulo":"A estação de trem que não existe","pais":"Japão","ameaca":9,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false,"fontes":[{"titulo":"NIPPON.COM. Japanese Urban Legends from the “Slit-Mouthed Woman” to “Kisaragi Station” (entrevista com Iikura Yoshiyuki), 27 dez. 2019","url":"https://www.nippon.com/en/articles/-/15901","nota":"Entrevista com pesquisador. Circulação de Kisaragi Station a partir do 2channel. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('hachishakusama', 53, 'Hachishakusama', 'Japão · História de terror publicada em 2008', 'Durante uma visita à casa dos avós, um menino ouve um som estranho vindo do jardim: algo semelhante a um repetido po... po... po....

Ele vê uma mulher impossivelmente alta. Ao contar aos avós, descobre que eles conhecem aquela presença e estão aterrorizados.

A família procura ajuda para protegê-lo. O garoto precisa permanecer num quarto com objetos de proteção e não deve abrir a porta, mesmo que ouça vozes familiares chamando por ele.', '/casa/img/cartas/hachishakusama.jpg', '{"subtitulo":"A mulher que não podia entrar no quarto","pais":"Japão","ameaca":10,"encontro":10,"notaEncontro":"criaturas malignas podem se trasnformar em qualquer um. desconfie","categoria":"","provisoria":false,"fontes":[{"titulo":"DEVLIN, Tara A. Hasshaku-sama. Kowabana, 6 set. 2017 (apresentação) e 22 out. 2017 (tradução)","url":"https://www.kowabana.net/2017/10/22/hasshaku-sama-2/","nota":"Tradução de narrativa do 2channel. Sustenta a mulher altíssima, o som “po po po” e o quarto protegido. Trechos consultados (pesquisa de 15/12/2026)."},{"titulo":"ASARI, Itsuki (朝里樹). ２ちゃんオカ板で語られた謎の巨女「八尺様」. Coluna 朝里樹の都市伝説タイムトリップ, web ムー","url":"https://web-mu.jp/history/41257/","nota":"Divulgação de pesquisador de lendas urbanas. Data a primeira postagem em 26/08/2008, no fórum de ocultismo do 2channel, e confirma o “po po po”, os avós e o quarto vedado. Texto conferido em 16/12/2026; a página não mostra a data de publicação."}]}'::json),
    ('mary-san', 54, 'Mary-san', 'Japão · Popularizada nas décadas de 1980–1990 · Assombração doméstica', 'Uma menina cresce e decide jogar fora uma boneca chamada Mary, companheira de infância que já não deseja guardar.

Naquela noite, o telefone toca. Uma voz infantil anuncia que Mary está num lugar distante.

Pouco depois, outra ligação. A voz diz que está mais perto.

Os telefonemas continuam, e a boneca parece aproximar-se cada vez mais da residência.

Até que a menina atende a última chamada e descobre que Mary já está atrás dela.', '/casa/img/cartas/mary-san.jpg', '{"subtitulo":"A boneca que telefonava para a antiga dona","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"DEVLIN, Tara A. Japanese Urban Legends: Mary-san. Kowabana, 9 jun. 2018","url":"https://www.kowabana.net/2018/06/09/mary-san/","nota":"Divulgação de lenda urbana. A boneca descartada e as ligações até “estou atrás de você”. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('ningen', 55, 'Ningen', 'Japão, relatos ambientados no oceano Antártico · Anos 2000 ·', 'Tripulantes de uma embarcação de pesquisa estariam navegando por águas geladas quando encontraram uma forma branca enorme, inicialmente confundida com um bloco de gelo ou animal marinho.

Quando o objeto se moveu, perceberam algo impossível: a criatura parecia ter características humanas, mas dimensões gigantescas.

A história passou a circular em fóruns japoneses, acompanhada de supostas fotografias e vídeos nunca confirmados como registros de um animal desconhecido.', '/casa/img/cartas/ningen.jpg', '{"subtitulo":"O ser humanoide encontrado nas águas geladas","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"GREENLAND, Felicity; HAYWARD, Philip. Ningen: The generation of media-lore concerning a giant, sub-Antarctic, aquatic humanoid and its relation to Japanese whaling activity. Shima, v. 14, n. 1, p. 134–151, 2020","url":"https://doi.org/10.21463/shima.14.1.10","nota":"Artigo acadêmico. Estuda o Ningen como narrativa criada na internet japonesa; não confirma o ser. Resumo e metadados (pesquisa de 15/12/2026)."}]}'::json),
    ('umibozu', 56, 'Umibōzu', 'Japão · Folclore marítimo tradicional · Yōkai aquático', 'Pescadores japoneses contam histórias sobre uma criatura gigantesca que surge repentinamente das águas durante viagens pelo oceano.

Seu corpo é escuro como a noite, com uma enorme cabeça arredondada que lembra a de um monge budista. Em algumas versões, aparece quando o mar está calmo, transformando a tranquilidade em uma tempestade aterrorizante.

A criatura se ergue acima dos barcos e tenta destruí-los, provocando ondas violentas e arrastando embarcações para o fundo do mar.

Segundo certas narrativas, o Umibōzu exige que os marinheiros lhe entreguem um recipiente para recolher água e afundar o barco. A única maneira de enganá-lo seria oferecer um recipiente sem fundo, impedindo que consiga enchê-lo.', '/casa/img/cartas/umibozu.jpg', '{"subtitulo":"O monge negro que afundava embarcações","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"BYU LIBRARY. Umibōzu. BYU Bakemono (Brigham Young University)","url":"https://bakemono.lib.byu.edu/yokai/umibozu","nota":"Verbete de acervo universitário. Sustenta o pedido de um balde ou barril para afundar o barco e a saída de entregar um sem fundo. Texto conferido em 15/12/2026."},{"titulo":"MUSEUM OF INTERNATIONAL FOLK ART. Netsuke of Umibozu, Suzuki Shisui, 2023. Google Arts & Culture","url":"https://artsandculture.google.com/asset/netsuke-of-umibozu-suzuki-shisui/KQHdjMsd4OgnSQ?hl=en","nota":"Texto curatorial. O “monge do mar” escuro, temido por pescadores. Não trata do recipiente sem fundo. Texto consultado (pesquisa de 15/12/2026)."}]}'::json),
    ('kappa', 57, 'Kappa', 'Japão · Yōkai aquático — versão de Okayama', 'Numa história contada em Okayama, crianças brincam perto da água quando um menino desconhecido aparece e as desafia para uma luta de sumô.

Ao observá-lo, elas percebem que estão diante de um Kappa. No alto de sua cabeça existe uma cavidade cheia de água, da qual depende a força da criatura.

As crianças encontram uma maneira de enfrentar o desafiante sem lutar: começam a sacudir as próprias cabeças. O Kappa imita o movimento e derrama a água que carregava.

Sem sua força, a criatura precisa se afastar. As crianças escapam do confronto usando justamente a característica que tornava o adversário poderoso.', '/casa/img/cartas/kappa.jpg', '{"subtitulo":"A água que guarda sua força","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"FOSTER, Michael Dylan. The Metamorphosis of the Kappa: Transformation of Folklore to Folklorism in Japan. Asian Folklore Studies, v. 57, p. 1–24, 1998","url":"https://dl.ndl.go.jp/pid/10209528","nota":"Artigo acadêmico (cópia digital da Biblioteca Nacional do Japão). A p. 4 traz a versão de Okayama: menino desconhecido, desafio de sumô, água no prato da cabeça, crianças sacodem a cabeça, o Kappa imita, derrama a água e vai embora sem forças (Foster cita Ishikawa 1985). PDF conferido em 16/12/2026."}]}'::json),
    ('bakunawa', 58, 'Bakunawa', 'Filipinas · Tradições folclóricas sobre eclipses', 'Uma versão conta que o céu possuía sete luas. Uma enorme criatura serpentiforme, encantada pela beleza delas, começou a devorá-las uma por uma.

Quando restou apenas a última, as comunidades temeram que a noite permanecesse eternamente escura.

Para afastar Bakunawa, as pessoas começaram a fazer barulho com tambores e objetos de metal, tentando obrigá-la a devolver a lua.

O mais interessante é a conexão entre o enredo e as práticas culturais relacionadas aos eclipses.', '/casa/img/cartas/bakunawa.jpg', '{"subtitulo":"A criatura que tentou devorar a última lua","pais":"Filipinas","ameaca":1,"encontro":1,"notaEncontro":"vamos esperar e fazer muito barulho para que ela n devore nossa única lua","categoria":"","provisoria":false,"fontes":[{"titulo":"GABICA, Dexter G. Exploring the ethnomathematics in Philippine folklore: The Legend of Bakunawa. Ethnomathematics Journal, v. 6, n. 2, p. 121–138, 2025","url":"https://doi.org/10.21831/ej.v6i2.88776","nota":"Artigo acadêmico sobre a serpente e as sete luas. Resumo e trechos (pesquisa de 15/12/2026)."},{"titulo":"THE ASWANG PROJECT. Bakunawa and the Seven Moons: The Original Bisaya Story (narrativa de Fernando A. Buyser, com tradução)","url":"https://www.aswangproject.com/bakunawa-and-the-seven-moons-the-original-story-with-translation-and-annotations/","nota":"Tradução comentada de versão escrita do século XX. Sustenta as luas devoradas e o barulho para salvar a última. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('o-fusca-amarelo-da-rodovia-karak', 59, 'O Fusca Amarelo da Rodovia Karak', 'Malásia · Relatos populares desde os anos 1990', 'Um motorista atravessa uma rodovia montanhosa durante a madrugada e encontra um Fusca amarelo trafegando lentamente.

Ele ultrapassa o veículo, mas, minutos depois, o mesmo carro aparece novamente à frente.

A situação se repete. Em algumas versões, ao observar o interior do automóvel, o motorista percebe que não existe ninguém dirigindo.

A narrativa se tornou associada à reputação perigosa da rodovia Karak, marcada por acidentes reais', '/casa/img/cartas/fusca-amarelo-da-rodovia-karak.jpg', '{"subtitulo":"O carro que reaparecia sem motorista","pais":"Malásia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"CHAN, Mick. The legend of the Yellow Beetle on the Karak Highway. paultan.org, 31 out. 2019","url":"https://paultan.org/2019/10/31/the-legend-of-the-yellow-beetle-on-the-karak-highway/","nota":"Jornalismo local. Registra a lenda do Fusca amarelo que reaparece na estrada; não verifica o fenômeno. Trechos consultados (pesquisa de 15/12/2026)."}]}'::json),
    ('a-mulher-do-tunel-de-mount-victoria', 60, 'A Mulher do Túnel de Mount Victoria', 'Wellington, Nova Zelândia · Tradição mais antiga ainda difundida hoje', 'Durante a construção do túnel de Mount Victoria, em 1931, Phyllis Symons, de 17 anos, foi assassinada e enterrada na área da obra.

Depois da descoberta do crime, a região passou a ser associada à presença de seu espírito.

Uma tradição difundida entre motoristas diz que buzinar ao atravessar o túnel pode homenagear a vítima ou manter a assombração afastada.

O assassinato aconteceu de verdade, e o culpado foi condenado no mesmo ano. A assombração e o motivo das buzinas pertencem à tradição.', '/casa/img/cartas/mulher-do-tunel-de-mount-victoria.jpg', '{"subtitulo":"O fantasma que os motoristas tentam afastar","pais":"Nova Zelândia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"COURTS OF NEW ZEALAND. Information sheet: Old High Court — dark times (caso George Errol Coats, 1931)","url":"https://www.courtsofnz.govt.nz/assets/2-Learn-About-Our-Courts/Information-sheet-Old-High-Court-dark-times.pdf","nota":"Documento oficial. Phyllis Symons foi morta em 1931 e achada nas escavações do túnel; Coats foi condenado e executado em 17/12/1931. Trecho conferido em 15/12/2026."},{"titulo":"NEW ZEALAND TRANSPORT AGENCY. Mt Victoria Tunnel Upgrade Stage 2, boletim de fev. 2016 (seção histórica)","url":"https://www.nzta.govt.nz/assets/projects/mt-victoria-tunnel-upgrade-stage-2/Mt-Victoria-Tunnel-Upgrade-Stage-2-Feb-2016-.pdf","nota":"Órgão público. Registra o crime, a abertura do túnel em 1931 e o costume de buzinar ligado à história. Trecho consultado (pesquisa de 15/12/2026)."},{"titulo":"1NEWS. Mysterious plaque appears for Wellington teen murdered in 1931, 24 jul. 2025","url":"https://www.1news.co.nz/2025/07/24/mysterious-plaque-appears-for-wellington-teen-murdered-in-1931","nota":"Jornalismo. Motoristas ainda buzinam no túnel, alguns em homenagem a ela. Trecho conferido em 15/12/2026."}]}'::json)
ON CONFLICT (id) DO UPDATE SET
    numero = EXCLUDED.numero,
    nome = EXCLUDED.nome,
    origem = EXCLUDED.origem,
    historia = EXCLUDED.historia,
    imagem = EXCLUDED.imagem,
    attributes = EXCLUDED.attributes;

DO $conferencia$
DECLARE
    oficiais constant text[] := ARRAY['loira-do-banheiro', 'saci-perere', 'negrinho-do-pastoreio', 'ana-jansen', 'a-boneca-da-xuxa', 'a-faca-do-fofao', 'a-gangue-dos-palhacos', 'o-et-de-varginha', 'romaozinho', 'a-procissao-das-almas', 'barbara-dos-prazeres', 'homem-do-saco', 'boitata', 'la-ursa', 'almamula', 'el-hombre-caiman', 'a-ilha-das-bonecas', 'a-bruxa-de-guadalupe', 'a-freira-do-hospital-de-torreon', 'maria-de-avila', 'slender-man', 'polybius', 'the-hands-resist-him', 'morgan-s-corner', 'annabelle', 'as-escadas-no-meio-da-floresta', 'a-dama-pe-de-cabra', 'barba-azul', 'the-crying-boy', 'sereias', 'selkie', 'leprechaun', 'o-holandes-voador', 'o-flautista-de-hamelin', 'peter-stumpp', 'this-man', 'licaao', 'as-sereias-de-odisseu', 'silverpilen', 'black-volga', 'o-passaro-negro-de-chernobyl', 'alyoshenka', 'baba-yaga', 'bush-baby', 'mamlambo', 'o-jogo-do-elevador', 'kuldhara', 'meng-jiangnu', 'a-maldicao-de-kayako-saeki', 'kiyohime', 'tamamo-no-mae', 'kisaragi-station', 'hachishakusama', 'mary-san', 'ningen', 'umibozu', 'kappa', 'bakunawa', 'o-fusca-amarelo-da-rodovia-karak', 'a-mulher-do-tunel-de-mount-victoria'];
    extras integer;
BEGIN
    SELECT count(*) INTO extras FROM legends WHERE NOT (id = ANY (oficiais));
    IF extras > 0 THEN
        RAISE EXCEPTION 'O banco tem % lenda(s) com ID fora do catálogo oficial. Nada foi alterado.', extras
            USING HINT = 'Nenhuma carta é removida automaticamente. Revise a tabela legends manualmente.';
    END IF;
    IF (SELECT count(*) FROM legends) <> 60
       OR (SELECT count(DISTINCT numero) FROM legends) <> 60
       OR (SELECT min(numero) FROM legends) <> 1
       OR (SELECT max(numero) FROM legends) <> 60 THEN
        RAISE EXCEPTION 'O catálogo resultante não tem exatamente as posições 1 a 60. Nada foi alterado.';
    END IF;
    RAISE NOTICE 'Catálogo sincronizado: 60 lendas.';
END
$conferencia$;

COMMIT;
