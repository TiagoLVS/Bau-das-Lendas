-- =============================================================================
-- Baú das Lendas · 02_catalogo.sql
-- GERADO AUTOMATICAMENTE por scripts/sincronizar-catalogo.mjs a partir de
-- public/lendas-ra.json (fonte oficial). Não edite histórias aqui: edite o JSON e rode
-- "node scripts/sincronizar-catalogo.mjs" (ou npm run build).
-- Conteúdo do catálogo (sha256 do JSON normalizado): 4c3303f88911ec35c9e698dedfbd872fef35340629d0424e14343f2f1125cacb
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

Em 1916, um incêndio atingiu parte do edifício, acrescentando mais um elemento misterioso à tradição.

Até hoje, existem relatos de medo entre alunos e afirmações de funcionários sobre acontecimentos estranhos. Uma reportagem da Folha de S.Paulo, publicada em 2024, entrevistou um historiador sobre essa associação', '/casa/img/cartas/loira.jpg', '{"subtitulo":"","pais":"Brasil","ameaca":80,"encontro":9,"notaEncontro":"se invocar ou estiver no banheiro que alguem invocou ja era pra vc","categoria":"","provisoria":false}'::json),
    ('saci-perere', 2, 'Saci Pererê', 'Brasil · Folclore tradicional de raízes indígenas, africanas e europeias', 'Um menino de uma perna só, gorro vermelho e cachimbo. Nasceu da mistura de crenças indígenas, africanas e europeias e virou o rosto mais conhecido do folclore brasileiro.

Ele não mata ninguém: esconde objetos, embaraça a crina dos cavalos, apaga o fogo e deixa o leite azedar. Tudo para rir de quem fica procurando.

Dizem que dá para prendê-lo jogando uma peneira em cima do redemoinho e tirando o gorro dele. Sem o gorro, ele obedece.', '/casa/img/cartas/saci.jpg', '{"subtitulo":"Se o redemoinho passou, ele estava dentro.","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('negrinho-do-pastoreio', 3, 'Negrinho do Pastoreio', 'Rio Grande do Sul, Brasil · Folclore afro-brasileiro e cristão', 'Um menino escravizado recebe a responsabilidade de cuidar dos cavalos de um fazendeiro cruel.

Quando um dos animais desaparece, o homem o pune violentamente e abandona a criança num formigueiro, esperando que morra.

Na manhã seguinte, encontra uma cena impossível: o menino está vivo, sem ferimentos, acompanhado de Nossa Senhora e dos animais desaparecidos.

A criança parte livre, enquanto o fazendeiro percebe a gravidade de sua crueldade.', '/casa/img/cartas/negrinho-do-pastoreio.jpg', '{"subtitulo":"O menino que foi abandonado num formigueiro","pais":"Brasil","ameaca":null,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false,"fontes":[{"titulo":"TAMBARA, Elomar. A leitura escolar como construção ideológica: o caso da lenda do Negrinho do Pastoreio (1857-1906). Revista História da Educação (ASPHE/UFRGS)","url":"https://seer.ufrgs.br/index.php/asphe/article/view/29202","nota":"Versões da lenda (formigueiro, Nossa Senhora), cristianização e versão de João Simões Lopes Neto. Consultado em 30/11/2026."}]}'::json),
    ('ana-jansen', 4, 'Ana Jansen', 'São Luís, Maranhão · Lenda urbana com figura histórica real', 'Ana Joaquina Jansen foi uma mulher poderosa da elite maranhense do século XIX, cuja memória ficou cercada de controvérsias e narrativas sobre maus-tratos a pessoas escravizadas.

Depois de sua morte, surgiu a tradição de que ela havia sido condenada a percorrer eternamente as ruas de São Luís numa carruagem fantasmagórica.

Algumas versões descrevem cavalos decapitados e um cocheiro igualmente sem cabeça.

O castigo sobrenatural seria consequência das crueldades atribuídas à personagem', '/casa/img/cartas/ana-jansen.jpg', '{"subtitulo":"A carruagem da mulher condenada a vagar pelas ruas","pais":"Brasil","ameaca":9,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false}'::json),
    ('a-boneca-da-xuxa', 5, 'A Boneca da Xuxa', 'Brasil · Anos 1980–1990 · Pânico popular envolvendo brinquedos', 'Famílias brasileiras passaram a contar histórias sobre bonecas da apresentadora Xuxa que se moveriam sozinhas ou tentariam atacar crianças durante a noite.

Algumas versões falavam de olhos que acompanhavam pessoas e de bonecas encontradas em posições diferentes daquelas em que haviam sido deixadas.

Os boatos se misturavam a acusações de mensagens satânicas escondidas em músicas, que eram reproduzidas ao contrário.', '/casa/img/cartas/boneca-da-xuxa.jpg', '{"subtitulo":"O brinquedo que teria sido possuído","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-faca-do-fofao', 6, 'A Faca do Fofão', 'Brasil · Anos 1980 · Lenda urbana envolvendo brinquedos', 'Começou a circular o boato de que bonecos do personagem Fofão escondiam um punhal no interior do corpo.

Alguns adultos abriram os brinquedos e encontraram uma peça rígida e pontiaguda, interpretada como evidência da história.

Logo surgiram novas versões, incluindo acusações de pactos malignos e brinquedos que teriam sido enviados para prejudicar crianças.', '/casa/img/cartas/faca-do-fofao.jpg', '{"subtitulo":"O segredo que as famílias encontravam dentro do boneco","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-gangue-dos-palhacos', 7, 'A Gangue dos Palhaços', 'Brasil, especialmente São Paulo · Anos 1980–1990 · Lenda urbana', 'Crianças começavam a ouvir de colegas que homens vestidos de palhaço estavam circulando pelas ruas em veículos suspeitos.

Segundo as histórias, ofereciam doces ou brinquedos para atrair crianças e sequestrá-las.

Os relatos se espalhavam entre escolas e famílias, criando medo de qualquer desconhecido fantasiado.', '/casa/img/cartas/gangue-dos-palhacos.jpg', '{"subtitulo":"O terror das crianças nas ruas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('o-et-de-varginha', 8, 'O ET de Varginha', 'Minas Gerais, Brasil · 1996 · Mistério e ufologia popular', 'Em 20 de janeiro de 1996, três jovens atravessavam um terreno na cidade de Varginha quando afirmaram ter encontrado uma criatura agachada.

Descreveram pele marrom, aparência oleosa e olhos avermelhados. Uma das testemunhas contou que acreditou ter visto o próprio Diabo.

Logo começaram a circular rumores de que militares haviam capturado seres desconhecidos e levado seus corpos para exames secretos', '/casa/img/cartas/et-de-varginha.jpg', '{"subtitulo":"A criatura que três jovens confundiram com o Diabo","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('romaozinho', 9, 'Romãozinho', 'Brasil · Goiás', 'Um menino come a refeição que deveria levar ao pai e inventa que sua mãe a entregou a outro homem. Enfurecido, o pai mata a esposa. Antes de morrer, ela amaldiçoa o filho, que passa a vagar pelo mundo sem crescer, assustando pessoas e atormentando animais.', '/casa/img/cartas/romaozinho.jpg', '{"subtitulo":"O menino que condenou a própria família","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-procissao-das-almas', 10, 'A Procissão das Almas', 'Cidade de Goiás · Tradição oral registrada em literatura regional', 'Uma mulher observa pela janela uma procissão silenciosa. Os participantes usam roupas brancas, carregam velas e caminham pelas ruas escuras, embora não houvesse celebração religiosa prevista.

Um dos encapuzados entrega uma vela à mulher, dizendo que voltará para buscá-la.

No dia seguinte, ela abre a gaveta onde guardou o objeto e encontra um osso humano.

Essa narrativa é especialmente valiosa porque aparece em fontes da própria cultura goiana, incluindo a Secretaria de Estado da Cultura.', '/casa/img/cartas/procissao-das-almas.jpg', '{"subtitulo":"A vela que virou um osso","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('barbara-dos-prazeres', 11, 'Bárbara dos Prazeres', 'Arco do Teles, Centro do Rio · Tradição histórica', 'A história fala de uma mulher portuguesa que chega ao Brasil no século XVIII. Após crimes atribuídos a ela, Bárbara acaba vivendo nas proximidades do Arco do Teles.

Com o envelhecimento, passa a temer perder a beleza. Segundo o folclore, recorre à magia e ao sangue de crianças e animais na tentativa de recuperar a juventude.

Sua reputação torna o Arco um lugar temido.', '/casa/img/cartas/barbara-dos-prazeres.jpg', '{"subtitulo":"A bruxa que precisava de sangue para recuperar a juventude","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('homem-do-saco', 12, 'Homem do Saco', 'Brasil, Portugal, Espanha e América Latina · Folclore de advertência', 'Uma criança desobedece aos pais e sai sozinha. Um homem misterioso, carregando um enorme saco, aparece oferecendo doces ou prometendo levá-la para algum lugar.

Segundo versões da história, crianças capturadas são levadas para longe e nunca mais retornam.', '/casa/img/cartas/homem-do-saco.jpg', '{"subtitulo":"O desconhecido que levava crianças","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('boitata', 13, 'Boitatá', 'Brasil · Folclore tradicional, com registro de 1560', 'Em uma versão, uma cobra gigantesca atravessa um período de escuridão e enchentes, escondendo-se até que o mundo volte ao normal.

Faminta, começa a devorar os olhos dos animais. Aos poucos, seu corpo ganha uma luminosidade extraordinária.

Ela passa a ser conhecida como Boitatá, uma serpente feita de fogo.

Em muitas versões, castiga aqueles que provocam incêndios e destroem a natureza.', '/casa/img/cartas/boitata.jpg', '{"subtitulo":"A serpente de fogo que castigava os destruidores das matas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('la-ursa', 14, 'La Ursa', 'Pernambuco e Paraíba, Brasil · Tradição carnavalesca', 'Durante o Carnaval, um urso mascarado percorre as ruas acompanhado por músicos. Seu corpo é coberto por uma fantasia de estopa, pelúcia ou outros materiais, enquanto uma grande cabeça colorida esconde o rosto de quem está dentro.

Na encenação, um domador conduz o animal, que dança, provoca o público e pode fingir uma tentativa de fuga. Algumas apresentações também incluem um caçador. Enquanto o cortejo avança, seus participantes pedem pequenas contribuições aos moradores.

A aparência do urso causa medo em algumas crianças, mas também desperta curiosidade. Há brincantes que levantam a máscara para mostrar o próprio rosto e tranquilizá-las.

Não existe uma explicação única para a origem da brincadeira. Entre as hipóteses estão antigos espetáculos europeus com ursos adestrados, transformados pelas comunidades brasileiras em uma manifestação própria do Carnaval.', '/casa/img/cartas/la-ursa.jpg', '{"subtitulo":"O urso mascarado que percorre as ruas","pais":"Brasil","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"CNFCP/Iphan. Entre máscaras e gigantes: Os Juliões do carnaval de Olinda. Catálogo da Sala do Artista Popular, nº 214, 2025, p. 15–16","nota":"Catálogo oficial. Referência entregue pelo autor em 15/12/2026."},{"titulo":"SANTOS, Marília. Estudo sobre as transformações das La Ursas em São Caitano. Orfeu, v. 6, nº 1, 2021","nota":"Artigo completo. Referência entregue pelo autor em 15/12/2026."}]}'::json),
    ('almamula', 15, 'Almamula', 'Santiago del Estero · Folclore rural', 'Segundo antigas narrativas, uma mulher é condenada a transformar-se numa mula monstruosa depois de uma relação proibida por normas morais e religiosas de sua comunidade.

Durante as noites de tempestade, ela atravessa povoados arrastando correntes, com fogo saindo da boca e dos olhos.

Seus gritos parecem humanos, como se ainda estivesse sofrendo pelo castigo recebido.', '/casa/img/cartas/almamula.jpg', '{"subtitulo":"A mulher condenada a arrastar correntes","pais":"Argentina","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('el-hombre-caiman', 16, 'El Hombre Caimán', 'Plato, Colômbia · Lenda regional do rio Magdalena', 'Saúl Montenegro era um homem que desejava observar secretamente as mulheres enquanto elas se banhavam no rio.

Para isso, procura ajuda sobrenatural e consegue uma substância capaz de transformá-lo temporariamente em jacaré.

O plano parece funcionar, mas algo dá errado com o encantamento necessário para recuperar sua aparência humana.

Saúl acaba preso numa forma híbrida, metade homem, metade jacaré.', '/casa/img/cartas/el-hombre-caiman.jpg', '{"subtitulo":"O homem que não conseguiu voltar à forma humana","pais":"Colômbia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-ilha-das-bonecas', 17, 'A Ilha das Bonecas', 'Xochimilco, México · Lenda contemporânea ligada a um lugar real', 'Don Julián Santana Barrera viveu durante décadas numa área dos canais de Xochimilco.

Segundo a tradição, uma menina teria morrido afogada nas proximidades. Julián passou a acreditar que o espírito dela permanecia no lugar.

Para oferecer proteção ou acalmar a presença, começou a pendurar bonecas entre as árvores.

Com o tempo, centenas de bonecas passaram a cobrir a ilha, criando uma paisagem extremamente inquietante.

O homem e a coleção existiram', '/casa/img/cartas/ilha-das-bonecas.jpg', '{"subtitulo":"O homem que tentou apaziguar uma menina morta","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-bruxa-de-guadalupe', 18, 'A Bruxa de Guadalupe', 'Nuevo León, México · 2004 · Suposto avistamento de bruxa', 'Na madrugada de 16 de janeiro de 2004, um policial chamado Leonardo Samaniego realizava uma ronda em Guadalupe.

Ele afirmou ter visto uma figura semelhante a uma mulher descendo de uma árvore, com características que lhe pareceram monstruosas.

Segundo seu relato, a criatura se aproximou de maneira ameaçadora, e ele acabou entrando em pânico.

O caso foi registrado na imprensa mexicana e passou a ser conhecido como um encontro com uma bruxa voadora.

A alegação do policial é documentada', '/casa/img/cartas/bruxa-de-guadalupe.jpg', '{"subtitulo":"A criatura voadora que teria atacado um policial","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-freira-do-hospital-de-torreon', 19, 'A Freira do Hospital de Torreón', 'Coahuila, México · Relatos ainda em 1995, coletânea publicada em 1997', 'Pacientes de um hospital afirmavam ter recebido atendimento durante a madrugada de uma freira vestida de branco.

A mulher oferecia ajuda, orientava enfermeiras e cuidava dos doentes que precisavam de medicação.

Quando os pacientes perguntavam quem era aquela religiosa, os funcionários afirmavam não conhecer ninguém com sua descrição.

Algumas enfermeiras tentavam encontrá-la, mas a figura desaparecia antes que pudessem conversar.', '/casa/img/cartas/freira-de-torreon.jpg', '{"subtitulo":"A religiosa que cuidava dos pacientes depois de morta","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('maria-de-avila', 20, 'María de Ávila', 'Cidade do México, México · Convento da Concepción', 'Segundo a lenda, María era uma jovem de família rica que se apaixonou por um homem chamado Arrutia. Seus irmãos, contrários ao relacionamento, ofereceram dinheiro ao rapaz para desaparecer.

Ele aceitou e abandonou María.

Devastada, a jovem foi enviada ao Convento da Concepción. Lá, seu sofrimento aumentou até que, segundo a narrativa, ela morreu enforcada em uma árvore do jardim.

Mas a história não terminou.

As religiosas passaram a afirmar que, durante a madrugada, viam uma freira pendurada naquela árvore, com os olhos saltados e o rosto terrivelmente deformado.

Em algumas versões, a aparição também surgia refletida na água da fonte do convento, mesmo quando não havia ninguém por perto

O detalhe mais interessante é que existe uma pesquisa histórica sobre María González de Ávila Alvarado (1539–1564), relacionando a morte de uma religiosa real à formação dessa lenda.', '/casa/img/cartas/maria-de-avila.jpg', '{"subtitulo":"A freira enforcada","pais":"México","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"Espíritos e Aparições","provisoria":false}'::json),
    ('slender-man', 21, 'Slender Man', 'Estados Unidos · 2009 ·', 'Fotografias começaram a circular num fórum mostrando um homem extraordinariamente alto, vestido de preto, observando crianças de longe.

Acompanhando as imagens, surgiram histórias sobre desaparecimentos e uma entidade que perseguiria pessoas nas florestas.

O personagem tornou-se conhecido como Slender Man.', '/casa/img/cartas/slender-man.jpg', '{"subtitulo":"O homem que aparecia nas fotografias de crianças desaparecidas","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('polybius', 22, 'Polybius', 'Oregon, Estados Unidos · História ambientada em 1981, difundida online por volta de 2000', 'Uma máquina de fliperama desconhecida teria surgido em alguns estabelecimentos de Portland.

Jogadores que experimentavam o jogo passavam a relatar pesadelos, dores de cabeça e perda de memória.

Homens vestidos de preto visitariam os estabelecimentos para recolher informações das máquinas.

De repente, todos os aparelhos desapareceriam, como se o jogo nunca tivesse existido.', '/casa/img/cartas/polybius.jpg', '{"subtitulo":"O jogo de fliperama que apagava a memória","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('the-hands-resist-him', 23, 'The Hands Resist Him', 'Estados Unidos · Lenda online de 2000 · Objeto supostamente amaldiçoado', 'Uma família adquiriu uma pintura que mostrava um menino ao lado de uma boneca, diante de uma porta coberta por mãos.

Segundo o anúncio de venda publicado no eBay, a filha dos antigos proprietários começou a afirmar que os personagens saíam do quadro durante a noite.

Os donos instalaram uma câmera para observar a obra e alegaram encontrar imagens estranhas.

A história viralizou, fazendo pessoas acreditarem que simplesmente olhar para a pintura poderia provocar acontecimentos sobrenaturais.

A obra é real e foi pintada por Bill Stoneham em 1972', '/casa/img/cartas/the-hands-resist-him.jpg', '{"subtitulo":"A pintura que deixava o próprio quadro","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('morgan-s-corner', 24, 'Morgan''s Corner', 'Oʻahu · Lenda urbana popular nas décadas finais do século XX', 'Um casal estaciona numa estrada isolada. O carro para de funcionar, e o rapaz sai para procurar ajuda.

A namorada permanece sozinha, ouvindo durante a noite um som estranho no teto do veículo.

Quando a polícia chega, pede que ela saia do automóvel sem olhar para trás.

Ela desobedece e descobre o corpo do namorado pendurado numa árvore, com os pés raspando no teto do carro.', '/casa/img/cartas/morgans-corner.jpg', '{"subtitulo":"O namorado que nunca voltou ao carro","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('annabelle', 25, 'Annabelle', 'Estados Unidos · Década de 1970 · Objeto supostamente amaldiçoado', 'Uma estudante de enfermagem chamada Donna ganhou de sua mãe uma boneca de pano, do modelo Raggedy Ann. Ela dividia um apartamento com sua amiga Angie e, pouco tempo depois, as duas começaram a perceber acontecimentos estranhos.

A boneca aparecia em posições diferentes daquelas em que havia sido deixada. Pequenos bilhetes com pedidos de ajuda também teriam surgido misteriosamente pela casa.

Segundo o relato divulgado pelo casal Warren, uma médium afirmou que o espírito de uma menina chamada Annabelle Higgins estava ligado à boneca. Posteriormente, os investigadores paranormais passaram a alegar que a presença seria uma entidade maligna fingindo ser uma criança.

A boneca acabou sendo levada para a coleção dos Warren, onde ficou guardada numa caixa de vidro.', '/casa/img/cartas/annabelle.jpg', '{"subtitulo":"A boneca que parecia se mover sozinha","pais":"Estados Unidos","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('as-escadas-no-meio-da-floresta', 26, 'As Escadas no Meio da Floresta', 'canadá · 2015 · Ficção de terror florestal', 'Uma pessoa que se apresenta como integrante de uma equipe de busca e salvamento começa a relatar acontecimentos estranhos em áreas florestais.

Um dos detalhes mais assustadores é o aparecimento de escadarias perfeitamente construídas no meio de lugares isolados, sem qualquer casa ao redor.

Os profissionais experientes afirmariam que é comum encontrá-las, mas ordenam que os novatos nunca se aproximem.

Os relatos também descrevem desaparecimentos misteriosos e pessoas encontradas em condições inexplicáveis.', '/casa/img/cartas/escadas-no-meio-da-floresta.jpg', '{"subtitulo":"A ordem para nunca subir","pais":"Canadá","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-dama-pe-de-cabra', 27, 'A Dama Pé-de-Cabra', 'Portugal · Lenda medieval registrada no século XIV', 'Um nobre, Dom Diogo Lopes, encontra uma mulher extraordinariamente bela nas montanhas. Ela aceita casar-se com ele sob uma condição: o marido não deverá fazer o sinal da cruz diante dela.

Os dois têm filhos e vivem juntos até que, durante uma refeição, um acontecimento envolvendo os animais da casa provoca uma reação religiosa do marido.

A promessa é quebrada. A mulher revela sua verdadeira natureza, com pés de cabra, e desaparece levando uma das crianças.', '/casa/img/cartas/dama-pe-de-cabra.jpg', '{"subtitulo":"O casamento que não podia envolver o sinal da cruz","pais":"Portugal","ameaca":9,"encontro":9,"notaEncontro":"peça para olhar os pés de seus amados antes de se relacionar","categoria":"","provisoria":false}'::json),
    ('barba-azul', 28, 'Barba Azul', 'França · Conto literário publicado por Charles Perrault em 1697', 'Um homem rico se casa com uma jovem e lhe entrega as chaves de sua residência.

Ela pode entrar em qualquer aposento, exceto num quarto cuja abertura é expressamente proibida.

Quando o marido viaja, a curiosidade vence o medo. A jovem abre a porta e encontra os corpos das mulheres com quem ele havia sido casado anteriormente.

Ao retornar, Barba Azul descobre que ela desobedeceu à ordem e decide matá-la também.', '/casa/img/cartas/barba-azul.jpg', '{"subtitulo":"O quarto que nenhuma esposa podia abrir","pais":"França","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('the-crying-boy', 29, 'The Crying Boy', 'Reino Unido · 1985 · Objeto amaldiçoado', 'Durante a década de 1980, famílias britânicas começaram a temer uma reprodução de uma pintura que mostrava um menino chorando.

Segundo uma reportagem publicada pelo jornal The Sun em setembro de 1985, bombeiros teriam encontrado cópias do quadro intactas nos escombros de casas destruídas pelo fogo.

A história cresceu rapidamente. Pessoas passaram a acreditar que a imagem atraía incêndios, e algumas queimaram seus quadros para se livrar da suposta maldição.

A pintura existe', '/casa/img/cartas/the-crying-boy.jpg', '{"subtitulo":"O quadro que sobrevivia aos incêndios","pais":"Reino Unido","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('sereias', 30, 'Sereias', 'Cornualha, Inglaterra · Lenda tradicional', 'Na vila de Zennor, um jovem chamado Matthew Trewhella era conhecido por sua belíssima voz no coral da igreja.

Uma mulher misteriosa começou a assistir às celebrações para ouvi-lo cantar. Os dois se apaixonaram, mas ela escondia um segredo: era uma sereia.

Um dia, o rapaz desapareceu. Segundo a lenda, seguiu a amada para o oceano e nunca mais voltou', '/casa/img/cartas/sereia-de-zennor.jpg', '{"subtitulo":"A criatura que levou um jovem para o fundo do mar","pais":"Reino Unido","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('selkie', 31, 'Selkie', 'Ilhas Órcades, Escócia · Folclore tradicional', 'Um homem encontra mulheres misteriosas dançando numa praia. Elas são Selkies, criaturas capazes de abandonar temporariamente a pele de foca e assumir aparência humana.

Encantado por uma delas, o homem esconde sua pele para impedir que retorne ao mar.

A mulher acaba vivendo com ele e tem filhos, mas nunca deixa de sentir saudade do oceano.

Anos depois, uma das crianças encontra a pele escondida. A mulher finalmente recupera sua liberdade e desaparece nas águas.', '/casa/img/cartas/selkie.jpg', '{"subtitulo":"A mulher que teve sua pele de foca roubada","pais":"Escócia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('leprechaun', 32, 'Leprechaun', 'Irlanda · Folclore tradicional', 'Em uma história recolhida na Irlanda na década de 1930, um homem encontra um pequeno sapateiro sobrenatural trabalhando perto de uma árvore.

Ele captura o duende e exige saber onde seu ouro está escondido.

O Leprechaun indica uma árvore e o homem decide marcá-la antes de voltar com ferramentas para cavar.

Ao retornar, descobre que o duende colocou a mesma marca em todas as árvores. Agora ele não sabe onde o tesouro está.', '/casa/img/cartas/leprechaun.jpg', '{"subtitulo":"O duende que enganou um homem por causa de ouro","pais":"Irlanda","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('o-holandes-voador', 33, 'O Holandês Voador', 'Tradições marítimas europeias · Lenda de navio fantasma', 'Um capitão enfrenta uma tempestade terrível e se recusa a desistir de sua viagem.

Em algumas versões, desafia a própria vontade divina, jurando que atravessará as águas mesmo que demore até o fim dos tempos.

Sua arrogância provoca uma condenação: ele e seu navio ficam presos numa viagem eterna, sem jamais alcançar um porto.

Marinheiros passam a contar histórias sobre uma embarcação espectral que surge durante tempestades, desaparecendo antes que alguém consiga aproximar-se', '/casa/img/cartas/holandes-voador.jpg', '{"subtitulo":"O capitão condenado a navegar eternamente","pais":"Países Baixos","ameaca":null,"encontro":6,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('o-flautista-de-hamelin', 34, 'O Flautista de Hamelin', 'Hamelin, Alemanha · Lenda medieval', 'Uma cidade sofre com uma infestação de ratos. Um homem misterioso aparece e promete eliminar os animais em troca de pagamento. Ele toca sua flauta, atraindo os ratos para longe da cidade.

Depois de cumprir sua parte, os habitantes se recusam a recompensá-lo.

Furioso, o flautista retorna. Mas dessa vez a música atrai as crianças, que o seguem para fora dos portões e desaparecem.

O Museu de Hamelin preserva documentos sobre uma tradição que associa o desaparecimento de 130 crianças ao ano de 1284.', '/casa/img/cartas/flautista-de-hamelin.jpg', '{"subtitulo":"A cidade que perdeu suas crianças","pais":"Alemanha","ameaca":9,"encontro":9,"notaEncontro":"pague pelos serviços prestados","categoria":"","provisoria":false,"fontes":[{"titulo":"Prefeitura de Hameln — comunicado sobre a inclusão da Rattenfängersage no inventário nacional alemão de patrimônio cultural imaterial","url":"https://www.hameln.de/fileadmin/media/Dokumente/Immaterielles_Kulturerbe/Gute_Nachricht.pdf","nota":"Sustenta a tradição viva da lenda em Hameln. Não sustenta a menção ao museu, a 1284 nem às 130 crianças (pendente). Consultado em 30/11/2026."}]}'::json),
    ('peter-stumpp', 35, 'Peter Stumpp', 'Bedburg, Alemanha · Processo histórico de 1589', 'No final do século XVI, Peter Stumpp foi acusado de cometer assassinatos e de transformar-se em lobo.

Segundo relatos publicados na época, ele teria recebido do Diabo um objeto mágico que lhe permitiria assumir a forma de uma criatura feroz e atacar pessoas.

Stumpp foi julgado e executado em 1589. O caso se tornou uma das narrativas históricas mais conhecidas sobre lobisomens.', '/casa/img/cartas/peter-stumpp.jpg', '{"subtitulo":"O homem acusado de ser um lobisomem","pais":"Alemanha","ameaca":9,"encontro":9,"notaEncontro":"?","categoria":"","provisoria":false}'::json),
    ('this-man', 36, 'This Man', 'Itália e internet mundial · 2008–2009 · Lenda digital fabricada', 'Um site começou a divulgar o desenho do rosto de um homem misterioso. Segundo a história, pacientes de diferentes países teriam descrito a mesma pessoa em seus sonhos, apesar de nunca terem se encontrado.

A imagem viralizou, e internautas começaram a dizer que também haviam sonhado com aquele rosto.

A sensação era de que existia alguém capaz de entrar nos sonhos de desconhecidos.', '/casa/img/cartas/this-man.jpg', '{"subtitulo":"O homem que aparecia nos sonhos de todo mundo","pais":"Itália","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('licaao', 37, 'Licaão', 'Arcádia, Grécia · Mitologia antiga', 'Licaão era um governante conhecido por sua violência.

Quando Zeus visita seu palácio disfarçado de viajante, o rei decide colocar à prova a natureza divina do hóspede. Ele prepara uma refeição macabra envolvendo carne humana.

Zeus descobre a atrocidade e pune o governante, transformando-o em lobo.

A metamorfose não apaga sua natureza cruel: o corpo se transforma, mas a violência permanece.', '/casa/img/cartas/licaao.jpg', '{"subtitulo":"O rei que foi transformado em lobo por sua crueldade","pais":"Grécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('as-sereias-de-odisseu', 38, 'As Sereias de Odisseu', 'Grécia Antiga · Mitologia clássica', 'Odisseu precisa atravessar uma região onde criaturas sobrenaturais atraem marinheiros com uma música irresistível.

Quem escuta o canto perde a capacidade de resistir e acaba encontrando a morte.

Para sobreviver, Odisseu manda que seus companheiros tapem os ouvidos com cera e o amarrem ao mastro do navio. Assim, consegue escutar a música sem abandonar a embarcação.', '/casa/img/cartas/sereias-de-odisseu.jpg', '{"subtitulo":"O canto que levava marinheiros à morte","pais":"Grécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"Homero, Odisseia, canto 12 (trad. A. T. Murray) — Perseus Digital Library, Tufts University","url":"https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0136:book=12","nota":"Canto que leva à morte, cera nos ouvidos dos companheiros e Odisseu amarrado ao mastro. Consultado em 30/11/2026."}]}'::json),
    ('silverpilen', 39, 'Silverpilen', 'Suécia · Estocolmo', 'Uma jovem pega um trem à noite, depois de sair de uma festa.

Os passageiros parecem estranhos, mas ela permanece no vagão. Quando tenta descer, percebe que o trem não para nas estações habituais.

Finalmente, as portas se abrem numa estação abandonada chamada Kymlinge.

Os outros passageiros atravessam uma porta fechada como se não fossem feitos de matéria.

O Silverpilen foi inspirado num trem prateado que realmente circulou em Estocolmo. A estação Kymlinge também existe, mas nunca foi inaugurada', '/casa/img/cartas/silverpilen.jpg', '{"subtitulo":"O metrô que levava passageiros para a morte","pais":"Suécia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('black-volga', 40, 'Black Volga', 'Polônia e Europa Oriental · Muito difundida até os anos 1980 · Lenda urbana', 'Crianças eram advertidas para não se aproximar de um carro preto com cortinas nas janelas.

Segundo algumas versões, seus ocupantes sequestravam pessoas para retirar sangue. Em outras, quem dirigia era uma figura demoníaca que perguntava as horas antes de anunciar a morte do desconhecido.

A lenda cresceu num contexto de medo do poder estatal, desaparecimentos e rumores sobre sequestros.

Aqui existe uma fonte excepcional: o folclorista Dionizjusz Czubala publicou um estudo em 1991 com variantes recolhidas em 1984 e descrições da circulação da história', '/casa/img/cartas/black-volga.jpg', '{"subtitulo":"O carro dirigido pelo Diabo","pais":"Polônia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('o-passaro-negro-de-chernobyl', 41, 'O Pássaro Negro de Chernobyl', 'Chernobyl · Lenda digital posterior a 2002', 'A história conta que, nas semanas anteriores ao desastre nuclear, trabalhadores começaram a observar uma criatura enorme, de asas negras e olhos vermelhos.

Alguns teriam recebido telefonemas ameaçadores e sofrido pesadelos depois dos encontros.

Quando o reator explodiu, a criatura supostamente apareceu novamente sobre a usina, como se tivesse anunciado a tragédia.', '/casa/img/cartas/passaro-negro-de-chernobyl.jpg', '{"subtitulo":"A criatura que teria anunciado o desastre","pais":"Ucrânia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('alyoshenka', 42, 'Alyoshenka', 'Kyshtym, Rússia · Mistério contemporâneo de 1996', 'Em 1996, Tamara Prosvirina encontra algo extraordinariamente pequeno, com aparência incomum, e leva para casa.

Segundo relatos, ela acreditava que a criatura estava viva e passa a cuidar dela, dando-lhe o nome Alyoshenka.

Depois que Tamara deixa a residência, os restos da suposta criatura são fotografados e filmados.

O material acaba desaparecendo, dando início a histórias sobre alienígenas e experiências secretas.', '/casa/img/cartas/alyoshenka.jpg', '{"subtitulo":"A criatura que uma senhora encontrou perto do cemitério","pais":"Rússia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('baba-yaga', 43, 'Baba Yaga', 'Rússia · Contos populares tradicionais', 'Uma menina é enviada pela madrasta para pedir uma agulha e linha à irmã dela, que na verdade é Baba Yaga.

A bruxa vive numa floresta perigosa, numa casa sobrenatural. A menina recebe ajuda para superar os obstáculos, mas descobre que Baba Yaga pretende devorá-la.

Ela consegue fugir levando objetos que se transformam em barreiras mágicas. A bruxa parte em perseguição, viajando num pilão e apagando os rastros com uma vassoura.', '/casa/img/cartas/baba-yaga.jpg', '{"subtitulo":"A bruxa que vivia numa casa com pernas de galinha","pais":"Rússia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('bush-baby', 44, 'Bush Baby', 'Nigéria · Folclore escolar contemporâneo · Assombração infantil', 'Estudantes de internatos são advertidos de que, durante determinadas noites, podem ouvir o choro de um bebê vindo do lado de fora dos dormitórios.

Alguns contam que o som pertence a uma criatura misteriosa que ninguém deveria procurar.

Quando um aluno decide descobrir de onde vem o choro, a história geralmente termina com seu encontro assustador com uma presença não humana.', '/casa/img/cartas/bush-baby.jpg', '{"subtitulo":"O bebê que chorava nos dormitórios","pais":"Nigéria","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('mamlambo', 45, 'Mamlambo', 'África do Sul · 1997 · Folclore aquático e rumores contemporâneos', 'Moradores da região de Mount Ayliff começaram a atribuir mortes próximas ao rio Mzintlava a uma criatura aquática sobrenatural.

A entidade foi descrita em reportagens como um enorme ser de características misturadas, semelhante a uma serpente ou animal aquático fantástico.

Entre janeiro e abril de 1997, diversos falecimentos passaram a ser associados à criatura.

As autoridades apresentaram explicações naturais para parte das lesões observadas nos corpos, mas as histórias continuaram circulando entre moradores', '/casa/img/cartas/mamlambo.jpg', '{"subtitulo":"O mistério das mortes no rio Mzintlava","pais":"África do Sul","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('o-jogo-do-elevador', 46, 'O Jogo do Elevador', 'Coreia do Sul e internet internacional ·', 'Uma lenda digital afirma que existe uma forma de fazer um elevador chegar a um lugar que não pertence ao nosso mundo.

Durante a viagem, uma mulher desconhecida pode entrar e tentar conversar com o passageiro. Segundo o conto, responder a ela seria um erro terrível, pois a visitante não seria humana.

Quando as portas finalmente se abrem, o prédio parece familiar, mas o mundo do lado de fora está completamente vazio.', '/casa/img/cartas/jogo-do-elevador.jpg', '{"subtitulo":"A mulher que entra no quinto andar","pais":"Coreia do Sul","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('kuldhara', 47, 'Kuldhara', 'Rajastão, Índia · Lenda de uma povoação abandonada', 'Kuldhara era uma comunidade próspera no deserto. Segundo uma versão da lenda, um poderoso ministro passou a exigir que a filha de um líder local se casasse com ele.

Diante da ameaça, os moradores decidiram abandonar a aldeia, junto com pessoas de comunidades vizinhas, deixando as casas para trás.

Antes de partir, teriam lançado uma maldição: ninguém conseguiria voltar a habitar o lugar.

As ruínas existem e são protegidas pelo patrimônio histórico. O abandono é real.', '/casa/img/cartas/kuldhara.jpg', '{"subtitulo":"A aldeia que desapareceu durante a noite","pais":"Índia","ameaca":1,"encontro":1,"notaEncontro":"cuidado ao andar por desertos","categoria":"","provisoria":false}'::json),
    ('meng-jiangnu', 48, 'Meng Jiangnü', 'China · Lenda tradicional associada à Grande Muralha', 'Meng Jiangnü se casa com um jovem que acaba sendo levado para trabalhar compulsoriamente na construção de fortificações.

Sem notícias do marido, decide procurá-lo. Viaja por uma longa distância até descobrir que ele morreu durante o trabalho.

Em uma versão famosa, seu sofrimento é tão profundo que o choro provoca o desabamento de parte da muralha, revelando os restos dos trabalhadores mortos.

Existem versões com desfechos diferentes. A história é reconhecida como patrimônio cultural imaterial na China', '/casa/img/cartas/meng-jiangnu.jpg', '{"subtitulo":"A mulher cujo sofrimento derrubou uma muralha","pais":"China","ameaca":null,"encontro":1,"notaEncontro":"grandes lugares escondem muitos segredos de mortes","categoria":"","provisoria":false}'::json),
    ('a-maldicao-de-kayako-saeki', 49, 'A Maldição de Kayako Saeki', 'Japão · Ficção cinematográfica', 'japão

Kayako era casada com Takeo e tinha um filho, Toshio. Ela mantinha um diário no qual escrevia sobre seu amor não correspondido por outro homem, professor de seu filho.

Quando Takeo encontrou o diário, acreditou que estava sendo traído. Dominado pelo ciúme, assassinou Kayako. Toshio também se tornou parte da tragédia familiar, com diferenças entre as versões dos filmes.

O rancor extremo deixou uma maldição na casa: quem entrasse em contato com ela corria o risco de ser perseguido pelos espíritos.

A história foi criada para a franquia cinematográfica  Mas utiliza a ideia tradicional do onryō: o espírito vingativo que permanece ligado ao sofrimento e ao rancor.', '/casa/img/cartas/kayako.jpg', '{"subtitulo":"Deu origem ao filme O Grito","pais":"Japão","ameaca":60,"encontro":6,"notaEncontro":"fique longe da casa onde os espiritos vingativos estão","categoria":"","provisoria":false}'::json),
    ('kiyohime', 50, 'Kiyohime', 'Japão · Tradição do templo Dōjōji · Terror trágico', 'Kiyohime se apaixona por Anchin, um jovem monge que passa pela região durante uma peregrinação. Ele promete retornar, mas a abandona e tenta fugir por outro caminho. Quando descobre a mentira, Kiyohime é consumida pelo desespero e pela fúria, transformando-se em uma serpente gigantesca.

Anchin procura refúgio no templo Dōjōji, onde os monges o escondem debaixo de um grande sino. A criatura descobre seu esconderijo, enrola-se no sino e produz um calor tão intenso que o homem morre lá dentro.

A tragédia ficou preservada em narrativas e representações artísticas relacionadas ao templo.', '/casa/img/cartas/kiyohime.jpg', '{"subtitulo":"A mulher que se transformou numa serpente de fogo","pais":"Japão","ameaca":30,"encontro":2,"notaEncontro":"se vc frequentar templos","categoria":"","provisoria":false,"fontes":[{"titulo":"Dojoji engi emaki — Museu de História da Província de Hyogo","url":"https://rekihaku.pref.hyogo.lg.jp/en/digital_museum/ebanashi/sakuhin/st0004","nota":"Narrativa ilustrada medieval: promessa de Anchin, transformação em serpente, sino de Dōjōji. Consultado em 30/11/2026."}]}'::json),
    ('tamamo-no-mae', 51, 'Tamamo-no-Mae', 'Japão, região de Nasu · Lenda da raposa de nove caudas', 'Uma mulher extraordinariamente bela e inteligente conquista a confiança da corte imperial. Ela é conhecida como Tamamo-no-Mae.

Quando o imperador adoece misteriosamente, suspeitas recaem sobre a visitante. A mulher seria, na verdade, uma raposa sobrenatural de nove caudas, disfarçada de humana.

Perseguida por guerreiros, a criatura acaba sendo morta. Mas sua força maligna permanece ligada a uma pedra, conhecida como Sesshō-seki, que, segundo a tradição, mata os seres vivos que se aproximam dela.

A pedra existe como local cultural em Nasu; seus supostos poderes são parte da lenda.', '/casa/img/cartas/tamamo.jpg', '{"subtitulo":"A mulher cuja morte amaldiçoou uma pedra","pais":"Japão","ameaca":null,"encontro":1,"notaEncontro":"evitar a pedra","categoria":"","provisoria":false}'::json),
    ('kisaragi-station', 52, 'Kisaragi Station', 'Japão · Folclore digital · Terror psicológico', 'Em janeiro de 2004, uma usuária identificada como Hasumi começou a publicar mensagens num fórum japonês. Segundo seu relato, o trem que pegava habitualmente havia passado muito tempo sem parar.

Quando finalmente desceu, encontrou uma estação deserta chamada Kisaragi. Não reconhecia o lugar, não conseguia localizá-lo e ouvia sons estranhos ao redor. Outros internautas tentavam orientá-la enquanto suas mensagens se tornavam cada vez mais preocupantes.

A narrativa ganhou fama como uma estação que transportaria passageiros para outro mundo.', '/casa/img/cartas/kisaragi.jpg', '{"subtitulo":"A estação de trem que não existe","pais":"Japão","ameaca":9,"encontro":9,"notaEncontro":"se vc pegar o trem errado pode cair na estação da morte mesmo","categoria":"","provisoria":false}'::json),
    ('hachishakusama', 53, 'Hachishakusama', 'Japão · História de terror publicada em 2008', 'Durante uma visita à casa dos avós, um menino ouve um som estranho vindo do jardim: algo semelhante a um repetido po... po... po....

Ele vê uma mulher impossivelmente alta. Ao contar aos avós, descobre que eles conhecem aquela presença e estão aterrorizados.

A família procura ajuda para protegê-lo. O garoto precisa permanecer num quarto com objetos de proteção e não deve abrir a porta, mesmo que ouça vozes familiares chamando por ele.', '/casa/img/cartas/hachishakusama.jpg', '{"subtitulo":"A mulher que não podia entrar no quarto","pais":"Japão","ameaca":10,"encontro":10,"notaEncontro":"criaturas malignas podem se trasnformar em qualquer um. desconfie","categoria":"","provisoria":false}'::json),
    ('mary-san', 54, 'Mary-san', 'Japão · Popularizada nas décadas de 1980–1990 · Assombração doméstica', 'Uma menina cresce e decide jogar fora uma boneca chamada Mary, companheira de infância que já não deseja guardar.

Naquela noite, o telefone toca. Uma voz infantil anuncia que Mary está num lugar distante.

Pouco depois, outra ligação. A voz diz que está mais perto.

Os telefonemas continuam, e a boneca parece aproximar-se cada vez mais da residência.

Até que a menina atende a última chamada e descobre que Mary já está atrás dela.', '/casa/img/cartas/mary-san.jpg', '{"subtitulo":"A boneca que telefonava para a antiga dona","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('ningen', 55, 'Ningen', 'Japão, relatos ambientados no oceano Antártico · Anos 2000 ·', 'Tripulantes de uma embarcação de pesquisa estariam navegando por águas geladas quando encontraram uma forma branca enorme, inicialmente confundida com um bloco de gelo ou animal marinho.

Quando o objeto se moveu, perceberam algo impossível: a criatura parecia ter características humanas, mas dimensões gigantescas.

A história passou a circular em fóruns japoneses, acompanhada de supostas fotografias e vídeos nunca confirmados como registros de um animal desconhecido.', '/casa/img/cartas/ningen.jpg', '{"subtitulo":"O ser humanoide encontrado nas águas geladas","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('umibozu', 56, 'Umibōzu', 'Japão · Folclore marítimo tradicional · Yōkai aquático', 'Pescadores japoneses contam histórias sobre uma criatura gigantesca que surge repentinamente das águas durante viagens pelo oceano.

Seu corpo é escuro como a noite, com uma enorme cabeça arredondada que lembra a de um monge budista. Em algumas versões, aparece quando o mar está calmo, transformando a tranquilidade em uma tempestade aterrorizante.

A criatura se ergue acima dos barcos e tenta destruí-los, provocando ondas violentas e arrastando embarcações para o fundo do mar.

Segundo certas narrativas, o Umibōzu exige que os marinheiros lhe entreguem um recipiente para recolher água e afundar o barco. A única maneira de enganá-lo seria oferecer um recipiente sem fundo, impedindo que consiga enchê-lo.', '/casa/img/cartas/umibozu.jpg', '{"subtitulo":"O monge negro que afundava embarcações","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('kappa', 57, 'Kappa', 'Japão · Yōkai aquático — versão de Okayama', 'Numa história contada em Okayama, crianças brincam perto da água quando um menino desconhecido aparece e as desafia para uma luta de sumô.

Ao observá-lo, elas percebem que estão diante de um Kappa. No alto de sua cabeça existe uma cavidade cheia de água, da qual depende a força da criatura.

As crianças encontram uma maneira de enfrentar o desafiante sem lutar: começam a sacudir as próprias cabeças. O Kappa imita o movimento e derrama a água que carregava.

Sem sua força, a criatura precisa se afastar. As crianças escapam do confronto usando justamente a característica que tornava o adversário poderoso.', '/casa/img/cartas/kappa.jpg', '{"subtitulo":"A água que guarda sua força","pais":"Japão","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false,"fontes":[{"titulo":"FOSTER, Michael Dylan. The Metamorphosis of the Kappa: Transformation of Folklore to Folklorism in Japan. Asian Folklore Studies, v. 57, nº 1, 1998, p. 1–24","nota":"A versão de Okayama aparece na p. 4. Artigo na Biblioteca Nacional do Japão. Referência entregue pelo autor em 15/12/2026."}]}'::json),
    ('bakunawa', 58, 'Bakunawa', 'Filipinas · Tradições folclóricas sobre eclipses', 'Uma versão conta que o céu possuía sete luas. Uma enorme criatura serpentiforme, encantada pela beleza delas, começou a devorá-las uma por uma.

Quando restou apenas a última, as comunidades temeram que a noite permanecesse eternamente escura.

Para afastar Bakunawa, as pessoas começaram a fazer barulho com tambores e objetos de metal, tentando obrigá-la a devolver a lua.

O mais interessante é a conexão entre o enredo e as práticas culturais relacionadas aos eclipses.', '/casa/img/cartas/bakunawa.jpg', '{"subtitulo":"A criatura que tentou devorar a última lua","pais":"Filipinas","ameaca":1,"encontro":1,"notaEncontro":"vamos esperar e fazer muito barulho para que ela n devore nossa única lua","categoria":"","provisoria":false}'::json),
    ('o-fusca-amarelo-da-rodovia-karak', 59, 'O Fusca Amarelo da Rodovia Karak', 'Malásia · Relatos populares desde os anos 1990', 'Um motorista atravessa uma rodovia montanhosa durante a madrugada e encontra um Fusca amarelo trafegando lentamente.

Ele ultrapassa o veículo, mas, minutos depois, o mesmo carro aparece novamente à frente.

A situação se repete. Em algumas versões, ao observar o interior do automóvel, o motorista percebe que não existe ninguém dirigindo.

A narrativa se tornou associada à reputação perigosa da rodovia Karak, marcada por acidentes reais', '/casa/img/cartas/fusca-amarelo-da-rodovia-karak.jpg', '{"subtitulo":"O carro que reaparecia sem motorista","pais":"Malásia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json),
    ('a-mulher-do-tunel-de-mount-victoria', 60, 'A Mulher do Túnel de Mount Victoria', 'Wellington, Nova Zelândia · Tradição mais antiga ainda difundida hoje', 'Durante a construção do túnel de Mount Victoria, em 1930, Phyllis Symons foi assassinada e enterrada na área da obra.

Depois da descoberta do crime, a região passou a ser associada à presença de seu espírito.

Uma tradição difundida entre motoristas diz que buzinar ao atravessar o túnel pode homenagear a vítima ou manter a assombração afastada.

O assassinato aconteceu de verdade', '/casa/img/cartas/mulher-do-tunel-de-mount-victoria.jpg', '{"subtitulo":"O fantasma que os motoristas tentam afastar","pais":"Nova Zelândia","ameaca":null,"encontro":null,"notaEncontro":"","categoria":"","provisoria":false}'::json)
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
