// Gerado automaticamente. Edite public/lendas-ra.json.
export type Fonte = { titulo: string; url?: string; nota?: string }

export type Lenda = {
  id: string
  numero: number
  nome: string
  subtitulo: string
  origem: string
  pais: string
  historia: string
  ameaca: number | null
  encontro: number | null
  notaEncontro: string
  categoria: string
  imagem: string
  provisoria?: boolean
  fontes?: Fonte[]
}

export const lendas: Lenda[] = [
  {
    "id": "loira-do-banheiro",
    "numero": 1,
    "nome": "Loira do Banheiro",
    "subtitulo": "",
    "origem": "Guaratinguetá, Brasil · Lenda escolar",
    "pais": "Brasil",
    "historia": "Filha do Visconde de Guaratinguetá, Maria Augusta teve um casamento arranjado ainda adolescente, separou-se e foi para Paris, onde morreu aos 26 anos, em 1891.\n\nSua trajetória passou a ser associada a uma das assombrações escolares mais famosas do Brasil.\n\nDepois de sua morte, o corpo de Maria Augusta foi levado de volta ao Brasil e, segundo a tradição local, permaneceu durante meses em uma urna de vidro na residência da família.\n\nA mãe não queria se separar definitivamente da filha.\n\nNesse período, funcionários da casa teriam relatado acontecimentos estranhos: vultos femininos, um piano que parecia tocar e o perfume de rosas brancas.\n\nPosteriormente, a propriedade se tornou uma escola.\n\nAs histórias sobre o espírito da jovem continuaram circulando. Estudantes passaram a associá-la aos corredores e banheiros, enquanto funcionários também relatariam manifestações que não conseguiam explicar.\n\nAté hoje, existem relatos de medo entre alunos e afirmações de funcionários sobre acontecimentos estranhos.",
    "ameaca": 80,
    "encontro": 9,
    "notaEncontro": "se invocar ou estiver no banheiro que alguem invocou ja era pra vc",
    "categoria": "",
    "imagem": "/casa/img/cartas/loira.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BATISTA, Sunair Pereira Fonseca. Práticas de letramento literário a partir de narrativas orais de Alto Paraguai – MT. Dissertação (Mestrado Profissional em Letras), UNEMAT, 2019, p. 66",
        "url": "https://profletras.ufrn.br/wp-content/uploads/2025/08/SUNAIR-PEREIRA-FONSECA-BATISTA.pdf",
        "nota": "Dissertação. Registra uma versão escolar da lenda; não é investigação biográfica. Trecho consultado (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "GUARATINGUETÁ. Plano Diretor de Turismo Revisional 2022–2025, seção Escola Estadual Conselheiro Rodrigues Alves, p. 35",
        "url": "https://guaratingueta.sp.gov.br/wp-content/uploads/2023/11/PDTR-Guaratingueta-2022-Nova-versao-Finalizada.pdf",
        "nota": "Documento municipal. Liga a escola à memória de Maria Augusta e à morte dela em 1891; a assombração é atribuição da lenda. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "saci-perere",
    "numero": 2,
    "nome": "Saci Pererê",
    "subtitulo": "Se o redemoinho passou, ele estava dentro.",
    "origem": "Brasil · Folclore tradicional de raízes indígenas, africanas e europeias",
    "pais": "Brasil",
    "historia": "Um menino de uma perna só, gorro vermelho e cachimbo. Nasceu da mistura de crenças indígenas, africanas e europeias e virou o rosto mais conhecido do folclore brasileiro.\n\nNas histórias mais conhecidas, prefere a travessura ao perigo: esconde objetos, embaraça a crina dos cavalos, apaga o fogo e deixa o leite azedar. Tudo para rir de quem fica procurando. Em outros relatos, porém, também castiga e assusta.\n\nDizem que dá para prendê-lo jogando uma peneira em cima do redemoinho e tirando o gorro dele. Sem o gorro, ele obedece.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/saci.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "COSTA, Andriolli. O Saci centenário: uma análise mitocrítica de Saci Pererê – resultado de um inquérito. Boitatá, v. 16, n. 31, p. 26–36, 2021",
        "url": "https://doi.org/10.5433/boitata.2021v16.e42406",
        "nota": "Artigo acadêmico. Analisa o inquérito de Monteiro Lobato e o Saci ora ajudante, ora castigador. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "negrinho-do-pastoreio",
    "numero": 3,
    "nome": "Negrinho do Pastoreio",
    "subtitulo": "O menino que foi abandonado num formigueiro",
    "origem": "Rio Grande do Sul, Brasil · Folclore afro-brasileiro e cristão",
    "pais": "Brasil",
    "historia": "Um menino escravizado recebe a responsabilidade de cuidar dos cavalos de um fazendeiro cruel.\n\nQuando um dos animais desaparece, o homem o pune violentamente e abandona a criança num formigueiro, esperando que morra.\n\nNa manhã seguinte, encontra uma cena impossível: o menino está vivo, sem ferimentos, acompanhado de Nossa Senhora e dos animais desaparecidos.\n\nA criança parte livre, enquanto o fazendeiro percebe a gravidade de sua crueldade.",
    "ameaca": null,
    "encontro": 9,
    "notaEncontro": "se vc pegar o trem errado pode cair na estação da morte mesmo",
    "categoria": "",
    "imagem": "/casa/img/cartas/negrinho-do-pastoreio.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "TAMBARA, Elomar. A leitura escolar como construção ideológica: o caso da lenda do Negrinho do Pastoreio (1857-1906). Revista História da Educação (ASPHE/UFRGS)",
        "url": "https://seer.ufrgs.br/index.php/asphe/article/view/29202",
        "nota": "Versões da lenda (formigueiro, Nossa Senhora), cristianização e versão de João Simões Lopes Neto. Consultado em 30/11/2026."
      }
    ]
  },
  {
    "id": "ana-jansen",
    "numero": 4,
    "nome": "Ana Jansen",
    "subtitulo": "A carruagem da mulher condenada a vagar pelas ruas",
    "origem": "São Luís, Maranhão · Lenda urbana com figura histórica real",
    "pais": "Brasil",
    "historia": "Ana Joaquina Jansen foi uma mulher poderosa da elite maranhense do século XIX, cuja memória ficou cercada de controvérsias e narrativas sobre maus-tratos a pessoas escravizadas.\n\nDepois de sua morte, surgiu a tradição de que ela havia sido condenada a percorrer eternamente as ruas de São Luís numa carruagem fantasmagórica.\n\nAlgumas versões descrevem cavalos decapitados e um cocheiro igualmente sem cabeça.\n\nO castigo sobrenatural seria consequência das crueldades atribuídas à personagem",
    "ameaca": 9,
    "encontro": 9,
    "notaEncontro": "se vc pegar o trem errado pode cair na estação da morte mesmo",
    "categoria": "",
    "imagem": "/casa/img/cartas/ana-jansen.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ABRANTES, Elizabeth Sousa. A Senhora do Maranhão: Ana Jansen em São Luís do século XIX. Revista Iluminus, v. 3, n. 1, 2026",
        "url": "https://doi.org/10.18764/2966-1196v3n1e29849",
        "nota": "Artigo acadêmico. Distingue a Ana Jansen histórica da personagem da carruagem; a carruagem é tradição narrativa. Resumo e trechos (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-boneca-da-xuxa",
    "numero": 5,
    "nome": "A Boneca da Xuxa",
    "subtitulo": "O brinquedo que teria sido possuído",
    "origem": "Brasil · Anos 1980–1990 · Pânico popular envolvendo brinquedos",
    "pais": "Brasil",
    "historia": "Famílias brasileiras passaram a contar histórias sobre bonecas da apresentadora Xuxa que se moveriam sozinhas ou tentariam atacar crianças durante a noite.\n\nAlgumas versões falavam de olhos que acompanhavam pessoas e de bonecas encontradas em posições diferentes daquelas em que haviam sido deixadas.\n\nOs boatos se misturavam a acusações de mensagens satânicas escondidas em músicas, que eram reproduzidas ao contrário.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/boneca-da-xuxa.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BRUM, Lucas Pacheco. Imagens de referência: uma trama entre cultura visual e a educação da cultura visual. Dissertação (Mestrado em Artes), UnB, 2017, p. 46",
        "url": "https://repositorio.unb.br/handle/10482/24513",
        "nota": "Dissertação. Registra a circulação das histórias sobre a boneca. Fonte sobre crenças, não sobre fatos sobrenaturais. Trecho consultado (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "OLIVEIRA, Larissa Nascimento Lopes de. Gestos nostálgicos na televisão brasileira. Dissertação, UFPB, 2020, p. 131–133",
        "url": "https://repositorio.ufpb.br/jspui/handle/123456789/22808",
        "nota": "Dissertação. Boatos e acusações de pacto no imaginário religioso e midiático. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-faca-do-fofao",
    "numero": 6,
    "nome": "A Faca do Fofão",
    "subtitulo": "O segredo que as famílias encontravam dentro do boneco",
    "origem": "Brasil · Anos 1980 · Lenda urbana envolvendo brinquedos",
    "pais": "Brasil",
    "historia": "Começou a circular o boato de que bonecos do personagem Fofão escondiam um punhal no interior do corpo.\n\nAlguns adultos abriram os brinquedos e encontraram uma peça rígida e pontiaguda, interpretada como evidência da história.\n\nLogo surgiram novas versões, incluindo acusações de pactos malignos e brinquedos que teriam sido enviados para prejudicar crianças.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/faca-do-fofao.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "OLIVEIRA, Larissa Nascimento Lopes de. Gestos nostálgicos na televisão brasileira. Dissertação, UFPB, 2020, p. 129–131",
        "url": "https://repositorio.ufpb.br/jspui/handle/123456789/22808",
        "nota": "Dissertação. Documenta o boato e explica que a “faca” era o encaixe da cabeça no corpo do boneco (segundo reportagens citadas pela autora). Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-gangue-dos-palhacos",
    "numero": 7,
    "nome": "A Gangue dos Palhaços",
    "subtitulo": "O terror das crianças nas ruas",
    "origem": "Brasil, especialmente São Paulo · Anos 1980–1990 · Lenda urbana",
    "pais": "Brasil",
    "historia": "Crianças começavam a ouvir de colegas que homens vestidos de palhaço estavam circulando pelas ruas em veículos suspeitos.\n\nSegundo as histórias, ofereciam doces ou brinquedos para atrair crianças e sequestrá-las.\n\nOs relatos se espalhavam entre escolas e famílias, criando medo de qualquer desconhecido fantasiado.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/gangue-dos-palhacos.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "RECORD. Terrores Urbanos: A Gangue dos Palhaços, 8 jan. 2019",
        "url": "https://recordtvjapan.com/record/2019/01/08/terrores-urbanos-a-gangue-dos-palhacos/",
        "nota": "Adaptação televisiva. Registra a circulação da história dos palhaços numa Kombi; não comprova uma quadrilha real. Página consultada (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "CORREIO. Série do Canal Brasil revela os bastidores do Notícias Populares, 2023",
        "url": "https://www.correio24horas.com.br/entretenimento/serie-do-canal-brasil-revela-os-bastidores-do-noticias-populares-0923",
        "nota": "Jornalismo. Contexto do jornal Notícias Populares, associado às recontagens. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-et-de-varginha",
    "numero": 8,
    "nome": "O ET de Varginha",
    "subtitulo": "A criatura que três jovens confundiram com o Diabo",
    "origem": "Minas Gerais, Brasil · 1996 · Mistério e ufologia popular",
    "pais": "Brasil",
    "historia": "Em 20 de janeiro de 1996, três jovens atravessavam um terreno na cidade de Varginha quando afirmaram ter encontrado uma criatura agachada.\n\nDescreveram pele marrom, aparência oleosa e olhos avermelhados. Uma das testemunhas contou que acreditou ter visto o próprio Diabo.\n\nLogo começaram a circular rumores de que militares haviam capturado seres desconhecidos e levado seus corpos para exames secretos",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/et-de-varginha.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "FUNDAÇÃO CULTURAL DO MUNICÍPIO DE VARGINHA. Processo de registro de bem imaterial: O Caso do E.T. e a identidade varginhense, 2023–2025, p. 67",
        "url": "https://turismo.varginha.mg.gov.br/wp-content/uploads/2024/05/DOSSIE-DE-REGISTRO-CASO-ET-DE-VARGINHA.pdf",
        "nota": "Dossiê de patrimônio cultural. Registra o relato das três jovens em 20/01/1996 e a memória local; não comprova a criatura. Trechos consultados (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "ALMEIDA, Rafael Antunes. “Objetos intangíveis”: Ufologia, ciência e segredo. Tese (Doutorado em Antropologia), UnB, 2015",
        "url": "https://doi.org/10.26512/2015.08.T.19242",
        "nota": "Tese; fonte contextual sobre como a ufologia produz evidências. Resumo e registro (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "romaozinho",
    "numero": 9,
    "nome": "Romãozinho",
    "subtitulo": "O menino que condenou a própria família",
    "origem": "Brasil · Goiás",
    "pais": "Brasil",
    "historia": "Um menino come a refeição que deveria levar ao pai e inventa que sua mãe a entregou a outro homem. Enfurecido, o pai mata a esposa. Antes de morrer, ela amaldiçoa o filho, que passa a vagar pelo mundo sem crescer, assustando pessoas e atormentando animais.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/romaozinho.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ANJOS, Ana Carolina Costa dos; BIANO, Vanilza de Aguiar; VIEIRA, Paulo Alberto dos Santos. A Lei 10.639/03 e novos olhares para as lendas Romãozinho e O Negrinho do Pastoreio de Luís da Câmara Cascudo. Revista da ABPN, v. 18, n. 46, 2024",
        "url": "https://abpnrevista.org.br/site/article/view/1729",
        "nota": "Artigo acadêmico. Leitura crítica da versão de Câmara Cascudo. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-procissao-das-almas",
    "numero": 10,
    "nome": "A Procissão das Almas",
    "subtitulo": "A vela que virou um osso",
    "origem": "Cidade de Goiás · Tradição oral registrada em literatura regional",
    "pais": "Brasil",
    "historia": "Uma mulher observa pela janela uma procissão silenciosa. Os participantes usam roupas brancas, carregam velas e caminham pelas ruas escuras, embora não houvesse celebração religiosa prevista.\n\nUm dos encapuzados entrega uma vela à mulher, dizendo que voltará para buscá-la.\n\nNo dia seguinte, ela abre a gaveta onde guardou o objeto e encontra um osso humano.\n\nEssa narrativa é especialmente valiosa porque aparece em fontes da própria cultura goiana, incluindo a Secretaria de Estado da Cultura.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/procissao-das-almas.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "MARTINS FILHO, José Reinaldo Felipe. Mística e espiritualidade vivencial na literatura de Cora Coralina. Caminhos, v. 21, n. 2, p. 380–404, 2023, p. 391–392",
        "url": "https://doi.org/10.18224/cam.v21i2.13379",
        "nota": "Artigo acadêmico. Descreve, a partir do conto de Cora Coralina, a vela que vira osso na manhã seguinte. Resumo e trecho (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "GOIÁS. Secretaria de Estado da Cultura. Procissão dos Penitentes (Semana Santa em Goiás), seção “Lendas”",
        "url": "https://goias.gov.br/cultura/semana-santa-em-goias/procissoes/procissao-dos-penitentes/",
        "nota": "Órgão público. Registra a lenda da vela entregue pelo encapuzado e do osso humano encontrado na gaveta (na versão da página, ele volta na semana seguinte). Texto conferido em 16/12/2026; página sem data."
      }
    ]
  },
  {
    "id": "barbara-dos-prazeres",
    "numero": 11,
    "nome": "Bárbara dos Prazeres",
    "subtitulo": "A bruxa que precisava de sangue para recuperar a juventude",
    "origem": "Arco do Teles, Centro do Rio · Tradição histórica",
    "pais": "Brasil",
    "historia": "A história fala de uma mulher portuguesa que chega ao Brasil no século XVIII. Após crimes atribuídos a ela, Bárbara acaba vivendo nas proximidades do Arco do Teles.\n\nCom o envelhecimento, passa a temer perder a beleza. Segundo o folclore, recorre à magia e ao sangue de crianças e animais na tentativa de recuperar a juventude.\n\nSua reputação torna o Arco um lugar temido.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/barbara-dos-prazeres.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "FORNI, Luísa da Silva. Bárbara dos prazeres: um caso de infanticídio no Rio de Janeiro Oitocentista. Anais do Encontro de História da ANPUH-Rio, 2024",
        "url": "https://www.encontro2024.rj.anpuh.org/anais/trabalhos/lista",
        "nota": "Trabalho acadêmico sobre a personagem e a construção de sua memória; não confirma os crimes da lenda. Título e resumo; texto integral não consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "homem-do-saco",
    "numero": 12,
    "nome": "Homem do Saco",
    "subtitulo": "O desconhecido que levava crianças",
    "origem": "Brasil, Portugal, Espanha e América Latina · Folclore de advertência",
    "pais": "Brasil",
    "historia": "Uma criança desobedece aos pais e sai sozinha. Um homem misterioso, carregando um enorme saco, aparece oferecendo doces ou prometendo levá-la para algum lugar.\n\nSegundo versões da história, crianças capturadas são levadas para longe e nunca mais retornam.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/homem-do-saco.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "PIRES, Flávia. Ser adulta e pesquisar crianças: explorando possibilidades metodológicas na pesquisa antropológica. Revista de Antropologia, v. 50, n. 1, 2007",
        "url": "https://doi.org/10.1590/S0034-77012007000100006",
        "nota": "Artigo acadêmico; fonte contextual. Registra o Homem do Saco no imaginário infantil de Catingueira (PB); não traz enredo único. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "boitata",
    "numero": 13,
    "nome": "Boitatá",
    "subtitulo": "A serpente de fogo que castigava os destruidores das matas",
    "origem": "Brasil · Folclore tradicional, com registro de 1560",
    "pais": "Brasil",
    "historia": "Na versão de Simões Lopes Neto, no conto “A Mboitatá” (1913), uma cobra gigantesca atravessa um período de escuridão e enchentes, escondendo-se até que o mundo volte ao normal.\n\nFaminta, começa a devorar os olhos dos animais. Aos poucos, seu corpo ganha uma luminosidade extraordinária.\n\nEla passa a ser conhecida como Boitatá, uma serpente feita de fogo.\n\nEm outras versões, castiga aqueles que provocam incêndios e destroem a natureza.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/boitata.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BERTUSSI, Lisana. Simões Lopes Neto: lendas e mitos gaúchos. Boitatá, v. 1, n. 2, p. 12–19, 2006",
        "url": "https://doi.org/10.5433/boitata.2006v1.e30670",
        "nota": "Artigo acadêmico. Descreve a versão de “A Mboitatá”: escuridão, enchente, olhos devorados e serpente luminosa. Resumo e trecho (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "LOPES NETO, João Simões. Lendas do sul. Pelotas: Echenique e Irmão, 1913. Conto “A Mboitatá”",
        "url": "https://literaturabrasileira.ufsc.br/documentos?id=144753",
        "nota": "Obra literária de onde vem a versão do relato. Registro bibliográfico da UFSC; o conto não foi relido nesta consulta (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "ANCHIETA, José de. Carta ao P. Diogo Laínes sobre as coisas naturais de São Vicente, 31 de maio de 1560. Em: Digesto Econômico, n. 477, mar./abr. 2014, p. 39 (Associação Comercial de São Paulo)",
        "url": "https://afif.com.br/wp-content/uploads/2015/01/carta-de-anchieta.pdf",
        "nota": "Edição em português da carta (tradução, com notas). Registra o “baêtatá, isto é ‘coisa de fogo’”, que aparece de noite e ataca os índios. Trecho conferido em 16/12/2026; o original em latim não foi consultado."
      }
    ]
  },
  {
    "id": "la-ursa",
    "numero": 14,
    "nome": "La Ursa",
    "subtitulo": "O urso mascarado que percorre as ruas",
    "origem": "Pernambuco e Paraíba, Brasil · Tradição carnavalesca",
    "pais": "Brasil",
    "historia": "Durante o Carnaval, um urso mascarado percorre as ruas acompanhado por músicos. Seu corpo é coberto por uma fantasia de estopa, pelúcia ou outros materiais, enquanto uma grande cabeça colorida esconde o rosto de quem está dentro.\n\nNa encenação, um domador conduz o animal, que dança, provoca o público e pode fingir uma tentativa de fuga. Algumas apresentações também incluem um caçador. Enquanto o cortejo avança, seus participantes pedem pequenas contribuições aos moradores.\n\nA aparência do urso causa medo em algumas crianças, mas também desperta curiosidade. Há brincantes que levantam a máscara para mostrar o próprio rosto e tranquilizá-las.\n\nNão existe uma explicação única para a origem da brincadeira. Entre as hipóteses estão antigos espetáculos europeus com ursos adestrados, transformados pelas comunidades brasileiras em uma manifestação própria do Carnaval.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/la-ursa.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "CNFCP/IPHAN. Entre máscaras e gigantes: Os Juliões do carnaval de Olinda. Catálogo da Sala do Artista Popular, n. 214, 2025, p. 15–16",
        "url": "https://www.gov.br/iphan/pt-br/unidades-especiais/centro-nacional-de-folclore-e-cultura-popular/CatlogoOnlineSAP214.pdf",
        "nota": "Catálogo de instituição pública. La Ursa como brincadeira do carnaval pernambucano. Referência entregue pelo autor; PDF conferido em 15/12/2026."
      },
      {
        "titulo": "SANTOS, Marília. “A La Ursa quer dinheiro, quem não dá é pirangueiro”: transformações no carnaval das La Ursas em São Caitano (PE). Orfeu, v. 6, n. 1, 2021",
        "url": "https://doi.org/10.5965/2525530406012021e0009",
        "nota": "Artigo acadêmico. Transformações da brincadeira em São Caitano. Referência entregue pelo autor; texto completo no portal da UDESC."
      }
    ]
  },
  {
    "id": "almamula",
    "numero": 15,
    "nome": "Almamula",
    "subtitulo": "A mulher condenada a arrastar correntes",
    "origem": "Santiago del Estero · Folclore rural",
    "pais": "Argentina",
    "historia": "Segundo antigas narrativas, uma mulher é condenada a transformar-se numa mula monstruosa depois de uma relação proibida por normas morais e religiosas de sua comunidade.\n\nDurante as noites de tempestade, ela atravessa povoados arrastando correntes, com fogo saindo da boca e dos olhos.\n\nSeus gritos parecem humanos, como se ainda estivesse sofrendo pelo castigo recebido.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/almamula.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "DÍAZ LEDESMA, Lucas Gabriel. Magia, desposesión y poder soberano: análisis de relaciones de género en torno a las almamulas y estudiantes de magia en Santiago del Estero, Argentina. La Ventana, 2017",
        "url": "https://sedici.unlp.edu.ar/handle/10915/102250",
        "nota": "Artigo acadêmico (em espanhol). Analisa a almamula em narrativas de Santiago del Estero. Registro e resumo (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "el-hombre-caiman",
    "numero": 16,
    "nome": "El Hombre Caimán",
    "subtitulo": "O homem que não conseguiu voltar à forma humana",
    "origem": "Plato, Colômbia · Lenda regional do rio Magdalena",
    "pais": "Colômbia",
    "historia": "Saúl Montenegro era um homem que desejava observar secretamente as mulheres enquanto elas se banhavam no rio.\n\nPara isso, procura ajuda sobrenatural e consegue uma substância capaz de transformá-lo temporariamente em jacaré.\n\nO plano parece funcionar, mas algo dá errado com o encantamento necessário para recuperar sua aparência humana.\n\nSaúl acaba preso numa forma híbrida, metade homem, metade jacaré.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/el-hombre-caiman.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ACEVEDO-MERLANO, Álvaro-Alfonso; LLINAS-PIZARRO, Raiza-Andrea; MARTINEZ-CASTIBLANCO, Danny. Inventario participativo del patrimonio cultural inmaterial del municipio de Plato en Magdalena, Colombia. Revista de Folklore, n. 455, 2020",
        "url": "https://funjdiaz.net/folklore/07ficha.php?ID=4557&NUM=455",
        "nota": "Pesquisa etnográfica (em espanhol). Documenta a lenda como patrimônio imaterial de Plato. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-ilha-das-bonecas",
    "numero": 17,
    "nome": "A Ilha das Bonecas",
    "subtitulo": "O homem que tentou apaziguar uma menina morta",
    "origem": "Xochimilco, México · Lenda contemporânea ligada a um lugar real",
    "pais": "México",
    "historia": "Don Julián Santana Barrera viveu durante décadas numa área dos canais de Xochimilco.\n\nSegundo a tradição, uma menina teria morrido afogada nas proximidades. Julián passou a acreditar que o espírito dela permanecia no lugar.\n\nPara oferecer proteção ou acalmar a presença, começou a pendurar bonecas entre as árvores.\n\nCom o tempo, centenas de bonecas passaram a cobrir a ilha, criando uma paisagem extremamente inquietante.\n\nO homem e a coleção existiram",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/ilha-das-bonecas.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "VARGAS BALDERAS, Dalinka Belequi; BOLAÑOS RODRÍGUEZ, Ernesto; NAVARRO GALVEZ, Maribel. Black Tourism and the Impact on Society with a Focus on Isla de las Muñecas. Mexican Bioethics Review ICSa, v. 6, n. 12, p. 22–26, 2025",
        "url": "https://repository.uaeh.edu.mx/revistas/index.php/MBR/article/download/13531/12147/93209",
        "nota": "Artigo acadêmico; fonte contextual sobre a ilha como destino turístico. Não confirma a menina afogada. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-bruxa-de-guadalupe",
    "numero": 18,
    "nome": "A Bruxa de Guadalupe",
    "subtitulo": "A criatura voadora que teria atacado um policial",
    "origem": "Nuevo León, México · 2004 · Suposto avistamento de bruxa",
    "pais": "México",
    "historia": "Na madrugada de 16 de janeiro de 2004, um policial chamado Leonardo Samaniego realizava uma ronda em Guadalupe.\n\nEle afirmou ter visto uma figura semelhante a uma mulher descendo de uma árvore, com características que lhe pareceram monstruosas.\n\nSegundo seu relato, a criatura se aproximou de maneira ameaçadora, e ele acabou entrando em pânico.\n\nO caso foi registrado na imprensa mexicana e passou a ser conhecido como um encontro com uma bruxa voadora.\n\nA alegação do policial é documentada",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/bruxa-de-guadalupe.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "GRUPO ZÓCALO. Relatos y Leyendas: La bruja de Guadalupe, el caso que estremeció a Nuevo León, 22 out. 2026",
        "url": "https://www.zocalo.com.mx/relatos-y-leyendas-la-bruja-de-guadalupe-el-caso-que-estremecio-a-nuevo-leon/",
        "nota": "Jornalismo (em espanhol); recontagem posterior. Registra o relato do policial Leonardo Samaniego em 16/01/2004. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-freira-do-hospital-de-torreon",
    "numero": 19,
    "nome": "A Freira do Hospital de Torreón",
    "subtitulo": "A religiosa que cuidava dos pacientes depois de morta",
    "origem": "Coahuila, México · Relatos ainda em 1995, coletânea publicada em 1997",
    "pais": "México",
    "historia": "Pacientes de um hospital afirmavam ter recebido atendimento durante a madrugada de uma freira vestida de branco.\n\nA mulher oferecia ajuda, orientava enfermeiras e cuidava dos doentes que precisavam de medicação.\n\nQuando os pacientes perguntavam quem era aquela religiosa, os funcionários afirmavam não conhecer ninguém com sua descrição.\n\nAlgumas enfermeiras tentavam encontrá-la, mas a figura desaparecia antes que pudessem conversar.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/freira-de-torreon.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "EL SIGLO DE TORREÓN (org.). Habla el desierto: leyendas de La Laguna. Torreón, 1997, p. 27–29. Archivo Municipal de Torreón",
        "url": "https://www.torreon.gob.mx/archivo/pdf/libros/39%20Habla%20el%20Desierto%20Leyendas%20de%20la%20Laguna.pdf",
        "nota": "Coletânea de lendas (em espanhol) em arquivo público. Registra a freira das rondas noturnas do antigo Hospital Civil. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "maria-de-avila",
    "numero": 20,
    "nome": "María de Ávila",
    "subtitulo": "A freira enforcada",
    "origem": "Cidade do México, México · Convento da Concepción",
    "pais": "México",
    "historia": "Segundo a lenda, María era uma jovem de família rica que se apaixonou por um homem chamado Arrutia. Seus irmãos, contrários ao relacionamento, ofereceram dinheiro ao rapaz para desaparecer.\n\nEle aceitou e abandonou María.\n\nDevastada, a jovem foi enviada ao Convento da Concepción. Lá, seu sofrimento aumentou até que, segundo a narrativa, ela morreu enforcada em uma árvore do jardim.\n\nMas a história não terminou.\n\nAs religiosas passaram a afirmar que, durante a madrugada, viam uma freira pendurada naquela árvore, com os olhos saltados e o rosto terrivelmente deformado.\n\nEm algumas versões, a aparição também surgia refletida na água da fonte do convento, mesmo quando não havia ninguém por perto\n\nO detalhe mais interessante é que existe uma pesquisa histórica sobre María González de Ávila Alvarado (1539–1564), relacionando a morte de uma religiosa real à formação dessa lenda.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "Espíritos e Aparições",
    "imagem": "/casa/img/cartas/maria-de-avila.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "CANCINO VÁZQUEZ, Juan Carlos. La monja ahorcada del Convento de la Concepción: orígenes de una leyenda de la ciudad de México. Peldaños de la Historia, n. 12, 2022",
        "url": "https://archivogeneralgto.guanajuato.gob.mx/biblioteca_digital/boletin/nva_2023/Peldanios-de-la-H.-12.pdf",
        "nota": "Pesquisa histórica (em espanhol). Confronta a lenda com registros sobre María González de Ávila. Sumário, resumo e trechos (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "slender-man",
    "numero": 21,
    "nome": "Slender Man",
    "subtitulo": "O homem que aparecia nas fotografias de crianças desaparecidas",
    "origem": "Estados Unidos · 2009 ·",
    "pais": "Estados Unidos",
    "historia": "Fotografias começaram a circular num fórum mostrando um homem extraordinariamente alto, vestido de preto, observando crianças de longe.\n\nAcompanhando as imagens, surgiram histórias sobre desaparecimentos e uma entidade que perseguiria pessoas nas florestas.\n\nO personagem tornou-se conhecido como Slender Man.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/slender-man.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "TOLBERT, Jeffrey A. “The Sort of Story That Has You Covering Your Mirrors”: The Case of Slender Man. Semiotic Review, n. 2, 2013",
        "url": "https://semioticreview.com/sr/index.php/srindex/article/view/44",
        "nota": "Artigo acadêmico. Criação coletiva do personagem no fórum Something Awful: ficção e folclore digital. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "polybius",
    "numero": 22,
    "nome": "Polybius",
    "subtitulo": "O jogo de fliperama que apagava a memória",
    "origem": "Oregon, Estados Unidos · História ambientada em 1981, difundida online por volta de 2000",
    "pais": "Estados Unidos",
    "historia": "Uma máquina de fliperama desconhecida teria surgido em alguns estabelecimentos de Portland.\n\nJogadores que experimentavam o jogo passavam a relatar pesadelos, dores de cabeça e perda de memória.\n\nHomens vestidos de preto visitariam os estabelecimentos para recolher informações das máquinas.\n\nDe repente, todos os aparelhos desapareceriam, como se o jogo nunca tivesse existido.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/polybius.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "IWANIUK, Phil. Coin-op conspiracy: uncovering Polybius, the arcade’s enduring urban legend. PCGamesN, 2020",
        "url": "https://www.pcgamesn.com/polybius/polybius-arcade-conspiracy-VR",
        "nota": "Jornalismo especializado. Investiga a suposta máquina de 1981 como mistura de boato e conspiração. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "the-hands-resist-him",
    "numero": 23,
    "nome": "The Hands Resist Him",
    "subtitulo": "A pintura que deixava o próprio quadro",
    "origem": "Estados Unidos · Lenda online de 2000 · Objeto supostamente amaldiçoado",
    "pais": "Estados Unidos",
    "historia": "Uma família adquiriu uma pintura que mostrava um menino ao lado de uma boneca, diante de uma porta coberta por mãos.\n\nSegundo o anúncio de venda publicado no eBay, a filha dos antigos proprietários começou a afirmar que os personagens saíam do quadro durante a noite.\n\nOs donos instalaram uma câmera para observar a obra e alegaram encontrar imagens estranhas.\n\nA história viralizou, fazendo pessoas acreditarem que simplesmente olhar para a pintura poderia provocar acontecimentos sobrenaturais.\n\nA obra é real e foi pintada por Bill Stoneham em 1972",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/the-hands-resist-him.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "STONEHAM, Bill. The Hands Resist Him / Haunted. Stoneham Studios",
        "url": "https://stonehamstudios.com/haunted/",
        "nota": "Relato do próprio artista. Identifica a pintura de 1972 e o anúncio de venda de 2000; distingue fatos de especulação. Página consultada (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "morgan-s-corner",
    "numero": 24,
    "nome": "Morgan's Corner",
    "subtitulo": "O namorado que nunca voltou ao carro",
    "origem": "Oʻahu · Lenda urbana popular nas décadas finais do século XX",
    "pais": "Estados Unidos",
    "historia": "Um casal estaciona numa estrada isolada. O carro para de funcionar, e o rapaz sai para procurar ajuda.\n\nA namorada permanece sozinha, ouvindo durante a noite um som estranho no teto do veículo.\n\nQuando a polícia chega, pede que ela saia do automóvel sem olhar para trás.\n\nEla desobedece e descobre o corpo do namorado pendurado numa árvore, com os pés raspando no teto do carro.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/morgans-corner.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "PBS HAWAIʻI. Morgan’s Corner with Stephany Sofos. What School You Went?, 26 fev. 2024",
        "url": "https://www.pbshawaii.org/the-legend-of-morgans-corner/",
        "nota": "Narrativa oral em emissora pública. Registra as versões locais; o enredo do namorado morto é variante de “The Boyfriend’s Death”. Página consultada, episódio não ouvido (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "annabelle",
    "numero": 25,
    "nome": "Annabelle",
    "subtitulo": "A boneca que parecia se mover sozinha",
    "origem": "Estados Unidos · Década de 1970 · Objeto supostamente amaldiçoado",
    "pais": "Estados Unidos",
    "historia": "Uma estudante de enfermagem chamada Donna ganhou de sua mãe uma boneca de pano, do modelo Raggedy Ann. Ela dividia um apartamento com sua amiga Angie e, pouco tempo depois, as duas começaram a perceber acontecimentos estranhos.\n\nA boneca aparecia em posições diferentes daquelas em que havia sido deixada. Pequenos bilhetes com pedidos de ajuda também teriam surgido misteriosamente pela casa.\n\nSegundo o relato divulgado pelo casal Warren, uma médium afirmou que o espírito de uma menina chamada Annabelle Higgins estava ligado à boneca. Posteriormente, os investigadores paranormais passaram a alegar que a presença seria uma entidade maligna fingindo ser uma criança.\n\nA boneca acabou sendo levada para a coleção dos Warren, onde ficou guardada numa caixa de vidro.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/annabelle.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "NEW ENGLAND SOCIETY FOR PSYCHIC RESEARCH (NESPR). Annabelle",
        "url": "https://warrens.net/annabelle/",
        "nota": "Relato dos próprios divulgadores do caso (Warren), não confirmação independente. Sustenta Donna, Angie e a boneca Raggedy Ann. Trechos consultados (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "MEE, Laura. Conjuring a Universe: James Wan, Creepy Dolls and Demon Nuns. Quarterly Review of Film and Video, 2021",
        "url": "https://doi.org/10.1080/10509208.2021.1996311",
        "nota": "Artigo acadêmico; contexto cinematográfico. Resumo e registro (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "as-escadas-no-meio-da-floresta",
    "numero": 26,
    "nome": "As Escadas no Meio da Floresta",
    "subtitulo": "A ordem para nunca subir",
    "origem": "canadá · 2015 · Ficção de terror florestal",
    "pais": "Canadá",
    "historia": "Uma pessoa que se apresenta como integrante de uma equipe de busca e salvamento começa a relatar acontecimentos estranhos em áreas florestais.\n\nUm dos detalhes mais assustadores é o aparecimento de escadarias perfeitamente construídas no meio de lugares isolados, sem qualquer casa ao redor.\n\nOs profissionais experientes afirmariam que é comum encontrá-las, mas ordenam que os novatos nunca se aproximem.\n\nOs relatos também descrevem desaparecimentos misteriosos e pessoas encontradas em condições inexplicáveis.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/escadas-no-meio-da-floresta.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BURKART, Gregory. Season 3 of CHANNEL ZERO is Based on This Infamous Creepypasta. The 13th Floor, 7 fev. 2018",
        "url": "https://www.the13thfloor.tv/2018/02/07/season-3-of-channel-zero-is-based-on-this-infamous-creepypasta/",
        "nota": "Jornalismo sobre ficção digital. Identifica a série publicada no r/NoSleep em 2015 por u/searchandrescuewoods. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-dama-pe-de-cabra",
    "numero": 27,
    "nome": "A Dama Pé-de-Cabra",
    "subtitulo": "O casamento que não podia envolver o sinal da cruz",
    "origem": "Portugal · Lenda medieval registrada no século XIV",
    "pais": "Portugal",
    "historia": "Um nobre, Dom Diogo Lopes, encontra uma mulher extraordinariamente bela nas montanhas. Ela aceita casar-se com ele sob uma condição: o marido não deverá fazer o sinal da cruz diante dela.\n\nOs dois têm filhos e vivem juntos até que, durante uma refeição, um acontecimento envolvendo os animais da casa provoca uma reação religiosa do marido.\n\nA promessa é quebrada. A mulher revela sua verdadeira natureza, com pés de cabra, e desaparece levando uma das crianças.",
    "ameaca": 9,
    "encontro": 9,
    "notaEncontro": "peça para olhar os pés de seus amados antes de se relacionar",
    "categoria": "",
    "imagem": "/casa/img/cartas/dama-pe-de-cabra.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ALVES, Carla Carvalho. “A Dama Pé-de-Cabra”: entre o histórico e o fantástico. Revista Desassossego, n. 11, p. 48–59, 2014",
        "url": "https://doi.org/10.11606/issn.2175-3180.v6i11p48-59",
        "nota": "Artigo acadêmico sobre a versão literária de Alexandre Herculano. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "barba-azul",
    "numero": 28,
    "nome": "Barba Azul",
    "subtitulo": "O quarto que nenhuma esposa podia abrir",
    "origem": "França · Conto literário publicado por Charles Perrault em 1697",
    "pais": "França",
    "historia": "Um homem rico se casa com uma jovem e lhe entrega as chaves de sua residência.\n\nEla pode entrar em qualquer aposento, exceto num quarto cuja abertura é expressamente proibida.\n\nQuando o marido viaja, a curiosidade vence o medo. A jovem abre a porta e encontra os corpos das mulheres com quem ele havia sido casado anteriormente.\n\nAo retornar, Barba Azul descobre que ela desobedeceu à ordem e decide matá-la também.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/barba-azul.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "HENNARD DUTHEIL DE LA ROCHÈRE, Martine; HEIDMANN, Ute. “New Wine in Old Bottles”: Angela Carter’s Translation of Charles Perrault’s “La Barbe bleue”. Marvels & Tales, v. 23, n. 1, 2009",
        "url": "https://digitalcommons.wayne.edu/marvels/vol23/iss1/3/",
        "nota": "Artigo acadêmico sobre o conto de Perrault (1697) e suas reescritas. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "the-crying-boy",
    "numero": 29,
    "nome": "The Crying Boy",
    "subtitulo": "O quadro que sobrevivia aos incêndios",
    "origem": "Reino Unido · 1985 · Objeto amaldiçoado",
    "pais": "Reino Unido",
    "historia": "Durante a década de 1980, famílias britânicas começaram a temer uma reprodução de uma pintura que mostrava um menino chorando.\n\nSegundo uma reportagem publicada pelo jornal The Sun em setembro de 1985, bombeiros teriam encontrado cópias do quadro intactas nos escombros de casas destruídas pelo fogo.\n\nA história cresceu rapidamente. Pessoas passaram a acreditar que a imagem atraía incêndios, e algumas queimaram seus quadros para se livrar da suposta maldição.\n\nA pintura existe",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/the-crying-boy.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "CLARKE, David. Tears for Fears: The Curse of the Crying Boy. Revenant, n. 13, p. 137–158, 2026",
        "url": "https://www.revenantjournal.com/contents/tears-for-fears-the-curse-of-the-crying-boy/",
        "nota": "Artigo acadêmico. Analisa as reportagens de 1985 do The Sun, os bombeiros e a construção da maldição. Resumo e trechos (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "sereias",
    "numero": 30,
    "nome": "Sereias",
    "subtitulo": "A criatura que levou um jovem para o fundo do mar",
    "origem": "Cornualha, Inglaterra · Lenda tradicional",
    "pais": "Reino Unido",
    "historia": "Na vila de Zennor, um jovem chamado Matthew Trewhella era conhecido por sua belíssima voz no coral da igreja.\n\nUma mulher misteriosa começou a assistir às celebrações para ouvi-lo cantar. Os dois se apaixonaram, mas ela escondia um segredo: era uma sereia.\n\nUm dia, o rapaz desapareceu. Segundo a lenda, seguiu a amada para o oceano e nunca mais voltou",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/sereia-de-zennor.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ZENNOR PARISH COUNCIL. The Mermaid of Zennor (versão de William Bottrell, 1873)",
        "url": "https://www.zennor-pc.gov.uk/the-mermaid-of-zennor/",
        "nota": "Fonte literária reproduzida pelo conselho local. Sereia de Zennor e o cantor do coral. Texto e comentário consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "selkie",
    "numero": 31,
    "nome": "Selkie",
    "subtitulo": "A mulher que teve sua pele de foca roubada",
    "origem": "Ilhas Órcades, Escócia · Folclore tradicional",
    "pais": "Escócia",
    "historia": "Um homem encontra mulheres misteriosas dançando numa praia. Elas são Selkies, criaturas capazes de abandonar temporariamente a pele de foca e assumir aparência humana.\n\nEncantado por uma delas, o homem esconde sua pele para impedir que retorne ao mar.\n\nA mulher acaba vivendo com ele e tem filhos, mas nunca deixa de sentir saudade do oceano.\n\nAnos depois, uma das crianças encontra a pele escondida. A mulher finalmente recupera sua liberdade e desaparece nas águas.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/selkie.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "LE COUTEUR, Peter. Slipping Off the Sealskin: Gender, Species, and Fictive Kinship in Selkie Folktales. gender forum, 2015",
        "url": "https://doi.org/10.18716/ojs/gefo/2015.2682",
        "nota": "Artigo acadêmico sobre a família de contos da mulher-foca e da pele roubada. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "leprechaun",
    "numero": 32,
    "nome": "Leprechaun",
    "subtitulo": "O duende que enganou um homem por causa de ouro",
    "origem": "Irlanda · Folclore tradicional",
    "pais": "Irlanda",
    "historia": "Em uma história recolhida na Irlanda na década de 1930, um homem encontra um pequeno sapateiro sobrenatural trabalhando perto de uma árvore.\n\nEle captura o duende e exige saber onde seu ouro está escondido.\n\nO Leprechaun indica uma árvore e o homem decide marcá-la antes de voltar com ferramentas para cavar.\n\nAo retornar, descobre que o duende colocou a mesma marca em todas as árvores. Agora ele não sabe onde o tesouro está.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/leprechaun.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "NATIONAL FOLKLORE COLLECTION, UCD. A Story. The Schools’ Collection, v. 0972, p. 014. Belturbet, Co. Cavan",
        "url": "https://www.duchas.ie/en/cbes/5084791/5040866/5084876",
        "nota": "Arquivo folclórico (anos 1930). Contém o motivo da árvore marcada e de todas as árvores marcadas na volta. Transcrição consultada (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "NATIONAL FOLKLORE COLLECTION, UCD. The Leprechaun. The Schools’ Collection, v. 0192, p. 261",
        "url": "https://www.duchas.ie/en/cbes/4602731/4599402/4631968",
        "nota": "Arquivo folclórico. Registra o pequeno sapateiro e o ouro. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-holandes-voador",
    "numero": 33,
    "nome": "O Holandês Voador",
    "subtitulo": "O capitão condenado a navegar eternamente",
    "origem": "Tradições marítimas europeias · Lenda de navio fantasma",
    "pais": "Países Baixos",
    "historia": "Um capitão enfrenta uma tempestade terrível e se recusa a desistir de sua viagem.\n\nEm algumas versões, desafia a própria vontade divina, jurando que atravessará as águas mesmo que demore até o fim dos tempos.\n\nSua arrogância provoca uma condenação: ele e seu navio ficam presos numa viagem eterna, sem jamais alcançar um porto.\n\nMarinheiros passam a contar histórias sobre uma embarcação espectral que surge durante tempestades, desaparecendo antes que alguém consiga aproximar-se",
    "ameaca": null,
    "encontro": 6,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/holandes-voador.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "ANDEWEG, Agnes. Manifestations of the Flying Dutchman: On Materializing Ghosts and (Not) Remembering the Colonial Past. Cultural History, v. 4, n. 2, p. 187–205, 2015",
        "url": "https://doi.org/10.3366/cult.2015.0093",
        "nota": "Artigo acadêmico. O navio condenado e suas reformulações; nomes e causas variam entre versões. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-flautista-de-hamelin",
    "numero": 34,
    "nome": "O Flautista de Hamelin",
    "subtitulo": "A cidade que perdeu suas crianças",
    "origem": "Hamelin, Alemanha · Lenda medieval",
    "pais": "Alemanha",
    "historia": "Uma cidade sofre com uma infestação de ratos. Um homem misterioso aparece e promete eliminar os animais em troca de pagamento. Ele toca sua flauta, atraindo os ratos para longe da cidade.\n\nDepois de cumprir sua parte, os habitantes se recusam a recompensá-lo.\n\nFurioso, o flautista retorna. Mas dessa vez a música atrai as crianças, que o seguem para fora dos portões e desaparecem.\n\nNa versão registrada pelos irmãos Grimm, que a própria cidade de Hameln divulga, 130 crianças desaparecem no ano de 1284.",
    "ameaca": 9,
    "encontro": 9,
    "notaEncontro": "pague pelos serviços prestados",
    "categoria": "",
    "imagem": "/casa/img/cartas/flautista-de-hamelin.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "STADT HAMELN. The Pied Piper — Brothers Grimm (versão das German Legends)",
        "url": "https://www.hameln.de/en/thepiedpiper/thepiedpiper/brothers-grimm-pied-piper",
        "nota": "Versão narrativa divulgada pela cidade: o ano de 1284 e as 130 crianças desaparecidas. Texto conferido em 15/12/2026."
      },
      {
        "titulo": "Prefeitura de Hameln — comunicado sobre a inclusão da Rattenfängersage no inventário nacional alemão de patrimônio cultural imaterial",
        "url": "https://www.hameln.de/fileadmin/media/Dokumente/Immaterielles_Kulturerbe/Gute_Nachricht.pdf",
        "nota": "Sustenta a tradição viva da lenda em Hameln. Consultado em 30/11/2026."
      }
    ]
  },
  {
    "id": "peter-stumpp",
    "numero": 35,
    "nome": "Peter Stumpp",
    "subtitulo": "O homem acusado de ser um lobisomem",
    "origem": "Bedburg, Alemanha · Processo histórico de 1589",
    "pais": "Alemanha",
    "historia": "No final do século XVI, Peter Stumpp foi acusado de cometer assassinatos e de transformar-se em lobo.\n\nSegundo relatos publicados na época, ele teria recebido do Diabo um objeto mágico que lhe permitiria assumir a forma de uma criatura feroz e atacar pessoas.\n\nStumpp foi julgado e executado em 1589. O caso se tornou uma das narrativas históricas mais conhecidas sobre lobisomens.",
    "ameaca": 9,
    "encontro": 9,
    "notaEncontro": "?",
    "categoria": "",
    "imagem": "/casa/img/cartas/peter-stumpp.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BAILLIE, Nathan. Monstrous Lessons: Peter Stumpp, the Werewolf of Bedburg. USURJ, 2024",
        "url": "https://doi.org/10.32396/usurj.v8i2.723",
        "nota": "Artigo universitário. Execução em 31/10/1589 e divulgação por panfletos; acusações, não transformação comprovada. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "this-man",
    "numero": 36,
    "nome": "This Man",
    "subtitulo": "O homem que aparecia nos sonhos de todo mundo",
    "origem": "Itália e internet mundial · 2008–2009 · Lenda digital fabricada",
    "pais": "Itália",
    "historia": "Um site começou a divulgar o desenho do rosto de um homem misterioso. Segundo a história, pacientes de diferentes países teriam descrito a mesma pessoa em seus sonhos, apesar de nunca terem se encontrado.\n\nA imagem viralizou, e internautas começaram a dizer que também haviam sonhado com aquele rosto.\n\nA sensação era de que existia alguém capaz de entrar nos sonhos de desconhecidos.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/this-man.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "THIS MAN. Ever dream this man?",
        "url": "https://www.thisman.org/",
        "nota": "Site de origem da narrativa digital. Texto de apresentação consultado (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "VICE. We got hoaxed about that “This Man” dream haunter, 2015",
        "url": "https://www.vice.com/en/article/we-got-hoaxed-about-that-this-man-dream-haunter-979/",
        "nota": "Jornalismo. Registra que a história era um hoax. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "licaao",
    "numero": 37,
    "nome": "Licaão",
    "subtitulo": "O rei que foi transformado em lobo por sua crueldade",
    "origem": "Arcádia, Grécia · Mitologia antiga",
    "pais": "Grécia",
    "historia": "Licaão era um governante conhecido por sua violência.\n\nQuando Zeus visita seu palácio disfarçado de viajante, o rei decide colocar à prova a natureza divina do hóspede. Ele prepara uma refeição macabra envolvendo carne humana.\n\nZeus descobre a atrocidade e pune o governante, transformando-o em lobo.\n\nA metamorfose não apaga sua natureza cruel: o corpo se transforma, mas a violência permanece.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/licaao.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "OVÍDIO. Metamorfoses, livro I, episódio de Licaão (trad. inglesa de Brookes More). Mt. Lykaion Excavation & Survey Project",
        "url": "https://www.lykaionexcavation.org/literary-references/metamorphoses-lycaons-lycanthropy/",
        "nota": "Fonte literária clássica. O rei testa o deus com carne humana e vira lobo. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "as-sereias-de-odisseu",
    "numero": 38,
    "nome": "As Sereias de Odisseu",
    "subtitulo": "O canto que levava marinheiros à morte",
    "origem": "Grécia Antiga · Mitologia clássica",
    "pais": "Grécia",
    "historia": "Odisseu precisa atravessar uma região onde criaturas sobrenaturais atraem marinheiros com uma música irresistível.\n\nQuem escuta o canto perde a capacidade de resistir e acaba encontrando a morte.\n\nPara sobreviver, Odisseu manda que seus companheiros tapem os ouvidos com cera e o amarrem ao mastro do navio. Assim, consegue escutar a música sem abandonar a embarcação.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/sereias-de-odisseu.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "Homero, Odisseia, canto 12 (trad. A. T. Murray) — Perseus Digital Library, Tufts University",
        "url": "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0136:book=12",
        "nota": "Canto que leva à morte, cera nos ouvidos dos companheiros e Odisseu amarrado ao mastro. Consultado em 30/11/2026."
      }
    ]
  },
  {
    "id": "silverpilen",
    "numero": 39,
    "nome": "Silverpilen",
    "subtitulo": "O metrô que levava passageiros para a morte",
    "origem": "Suécia · Estocolmo",
    "pais": "Suécia",
    "historia": "Uma jovem pega um trem à noite, depois de sair de uma festa.\n\nOs passageiros parecem estranhos, mas ela permanece no vagão. Quando tenta descer, percebe que o trem não para nas estações habituais.\n\nFinalmente, as portas se abrem numa estação abandonada chamada Kymlinge.\n\nOs outros passageiros atravessam uma porta fechada como se não fossem feitos de matéria.\n\nO Silverpilen foi inspirado num trem prateado que realmente circulou em Estocolmo. A estação Kymlinge também existe, mas nunca foi inaugurada",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/silverpilen.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "GRUNDHAUSER, Eric. The Silver Arrow, the Real Ghost Train Haunting the Stockholm Metro. Atlas Obscura",
        "url": "https://www.atlasobscura.com/articles/the-silver-arrow-the-real-ghost-train-haunting-the-stockholm-metro",
        "nota": "Jornalismo cultural. Separa o trem experimental real das histórias de fantasmas e de Kymlinge. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "black-volga",
    "numero": 40,
    "nome": "Black Volga",
    "subtitulo": "O carro dirigido pelo Diabo",
    "origem": "Polônia e Europa Oriental · Muito difundida até os anos 1980 · Lenda urbana",
    "pais": "Polônia",
    "historia": "Crianças eram advertidas para não se aproximar de um carro preto com cortinas nas janelas.\n\nSegundo algumas versões, seus ocupantes sequestravam pessoas para retirar sangue. Em outras, quem dirigia era uma figura demoníaca que perguntava as horas antes de anunciar a morte do desconhecido.\n\nA lenda cresceu num contexto de medo do poder estatal, desaparecimentos e rumores sobre sequestros.\n\nAqui existe uma fonte excepcional: o folclorista Dionizjusz Czubala publicou um estudo em 1991 com variantes recolhidas em 1984 e descrições da circulação da história",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/black-volga.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "CZUBALA, Dionizjusz. The “Black Volga”: Child Abduction Urban Legends in Poland and Russia. FOAFtale News, n. 21, mar. 1991",
        "url": "https://www.folklore.ee/FOAFtale/ftn21.pdf",
        "nota": "Pesquisa folclórica. Variantes polonesas e russas do carro preto que sequestra crianças. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-passaro-negro-de-chernobyl",
    "numero": 41,
    "nome": "O Pássaro Negro de Chernobyl",
    "subtitulo": "A criatura que teria anunciado o desastre",
    "origem": "Chernobyl · Lenda digital posterior a 2002",
    "pais": "Ucrânia",
    "historia": "A história conta que, nas semanas anteriores ao desastre nuclear, trabalhadores começaram a observar uma criatura enorme, de asas negras e olhos vermelhos.\n\nAlguns teriam recebido telefonemas ameaçadores e sofrido pesadelos depois dos encontros.\n\nQuando o reator explodiu, a criatura supostamente apareceu novamente sobre a usina, como se tivesse anunciado a tragédia.\n\nNão há registros desses avistamentos na época do desastre: a história começou a circular anos depois, sobretudo depois que o filme The Mothman Prophecies (2002) mencionou Chernobyl.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/passaro-negro-de-chernobyl.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "HILL, Sharon A. The Myth of Chernobyl’s Black Bird",
        "url": "https://sharonahill.com/the-myth-of-chernobyls-black-bird/",
        "nota": "Investigação crítica (não acadêmica). Mostra que a história circulou depois do filme The Mothman Prophecies (2002). Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "alyoshenka",
    "numero": 42,
    "nome": "Alyoshenka",
    "subtitulo": "A criatura que uma senhora encontrou perto do cemitério",
    "origem": "Kyshtym, Rússia · Mistério contemporâneo de 1996",
    "pais": "Rússia",
    "historia": "Em 1996, Tamara Prosvirina encontra algo extraordinariamente pequeno, com aparência incomum, e leva para casa.\n\nSegundo relatos, ela acreditava que a criatura estava viva e passa a cuidar dela, dando-lhe o nome Alyoshenka.\n\nDepois que Tamara deixa a residência, os restos da suposta criatura são fotografados e filmados.\n\nO material acaba desaparecendo, dando início a histórias sobre alienígenas e experiências secretas.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/alyoshenka.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "YEGOROV, Oleg. Alyoshenka the Kyshtym Dwarf: the ‘alien from outer space,’ or boy mutant? Russia Beyond, 26 abr. 2018",
        "url": "https://www.rbth.com/lifestyle/328148-alyoshenka-kyshtym-dwarf",
        "nota": "Jornalismo retrospectivo. Caso de Tamara Prosvirina em 1996 e versões divergentes; não é laudo. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "baba-yaga",
    "numero": 43,
    "nome": "Baba Yaga",
    "subtitulo": "A bruxa que vivia numa casa com pernas de galinha",
    "origem": "Rússia · Contos populares tradicionais",
    "pais": "Rússia",
    "historia": "Uma menina é enviada pela madrasta para pedir uma agulha e linha à irmã dela, que na verdade é Baba Yaga.\n\nA bruxa vive numa floresta perigosa, numa casa sobrenatural. A menina recebe ajuda para superar os obstáculos, mas descobre que Baba Yaga pretende devorá-la.\n\nEla consegue fugir levando objetos que se transformam em barreiras mágicas. A bruxa parte em perseguição, viajando num pilão e apagando os rastros com uma vassoura.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/baba-yaga.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "AFANASYEV, Aleksandr. The Baba Yaga (trad. W. R. S. Ralston, 1873). Org. D. L. Ashliman, University of Pittsburgh",
        "url": "https://sites.pitt.edu/~dash/type0510a.html",
        "nota": "Coletânea tradicional. Variante da menina enviada pela madrasta para pedir agulha e linha. Trecho consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "bush-baby",
    "numero": 44,
    "nome": "Bush Baby",
    "subtitulo": "O bebê que chorava nos dormitórios",
    "origem": "Nigéria · Folclore escolar contemporâneo · Assombração infantil",
    "pais": "Nigéria",
    "historia": "Estudantes de internatos são advertidos de que, durante determinadas noites, podem ouvir o choro de um bebê vindo do lado de fora dos dormitórios.\n\nAlguns contam que o som pertence a uma criatura misteriosa que ninguém deveria procurar.\n\nQuando um aluno decide descobrir de onde vem o choro, a história geralmente termina com seu encontro assustador com uma presença não humana.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/bush-baby.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "WASAFIRI. An Interview with Chikodili Emelumadu – Caine Prize Shortlist, 13 jun. 2017",
        "url": "https://wasafiri.org/content/interview-chikodili-emelumadu-caine-prize-shortlist/",
        "nota": "Entrevista; fonte contextual. A autora fala da história ouvida no internato; não confirma todos os detalhes do relato. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "mamlambo",
    "numero": 45,
    "nome": "Mamlambo",
    "subtitulo": "O mistério das mortes no rio Mzintlava",
    "origem": "África do Sul · 1997 · Folclore aquático e rumores contemporâneos",
    "pais": "África do Sul",
    "historia": "Moradores da região de Mount Ayliff começaram a atribuir mortes próximas ao rio Mzintlava a uma criatura aquática sobrenatural.\n\nA entidade foi descrita em reportagens como um enorme ser de características misturadas, semelhante a uma serpente ou animal aquático fantástico.\n\nEntre janeiro e abril de 1997, diversos falecimentos passaram a ser associados à criatura.\n\nAs autoridades apresentaram explicações naturais para parte das lesões observadas nos corpos, mas as histórias continuaram circulando entre moradores",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/mamlambo.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "WOOD, Felicity. Blood money: An examination of oral narratives concerning wealth-giving snakes in the career of Khotso Sethuntsa. Journal of Literary Studies, v. 21, n. 1–2, p. 68–92, 2005",
        "url": "https://www.felicitywood.co.za/books/blood_money.pdf",
        "nota": "Artigo acadêmico. Menciona os relatos de 1997 no rio Mzintlava, perto de Mount Ayliff. Trechos consultados (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "MORROW, Seán; VOKWANA, Nwabisa. ‘Oh hurry to the river’: the meaning of uMamlambo models in the Tyumie Valley, Eastern Cape. Kronos, v. 30, n. 1, p. 184–199, 2004",
        "url": "https://www.scielo.org.za/j/kronos/a/Bj7RF9x6r7NxnycwRmK8W5F/?lang=en",
        "nota": "Artigo acadêmico; contexto etnográfico sobre uMamlambo. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-jogo-do-elevador",
    "numero": 46,
    "nome": "O Jogo do Elevador",
    "subtitulo": "A mulher que entra no quinto andar",
    "origem": "Coreia do Sul e internet internacional ·",
    "pais": "Coreia do Sul",
    "historia": "Uma lenda digital afirma que existe uma forma de fazer um elevador chegar a um lugar que não pertence ao nosso mundo.\n\nDurante a viagem, uma mulher desconhecida pode entrar e tentar conversar com o passageiro. Segundo o conto, responder a ela seria um erro terrível, pois a visitante não seria humana.\n\nQuando as portas finalmente se abrem, o prédio parece familiar, mas o mundo do lado de fora está completamente vazio.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/jogo-do-elevador.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "PETERS, Lucia. On The Elevator Game: The History Of A Modern Urban Legend. The Ghost In My Machine, 27 abr. 2020",
        "url": "https://theghostinmymachine.com/2020/04/27/on-the-elevator-game-the-history-of-an-urban-legend-and-its-real-life-connections-consequences-japan-korea-2ch-minato-ward-elevator-accident-elisa-lam-stay-on-main-cecil-hotel/",
        "nota": "Pesquisa jornalística. O ritual como lenda digital com versões japonesas e coreanas. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "kuldhara",
    "numero": 47,
    "nome": "Kuldhara",
    "subtitulo": "A aldeia que desapareceu durante a noite",
    "origem": "Rajastão, Índia · Lenda de uma povoação abandonada",
    "pais": "Índia",
    "historia": "Kuldhara era uma comunidade próspera no deserto. Segundo uma versão da lenda, um poderoso ministro passou a exigir que a filha de um líder local se casasse com ele.\n\nDiante da ameaça, os moradores decidiram abandonar a aldeia, junto com pessoas de comunidades vizinhas, deixando as casas para trás.\n\nAntes de partir, teriam lançado uma maldição: ninguém conseguiria voltar a habitar o lugar.\n\nAs ruínas existem e recebem visitantes. O abandono é real.",
    "ameaca": 1,
    "encontro": 1,
    "notaEncontro": "cuidado ao andar por desertos",
    "categoria": "",
    "imagem": "/casa/img/cartas/kuldhara.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "RAJASTHAN TOURISM. Kuldhara Village History: A Haunted Village near Jaisalmer. Government of Rajasthan",
        "url": "https://www.tourism.rajasthan.gov.in/kuldhara.html",
        "nota": "Fonte oficial de turismo. A vila abandonada e a tradição de assombração; não explica as causas do abandono. Página consultada (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "meng-jiangnu",
    "numero": 48,
    "nome": "Meng Jiangnü",
    "subtitulo": "A mulher cujo sofrimento derrubou uma muralha",
    "origem": "China · Lenda tradicional associada à Grande Muralha",
    "pais": "China",
    "historia": "Meng Jiangnü se casa com um jovem que acaba sendo levado para trabalhar compulsoriamente na construção de fortificações.\n\nSem notícias do marido, decide procurá-lo. Viaja por uma longa distância até descobrir que ele morreu durante o trabalho.\n\nEm uma versão famosa, seu sofrimento é tão profundo que o choro provoca o desabamento de parte da muralha, revelando os restos dos trabalhadores mortos.\n\nExistem versões com desfechos diferentes. A lenda consta da lista nacional de patrimônio cultural imaterial da China.",
    "ameaca": null,
    "encontro": 1,
    "notaEncontro": "grandes lugares escondem muitos segredos de mortes",
    "categoria": "",
    "imagem": "/casa/img/cartas/meng-jiangnu.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "IDEMA, Wilt L. (trad.). Meng Jiangnü Brings Down the Great Wall: Ten Versions of a Chinese Legend. Seattle: University of Washington Press, 2008",
        "url": "https://uwapress.uw.edu/book/9780295987842/meng-jiangnu-brings-down-the-great-wall/",
        "nota": "Livro de editora universitária com dez versões. Apresentação editorial consultada; livro não lido (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "CHINA. Rede do Patrimônio Cultural Imaterial da China (ihchina.cn). 孟姜女传说 (Lenda de Meng Jiangnü), item I-8, literatura popular",
        "url": "https://www.ihchina.cn/project_details/12196.html",
        "nota": "Catálogo de instituição pública. Ficha da lista nacional chinesa (não da UNESCO), item I-8; esta ficha é a extensão de 2014 para Laiwu, Shandong. Texto conferido em 16/12/2026; o ano da primeira inclusão não foi conferido."
      }
    ]
  },
  {
    "id": "a-maldicao-de-kayako-saeki",
    "numero": 49,
    "nome": "A Maldição de Kayako Saeki",
    "subtitulo": "Deu origem ao filme O Grito",
    "origem": "Japão · Ficção cinematográfica",
    "pais": "Japão",
    "historia": "Kayako era casada com Takeo e tinha um filho, Toshio. Ela mantinha um diário no qual escrevia sobre seu amor não correspondido por outro homem, professor de seu filho.\n\nQuando Takeo encontrou o diário, acreditou que estava sendo traído. Dominado pelo ciúme, assassinou Kayako. Toshio também se tornou parte da tragédia familiar, com diferenças entre as versões dos filmes.\n\nO rancor extremo deixou uma maldição na casa: quem entrasse em contato com ela corria o risco de ser perseguido pelos espíritos.\n\nA história foi criada para a franquia cinematográfica Ju-On, de Takashi Shimizu, mas utiliza a ideia tradicional do onryō: o espírito vingativo que permanece ligado ao sofrimento e ao rancor.",
    "ameaca": 60,
    "encontro": 6,
    "notaEncontro": "fique longe da casa onde os espiritos vingativos estão",
    "categoria": "",
    "imagem": "/casa/img/cartas/kayako.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "YOO, Jennifer M. Dead Wet Girls versus Monstrous Mothers: The Female “Monster” in Japanese Horror Cinema. The Newsletter (IIAS), n. 94, 2023",
        "url": "https://iias.asia/the-newsletter/article/dead-wet-girls-versus-monstrous-mothers-female-monster-japanese-horror",
        "nota": "Divulgação acadêmica. Kayako, Toshio e Takeo nos filmes Ju-On, de Shimizu Takashi: personagem de ficção. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "kiyohime",
    "numero": 50,
    "nome": "Kiyohime",
    "subtitulo": "A mulher que se transformou numa serpente de fogo",
    "origem": "Japão · Tradição do templo Dōjōji · Terror trágico",
    "pais": "Japão",
    "historia": "Kiyohime se apaixona por Anchin, um jovem monge que passa pela região durante uma peregrinação. Ele promete retornar, mas a abandona e tenta fugir por outro caminho. Quando descobre a mentira, Kiyohime é consumida pelo desespero e pela fúria, transformando-se em uma serpente gigantesca.\n\nAnchin procura refúgio no templo Dōjōji, onde os monges o escondem debaixo de um grande sino. A criatura descobre seu esconderijo, enrola-se no sino e produz um calor tão intenso que o homem morre lá dentro.\n\nA tragédia ficou preservada em narrativas e representações artísticas relacionadas ao templo.",
    "ameaca": 30,
    "encontro": 2,
    "notaEncontro": "se vc frequentar templos",
    "categoria": "",
    "imagem": "/casa/img/cartas/kiyohime.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "Dojoji engi emaki — Museu de História da Província de Hyogo",
        "url": "https://rekihaku.pref.hyogo.lg.jp/en/digital_museum/ebanashi/sakuhin/st0004",
        "nota": "Narrativa ilustrada medieval: promessa de Anchin, transformação em serpente, sino de Dōjōji. Consultado em 30/11/2026."
      }
    ]
  },
  {
    "id": "tamamo-no-mae",
    "numero": 51,
    "nome": "Tamamo-no-Mae",
    "subtitulo": "A mulher cuja morte amaldiçoou uma pedra",
    "origem": "Japão, região de Nasu · Lenda da raposa de nove caudas",
    "pais": "Japão",
    "historia": "Uma mulher extraordinariamente bela e inteligente conquista a confiança da corte imperial. Ela é conhecida como Tamamo-no-Mae.\n\nQuando o imperador adoece misteriosamente, suspeitas recaem sobre a visitante. A mulher seria, na verdade, uma raposa sobrenatural disfarçada de humana. Nos relatos mais antigos, a raposa tem duas caudas; a de nove caudas, mais conhecida hoje, se firmou a partir do período Edo.\n\nPerseguida por guerreiros, a criatura acaba sendo morta. Mas sua força maligna permanece ligada a uma pedra, conhecida como Sesshō-seki, que, segundo a tradição, mata os seres vivos que se aproximam dela.\n\nA pedra existe como local cultural em Nasu; seus supostos poderes são parte da lenda.",
    "ameaca": null,
    "encontro": 1,
    "notaEncontro": "evitar a pedra",
    "categoria": "",
    "imagem": "/casa/img/cartas/tamamo.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "JAPAN TOURISM AGENCY. The Legend of the Nine-tailed Fox and the “Killing Stone” (Nasu, Tochigi), 2020",
        "url": "https://www.mlit.go.jp/tagengo-db/en/R2-00679.html",
        "nota": "Texto oficial de turismo. Sustenta a raposa de nove caudas, Tamamo no Mae, sua morte e a pedra Sesshō-seki, que mataria quem se aproximasse. Texto conferido em 15/12/2026."
      },
      {
        "titulo": "KAGAWA, Masanobu. Foxy Lady, Foxy “Yōkai”: How Japan’s “Kitsune” Bewitched the World. Nippon.com, 12 abr. 2023",
        "url": "https://www.nippon.com/en/japan-topics/b02508/foxy-lady-foxy-yokai-how-japan%E2%80%99s-kitsune-bewitched-the-world.html",
        "nota": "Divulgação com especialista. As nove caudas datam do período Edo; versões antigas têm duas. Trecho conferido em 15/12/2026."
      },
      {
        "titulo": "KYOTO UNIVERSITY LIBRARY. Otogi Zoshi, Ninth Story: Tamamo-no-mae. Rare Materials Digital Archive",
        "url": "https://rmda.kulib.kyoto-u.ac.jp/en/item/rb00013524/explanation/otogi_09",
        "nota": "Sinopse de acervo universitário da versão antiga (raposa de duas caudas): corte, doença do soberano, descoberta e caçada. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "kisaragi-station",
    "numero": 52,
    "nome": "Kisaragi Station",
    "subtitulo": "A estação de trem que não existe",
    "origem": "Japão · Folclore digital · Terror psicológico",
    "pais": "Japão",
    "historia": "Em janeiro de 2004, uma usuária identificada como Hasumi começou a publicar mensagens num fórum japonês. Segundo seu relato, o trem que pegava habitualmente havia passado muito tempo sem parar.\n\nQuando finalmente desceu, encontrou uma estação deserta chamada Kisaragi. Não reconhecia o lugar, não conseguia localizá-lo e ouvia sons estranhos ao redor. Outros internautas tentavam orientá-la enquanto suas mensagens se tornavam cada vez mais preocupantes.\n\nA narrativa ganhou fama como uma estação que transportaria passageiros para outro mundo.",
    "ameaca": 9,
    "encontro": 9,
    "notaEncontro": "se vc pegar o trem errado pode cair na estação da morte mesmo",
    "categoria": "",
    "imagem": "/casa/img/cartas/kisaragi.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "NIPPON.COM. Japanese Urban Legends from the “Slit-Mouthed Woman” to “Kisaragi Station” (entrevista com Iikura Yoshiyuki), 27 dez. 2019",
        "url": "https://www.nippon.com/en/articles/-/15901",
        "nota": "Entrevista com pesquisador. Circulação de Kisaragi Station a partir do 2channel. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "hachishakusama",
    "numero": 53,
    "nome": "Hachishakusama",
    "subtitulo": "A mulher que não podia entrar no quarto",
    "origem": "Japão · História de terror publicada em 2008",
    "pais": "Japão",
    "historia": "Durante uma visita à casa dos avós, um menino ouve um som estranho vindo do jardim: algo semelhante a um repetido po... po... po....\n\nEle vê uma mulher impossivelmente alta. Ao contar aos avós, descobre que eles conhecem aquela presença e estão aterrorizados.\n\nA família procura ajuda para protegê-lo. O garoto precisa permanecer num quarto com objetos de proteção e não deve abrir a porta, mesmo que ouça vozes familiares chamando por ele.",
    "ameaca": 10,
    "encontro": 10,
    "notaEncontro": "criaturas malignas podem se trasnformar em qualquer um. desconfie",
    "categoria": "",
    "imagem": "/casa/img/cartas/hachishakusama.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "DEVLIN, Tara A. Hasshaku-sama. Kowabana, 6 set. 2017 (apresentação) e 22 out. 2017 (tradução)",
        "url": "https://www.kowabana.net/2017/10/22/hasshaku-sama-2/",
        "nota": "Tradução de narrativa do 2channel. Sustenta a mulher altíssima, o som “po po po” e o quarto protegido. Trechos consultados (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "ASARI, Itsuki (朝里樹). ２ちゃんオカ板で語られた謎の巨女「八尺様」. Coluna 朝里樹の都市伝説タイムトリップ, web ムー",
        "url": "https://web-mu.jp/history/41257/",
        "nota": "Divulgação de pesquisador de lendas urbanas. Data a primeira postagem em 26/08/2008, no fórum de ocultismo do 2channel, e confirma o “po po po”, os avós e o quarto vedado. Texto conferido em 16/12/2026; a página não mostra a data de publicação."
      }
    ]
  },
  {
    "id": "mary-san",
    "numero": 54,
    "nome": "Mary-san",
    "subtitulo": "A boneca que telefonava para a antiga dona",
    "origem": "Japão · Popularizada nas décadas de 1980–1990 · Assombração doméstica",
    "pais": "Japão",
    "historia": "Uma menina cresce e decide jogar fora uma boneca chamada Mary, companheira de infância que já não deseja guardar.\n\nNaquela noite, o telefone toca. Uma voz infantil anuncia que Mary está num lugar distante.\n\nPouco depois, outra ligação. A voz diz que está mais perto.\n\nOs telefonemas continuam, e a boneca parece aproximar-se cada vez mais da residência.\n\nAté que a menina atende a última chamada e descobre que Mary já está atrás dela.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/mary-san.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "DEVLIN, Tara A. Japanese Urban Legends: Mary-san. Kowabana, 9 jun. 2018",
        "url": "https://www.kowabana.net/2018/06/09/mary-san/",
        "nota": "Divulgação de lenda urbana. A boneca descartada e as ligações até “estou atrás de você”. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "ningen",
    "numero": 55,
    "nome": "Ningen",
    "subtitulo": "O ser humanoide encontrado nas águas geladas",
    "origem": "Japão, relatos ambientados no oceano Antártico · Anos 2000 ·",
    "pais": "Japão",
    "historia": "Tripulantes de uma embarcação de pesquisa estariam navegando por águas geladas quando encontraram uma forma branca enorme, inicialmente confundida com um bloco de gelo ou animal marinho.\n\nQuando o objeto se moveu, perceberam algo impossível: a criatura parecia ter características humanas, mas dimensões gigantescas.\n\nA história passou a circular em fóruns japoneses, acompanhada de supostas fotografias e vídeos nunca confirmados como registros de um animal desconhecido.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/ningen.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "GREENLAND, Felicity; HAYWARD, Philip. Ningen: The generation of media-lore concerning a giant, sub-Antarctic, aquatic humanoid and its relation to Japanese whaling activity. Shima, v. 14, n. 1, p. 134–151, 2020",
        "url": "https://doi.org/10.21463/shima.14.1.10",
        "nota": "Artigo acadêmico. Estuda o Ningen como narrativa criada na internet japonesa; não confirma o ser. Resumo e metadados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "umibozu",
    "numero": 56,
    "nome": "Umibōzu",
    "subtitulo": "O monge negro que afundava embarcações",
    "origem": "Japão · Folclore marítimo tradicional · Yōkai aquático",
    "pais": "Japão",
    "historia": "Pescadores japoneses contam histórias sobre uma criatura gigantesca que surge repentinamente das águas durante viagens pelo oceano.\n\nSeu corpo é escuro como a noite, com uma enorme cabeça arredondada que lembra a de um monge budista. Em algumas versões, aparece quando o mar está calmo, transformando a tranquilidade em uma tempestade aterrorizante.\n\nA criatura se ergue acima dos barcos e tenta destruí-los, provocando ondas violentas e arrastando embarcações para o fundo do mar.\n\nSegundo certas narrativas, o Umibōzu exige que os marinheiros lhe entreguem um recipiente para recolher água e afundar o barco. A única maneira de enganá-lo seria oferecer um recipiente sem fundo, impedindo que consiga enchê-lo.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/umibozu.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "BYU LIBRARY. Umibōzu. BYU Bakemono (Brigham Young University)",
        "url": "https://bakemono.lib.byu.edu/yokai/umibozu",
        "nota": "Verbete de acervo universitário. Sustenta o pedido de um balde ou barril para afundar o barco e a saída de entregar um sem fundo. Texto conferido em 15/12/2026."
      },
      {
        "titulo": "MUSEUM OF INTERNATIONAL FOLK ART. Netsuke of Umibozu, Suzuki Shisui, 2023. Google Arts & Culture",
        "url": "https://artsandculture.google.com/asset/netsuke-of-umibozu-suzuki-shisui/KQHdjMsd4OgnSQ?hl=en",
        "nota": "Texto curatorial. O “monge do mar” escuro, temido por pescadores. Não trata do recipiente sem fundo. Texto consultado (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "kappa",
    "numero": 57,
    "nome": "Kappa",
    "subtitulo": "A água que guarda sua força",
    "origem": "Japão · Yōkai aquático — versão de Okayama",
    "pais": "Japão",
    "historia": "Numa história contada em Okayama, crianças brincam perto da água quando um menino desconhecido aparece e as desafia para uma luta de sumô.\n\nAo observá-lo, elas percebem que estão diante de um Kappa. No alto de sua cabeça existe uma cavidade cheia de água, da qual depende a força da criatura.\n\nAs crianças encontram uma maneira de enfrentar o desafiante sem lutar: começam a sacudir as próprias cabeças. O Kappa imita o movimento e derrama a água que carregava.\n\nSem sua força, a criatura precisa se afastar. As crianças escapam do confronto usando justamente a característica que tornava o adversário poderoso.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/kappa.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "FOSTER, Michael Dylan. The Metamorphosis of the Kappa: Transformation of Folklore to Folklorism in Japan. Asian Folklore Studies, v. 57, p. 1–24, 1998",
        "url": "https://dl.ndl.go.jp/pid/10209528",
        "nota": "Artigo acadêmico (cópia digital da Biblioteca Nacional do Japão). A p. 4 traz a versão de Okayama: menino desconhecido, desafio de sumô, água no prato da cabeça, crianças sacodem a cabeça, o Kappa imita, derrama a água e vai embora sem forças (Foster cita Ishikawa 1985). PDF conferido em 16/12/2026."
      }
    ]
  },
  {
    "id": "bakunawa",
    "numero": 58,
    "nome": "Bakunawa",
    "subtitulo": "A criatura que tentou devorar a última lua",
    "origem": "Filipinas · Tradições folclóricas sobre eclipses",
    "pais": "Filipinas",
    "historia": "Uma versão conta que o céu possuía sete luas. Uma enorme criatura serpentiforme, encantada pela beleza delas, começou a devorá-las uma por uma.\n\nQuando restou apenas a última, as comunidades temeram que a noite permanecesse eternamente escura.\n\nPara afastar Bakunawa, as pessoas começaram a fazer barulho com tambores e objetos de metal, tentando obrigá-la a devolver a lua.\n\nO mais interessante é a conexão entre o enredo e as práticas culturais relacionadas aos eclipses.",
    "ameaca": 1,
    "encontro": 1,
    "notaEncontro": "vamos esperar e fazer muito barulho para que ela n devore nossa única lua",
    "categoria": "",
    "imagem": "/casa/img/cartas/bakunawa.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "GABICA, Dexter G. Exploring the ethnomathematics in Philippine folklore: The Legend of Bakunawa. Ethnomathematics Journal, v. 6, n. 2, p. 121–138, 2025",
        "url": "https://doi.org/10.21831/ej.v6i2.88776",
        "nota": "Artigo acadêmico sobre a serpente e as sete luas. Resumo e trechos (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "THE ASWANG PROJECT. Bakunawa and the Seven Moons: The Original Bisaya Story (narrativa de Fernando A. Buyser, com tradução)",
        "url": "https://www.aswangproject.com/bakunawa-and-the-seven-moons-the-original-story-with-translation-and-annotations/",
        "nota": "Tradução comentada de versão escrita do século XX. Sustenta as luas devoradas e o barulho para salvar a última. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "o-fusca-amarelo-da-rodovia-karak",
    "numero": 59,
    "nome": "O Fusca Amarelo da Rodovia Karak",
    "subtitulo": "O carro que reaparecia sem motorista",
    "origem": "Malásia · Relatos populares desde os anos 1990",
    "pais": "Malásia",
    "historia": "Um motorista atravessa uma rodovia montanhosa durante a madrugada e encontra um Fusca amarelo trafegando lentamente.\n\nEle ultrapassa o veículo, mas, minutos depois, o mesmo carro aparece novamente à frente.\n\nA situação se repete. Em algumas versões, ao observar o interior do automóvel, o motorista percebe que não existe ninguém dirigindo.\n\nA narrativa se tornou associada à reputação perigosa da rodovia Karak, marcada por acidentes reais",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/fusca-amarelo-da-rodovia-karak.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "CHAN, Mick. The legend of the Yellow Beetle on the Karak Highway. paultan.org, 31 out. 2019",
        "url": "https://paultan.org/2019/10/31/the-legend-of-the-yellow-beetle-on-the-karak-highway/",
        "nota": "Jornalismo local. Registra a lenda do Fusca amarelo que reaparece na estrada; não verifica o fenômeno. Trechos consultados (pesquisa de 15/12/2026)."
      }
    ]
  },
  {
    "id": "a-mulher-do-tunel-de-mount-victoria",
    "numero": 60,
    "nome": "A Mulher do Túnel de Mount Victoria",
    "subtitulo": "O fantasma que os motoristas tentam afastar",
    "origem": "Wellington, Nova Zelândia · Tradição mais antiga ainda difundida hoje",
    "pais": "Nova Zelândia",
    "historia": "Durante a construção do túnel de Mount Victoria, em 1931, Phyllis Symons, de 17 anos, foi assassinada e enterrada na área da obra.\n\nDepois da descoberta do crime, a região passou a ser associada à presença de seu espírito.\n\nUma tradição difundida entre motoristas diz que buzinar ao atravessar o túnel pode homenagear a vítima ou manter a assombração afastada.\n\nO assassinato aconteceu de verdade, e o culpado foi condenado no mesmo ano. A assombração e o motivo das buzinas pertencem à tradição.",
    "ameaca": null,
    "encontro": null,
    "notaEncontro": "",
    "categoria": "",
    "imagem": "/casa/img/cartas/mulher-do-tunel-de-mount-victoria.jpg",
    "provisoria": false,
    "fontes": [
      {
        "titulo": "COURTS OF NEW ZEALAND. Information sheet: Old High Court — dark times (caso George Errol Coats, 1931)",
        "url": "https://www.courtsofnz.govt.nz/assets/2-Learn-About-Our-Courts/Information-sheet-Old-High-Court-dark-times.pdf",
        "nota": "Documento oficial. Phyllis Symons foi morta em 1931 e achada nas escavações do túnel; Coats foi condenado e executado em 17/12/1931. Trecho conferido em 15/12/2026."
      },
      {
        "titulo": "NEW ZEALAND TRANSPORT AGENCY. Mt Victoria Tunnel Upgrade Stage 2, boletim de fev. 2016 (seção histórica)",
        "url": "https://www.nzta.govt.nz/assets/projects/mt-victoria-tunnel-upgrade-stage-2/Mt-Victoria-Tunnel-Upgrade-Stage-2-Feb-2016-.pdf",
        "nota": "Órgão público. Registra o crime, a abertura do túnel em 1931 e o costume de buzinar ligado à história. Trecho consultado (pesquisa de 15/12/2026)."
      },
      {
        "titulo": "1NEWS. Mysterious plaque appears for Wellington teen murdered in 1931, 24 jul. 2025",
        "url": "https://www.1news.co.nz/2025/07/24/mysterious-plaque-appears-for-wellington-teen-murdered-in-1931",
        "nota": "Jornalismo. Motoristas ainda buzinam no túnel, alguns em homenagem a ela. Trecho conferido em 15/12/2026."
      }
    ]
  }
]
