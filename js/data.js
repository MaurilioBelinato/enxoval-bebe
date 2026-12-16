/*
 * data.js — Conteúdo do cronograma de enxoval e preparação.
 *
 * Semana = idade gestacional em semanas completas (ex.: "Semana 24" = 24s0d a 24s6d),
 * calculada a partir da DUM (data da última menstruação) ou da DPP (data provável do parto).
 *
 * Tipos de item:
 *   c = comprar   p = preparar/fazer   s = saúde (lembrete para conversar com a equipe de pré-natal)
 *
 * Cada item pode citar fontes (ids em FONTES). Quantidades são SUGESTÕES de ponto de partida,
 * baseadas em listas usuais e no ritmo de crescimento do bebê — ajuste à sua realidade,
 * ao clima e ao que você vai ganhar de presente.
 *
 * Para contribuir: mantenha ids únicos e estáveis (o progresso do usuário é salvo pelo id).
 */

const FONTES = {
  "ms-guia": {
    org: "Ministério da Saúde",
    titulo: "Guia Alimentar para Crianças Brasileiras Menores de 2 Anos (2019)",
    url: "https://www.gov.br/saude/pt-br"
  },
  "ms-caderneta-crianca": {
    org: "Ministério da Saúde",
    titulo: "Caderneta da Criança (edição vigente) — cuidados com o recém-nascido, coto umbilical, sinais de perigo",
    url: "https://www.gov.br/saude/pt-br"
  },
  "ms-caderneta-gestante": {
    org: "Ministério da Saúde",
    titulo: "Caderneta da Gestante (edição vigente) — consultas, exames, vacinas, sinais de alerta",
    url: "https://www.gov.br/saude/pt-br"
  },
  "ms-pni": {
    org: "Ministério da Saúde",
    titulo: "Calendário Nacional de Vacinação (PNI) — gestante e criança",
    url: "https://www.gov.br/saude/pt-br/vacinacao"
  },
  "ms-triagem": {
    org: "Ministério da Saúde",
    titulo: "Programa Nacional de Triagem Neonatal (teste do pezinho)",
    url: "https://www.gov.br/saude/pt-br"
  },
  "oms-amamentacao": {
    org: "OMS / UNICEF",
    titulo: "Aleitamento materno exclusivo até 6 meses e continuado até 2 anos ou mais; livre demanda; Dez Passos (Iniciativa Hospital Amigo da Criança)",
    url: "https://www.who.int/health-topics/breastfeeding"
  },
  "oms-prenatal": {
    org: "OMS",
    titulo: "WHO recommendations on antenatal care for a positive pregnancy experience (2016) — mínimo de 8 contatos",
    url: "https://www.who.int/publications/i/item/9789241549912"
  },
  "aap-sono": {
    org: "American Academy of Pediatrics",
    titulo: "Sleep-Related Infant Deaths: Updated 2022 Recommendations for Reducing Infant Deaths in the Sleep Environment. Pediatrics 2022;150(1)",
    url: "https://publications.aap.org/pediatrics"
  },
  "sbp-sono": {
    org: "Sociedade Brasileira de Pediatria",
    titulo: "Orientações sobre sono seguro e prevenção da síndrome da morte súbita do lactente (barriga para cima, colchão firme, berço vazio)",
    url: "https://www.sbp.com.br"
  },
  "sbp-rn": {
    org: "Sociedade Brasileira de Pediatria",
    titulo: "Orientações de cuidados com o recém-nascido (banho, pele, higiene, uso de produtos)",
    url: "https://www.sbp.com.br"
  },
  "contran-819": {
    org: "CONTRAN",
    titulo: "Resolução CONTRAN nº 819/2021 — transporte de crianças em veículos (dispositivo de retenção obrigatório; bebê-conforto voltado para trás)",
    url: "https://www.gov.br/transportes/pt-br"
  },
  "inmetro": {
    org: "Inmetro",
    titulo: "Certificação compulsória de berços infantis e de dispositivos de retenção (cadeirinhas) — procure o selo",
    url: "https://www.gov.br/inmetro/pt-br"
  },
  "lei-11108": {
    org: "Presidência da República",
    titulo: "Lei nº 11.108/2005 — direito a acompanhante no trabalho de parto, parto e pós-parto imediato",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2005/lei/l11108.htm"
  },
  "lei-9656": {
    org: "Presidência da República",
    titulo: "Lei nº 9.656/1998, art. 12, III — cobertura do recém-nascido e inscrição no plano sem carência em até 30 dias",
    url: "https://www.planalto.gov.br/ccivil_03/leis/l9656.htm"
  },
  "clt-392": {
    org: "Presidência da República",
    titulo: "CLT, art. 392 — licença-maternidade de 120 dias, podendo iniciar a partir do 28º dia antes do parto",
    url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm"
  },
  "lei-11770": {
    org: "Presidência da República",
    titulo: "Lei nº 11.770/2008 (Programa Empresa Cidadã) e Lei nº 13.257/2016 (Marco Legal da Primeira Infância) — prorrogação das licenças",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13257.htm"
  },
  "lei-9534": {
    org: "Presidência da República",
    titulo: "Lei nº 9.534/1997 — gratuidade do registro civil de nascimento e da primeira certidão",
    url: "https://www.planalto.gov.br/ccivil_03/leis/l9534.htm"
  },
  "lei-12303": {
    org: "Presidência da República",
    titulo: "Lei nº 12.303/2010 — obrigatoriedade do exame de emissões otoacústicas (teste da orelhinha)",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/lei/l12303.htm"
  },
  "lei-13002": {
    org: "Presidência da República",
    titulo: "Lei nº 13.002/2014 — protocolo de avaliação do frênulo lingual (teste da linguinha)",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l13002.htm"
  },
  "lei-11265": {
    org: "Presidência da República",
    titulo: "Lei nº 11.265/2006 (NBCAL) — regula a promoção de mamadeiras, bicos e chupetas para proteger a amamentação",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11265.htm"
  },
  "rblh": {
    org: "Fiocruz",
    titulo: "Rede Brasileira de Bancos de Leite Humano (rBLH) — apoio à amamentação e doação de leite",
    url: "https://rblh.fiocruz.br"
  },
  "febrasgo": {
    org: "FEBRASGO",
    titulo: "Protocolos de assistência pré-natal (rastreios do 2º e 3º trimestres, ex.: diabetes gestacional e estreptococo do grupo B)",
    url: "https://www.febrasgo.org.br"
  }
};

const TIPOS = {
  c: { nome: "Comprar", emoji: "🛒" },
  p: { nome: "Preparar", emoji: "📋" },
  s: { nome: "Saúde", emoji: "🩺" }
};

/* Linha do tempo: semana -> { titulo, itens[] } */
const CRONOGRAMA = {
  12: {
    titulo: "Planejamento e orçamento",
    itens: [
      { id: "s12-orcamento", t: "p", txt: "Montar orçamento do enxoval e definir um teto de gastos", nota: "Separe em: sono, roupas, banho/higiene, passeio, amamentação e mala da maternidade. Use o campo de valor de cada item para acompanhar o gasto real." },
      { id: "s12-plano", t: "p", txt: "Conferir cobertura de parto do plano de saúde (ou maternidade de referência do SUS)", nota: "O recém-nascido tem cobertura nos primeiros 30 dias e pode ser inscrito sem carência nesse prazo.", f: ["lei-9656"] },
      { id: "s12-prenatal", t: "s", txt: "Garantir o calendário de consultas de pré-natal", nota: "A OMS recomenda no mínimo 8 contatos de pré-natal. Leve a Caderneta da Gestante a todas as consultas.", f: ["oms-prenatal", "ms-caderneta-gestante"] },
      { id: "s12-doacoes", t: "p", txt: "Avisar família e amigos sobre o que aceita de doação/usado", nota: "Roupas usadas em bom estado são ótima economia. Exceções: cadeirinha de carro e colchão — prefira novos (veja semanas 16 e 26)." }
    ]
  },
  13: {
    titulo: "Lista de presentes e chá de bebê",
    itens: [
      { id: "s13-lista", t: "p", txt: "Criar lista de presentes priorizando fraldas tamanho P/M e itens caros", nota: "Fraldas RN rendem pouco: o bebê costuma passar rápido para o P. Peça fraldas P, M e G em quantidade." },
      { id: "s13-cha", t: "p", txt: "Definir data do chá de bebê (ideal entre 28 e 32 semanas)", nota: "Assim dá tempo de completar o que faltar antes de arrumar a mala (semana 32)." },
      { id: "s13-sutia", t: "c", txt: "Sutiã confortável de gestante (sem aro)", qtd: "2" }
    ]
  },
  14: {
    titulo: "Onde o bebê vai dormir",
    itens: [
      { id: "s14-local-sono", t: "p", txt: "Decidir onde o bebê vai dormir nos primeiros meses", nota: "Recomendação de sono seguro: no quarto dos pais, mas em superfície separada (berço/mini-berço), idealmente pelo menos nos primeiros 6 meses.", f: ["aap-sono", "sbp-sono"] },
      { id: "s14-medidas", t: "p", txt: "Medir o espaço do quarto antes de comprar móveis", nota: "Deixe passagem livre em volta do berço e longe de cortinas com cordões, janelas e aquecedores." }
    ]
  },
  15: {
    titulo: "Pesquisa de berço e colchão",
    itens: [
      { id: "s15-pesquisa-berco", t: "p", txt: "Pesquisar berço com selo do Inmetro", nota: "Grades com espaçamento seguro, sem peças soltas, sem recortes decorativos onde a cabeça possa prender. Berço usado: confira se tem todas as peças e o selo.", f: ["inmetro"] },
      { id: "s15-evitar", t: "p", txt: "Riscar da lista: protetor de berço, travesseiro, ninho e bichos de pelúcia dentro do berço", nota: "Objetos macios no berço aumentam o risco de sufocação e de morte súbita do lactente. Berço vazio = berço seguro.", f: ["aap-sono", "sbp-sono"] }
    ]
  },
  16: {
    titulo: "Berço e colchão",
    itens: [
      { id: "s16-berco", t: "c", txt: "Berço ou mini-berço certificado", qtd: "1", f: ["inmetro"] },
      { id: "s16-colchao", t: "c", txt: "Colchão firme, plano, do tamanho exato do berço", qtd: "1", nota: "Não deve afundar e não pode sobrar folga entre o colchão e a grade (não deve caber mais que dois dedos). Prefira novo.", f: ["aap-sono", "sbp-sono"] },
      { id: "s16-capa", t: "c", txt: "Capa impermeável para colchão (ajustada, sem sobras)", qtd: "2" }
    ]
  },
  17: {
    titulo: "Roupa de cama",
    itens: [
      { id: "s17-lencol", t: "c", txt: "Lençol de elástico bem ajustado ao colchão", qtd: "3 a 4" },
      { id: "s17-fraldas-orc", t: "p", txt: "Estimar gasto com fraldas descartáveis", nota: "Recém-nascidos usam em média 8 a 12 fraldas por dia nas primeiras semanas. Some no orçamento ou considere fraldas de pano modernas." }
    ]
  },
  18: {
    titulo: "Trocador e organização",
    itens: [
      { id: "s18-trocador", t: "c", txt: "Trocador (cômoda com trocador ou trocador portátil)", qtd: "1", nota: "Nunca deixe o bebê sozinho no trocador, nem por um segundo: as quedas são frequentes." },
      { id: "s18-organizadores", t: "c", txt: "Organizadores/cestos para fraldas e roupas", qtd: "2 a 4" },
      { id: "s18-guarda-roupa", t: "c", txt: "Guarda-roupa ou cômoda com espaço para pendurar e dobrar as roupinhas", qtd: "1", nota: "Pode ser um espaço no armário dos pais nos primeiros meses. Se o móvel for alto, fixe-o na parede para evitar tombamento." },
      { id: "s18-poltrona", t: "c", txt: "Poltrona de amamentação confortável (opcional)", qtd: "1", nota: "Com encosto firme e braços na altura certa para apoiar o bebê. Nunca durma com o bebê na poltrona: se sentir sono, coloque-o no berço." , f: ["aap-sono"] },
      { id: "s18-luminaria", t: "c", txt: "Abajur ou luz noturna de luz quente e fraca", qtd: "1", nota: "Ajuda nas mamadas e trocas da madrugada sem despertar demais o bebê. Mantenha os fios fora do alcance do berço." },
      { id: "s18-morfo", t: "s", txt: "Agendar o ultrassom morfológico do 2º trimestre (em geral entre 20 e 24 semanas)", f: ["ms-caderneta-gestante", "febrasgo"] }
    ]
  },
  19: {
    titulo: "Estação de nascimento",
    itens: [
      { id: "s19-estacao", t: "p", txt: "Verificar em que estação o bebê nasce e ajustar a lista de roupas", nota: "O app mostra uma dica de clima na tela inicial. Em clima quente, priorize manga curta e tecidos de algodão; no frio, mais macacões, mantas e saco de dormir." },
      { id: "s19-tamanhos", t: "p", txt: "Planejar tamanhos: pouco RN, mais P e M", nota: "Muitos bebês nascem com mais de 3,5 kg e já usam P. Compre poucas peças RN." }
    ]
  },
  20: {
    titulo: "Roupas — bodies",
    itens: [
      { id: "s20-body-rn", t: "c", txt: "Bodies tamanho RN", qtd: "4 a 6" },
      { id: "s20-body-p-curta", t: "c", txt: "Bodies tamanho P, manga curta", qtd: "6 a 8" },
      { id: "s20-body-p-longa", t: "c", txt: "Bodies tamanho P, manga longa", qtd: "6 a 8" },
      { id: "s20-dtpa", t: "s", txt: "Vacina dTpa (a partir da 20ª semana, em toda gestação)", nota: "Protege o bebê contra coqueluche nos primeiros meses. Confirme também influenza e outras vacinas indicadas para gestantes (incluindo a disponibilidade da vacina contra o VSR).", f: ["ms-pni"] }
    ]
  },
  21: {
    titulo: "Roupas — macacões e calças",
    itens: [
      { id: "s21-macacao", t: "c", txt: "Macacões (de preferência com zíper ou botões na frente)", qtd: "4 a 6" },
      { id: "s21-calca", t: "c", txt: "Calças/mijões com pé", qtd: "4 a 6" },
      { id: "s21-casaco", t: "c", txt: "Casaquinhos leves", qtd: "2 a 3" }
    ]
  },
  22: {
    titulo: "Roupas — acessórios",
    itens: [
      { id: "s22-meias", t: "c", txt: "Meias", qtd: "6 pares" },
      { id: "s22-touca", t: "c", txt: "Touca de algodão (útil na maternidade e em dias frios)", qtd: "2" },
      { id: "s22-luvas", t: "c", txt: "Luvinhas (opcional)", qtd: "0 a 2 pares", nota: "Opcionais: o bebê usa as mãos para explorar e para os sinais de fome. Manter as unhas cortadas costuma ser suficiente." },
      { id: "s22-babeiro", t: "c", txt: "Fraldas de pano (ombro/boquinha) — o item mais usado do enxoval", qtd: "10 a 12" }
    ]
  },
  23: {
    titulo: "Agasalho para dormir",
    itens: [
      { id: "s23-saco", t: "c", txt: "Saco de dormir para bebê (vestível) adequado à estação", qtd: "2", nota: "Alternativa mais segura que cobertores soltos no berço.", f: ["aap-sono"] },
      { id: "s23-manta", t: "c", txt: "Mantas leves (para colo e passeio, não para o berço)", qtd: "2 a 3" },
      { id: "s23-cueiro", t: "c", txt: "Cueiros/swaddle (opcional)", qtd: "2 a 3", nota: "Se usar charutinho: sempre de barriga para cima, quadris soltos para as pernas dobrarem, e pare assim que o bebê mostrar sinais de que vai rolar.", f: ["aap-sono"] }
    ]
  },
  24: {
    titulo: "Banho",
    itens: [
      { id: "s24-banheira", t: "c", txt: "Banheira (com suporte ou de encaixe firme)", qtd: "1" },
      { id: "s24-toalha", t: "c", txt: "Toalhas com capuz, macias", qtd: "3 a 4" },
      { id: "s24-termometro", t: "c", txt: "Termômetro de banho (opcional)", qtd: "1", nota: "Água morna, por volta de 36–37 °C. Teste também com o antebraço." },
      { id: "s24-sabonete", t: "c", txt: "Sabonete líquido neutro, próprio para recém-nascidos", qtd: "1", nota: "Nas primeiras semanas, quanto menos produtos melhor. Evite perfumes e talco (risco de inalação).", f: ["sbp-rn"] },
      { id: "s24-totg", t: "s", txt: "Rastreio de diabetes gestacional (TOTG, em geral entre 24 e 28 semanas)", f: ["ms-caderneta-gestante", "febrasgo"] }
    ]
  },
  25: {
    titulo: "Higiene e farmacinha",
    itens: [
      { id: "s25-algodao", t: "c", txt: "Algodão e gaze", qtd: "1 pacote de cada" },
      { id: "s25-unha", t: "c", txt: "Tesourinha de ponta arredondada ou lixa de bebê", qtd: "1" },
      { id: "s25-pomada", t: "c", txt: "Pomada para prevenção de assaduras (óxido de zinco, conforme orientação pediátrica)", qtd: "1" },
      { id: "s25-coto", t: "c", txt: "Álcool 70% (para o coto umbilical, se for a orientação da maternidade)", qtd: "1", nota: "A Caderneta da Criança orienta limpeza do coto com álcool 70% a cada troca até cair. Siga a orientação da equipe que fizer o parto.", f: ["ms-caderneta-crianca"] },
      { id: "s25-termometro", t: "c", txt: "Termômetro digital (axilar)", qtd: "1" },
      { id: "s25-escova", t: "c", txt: "Escova de cabelo macia", qtd: "1" }
    ]
  },
  26: {
    titulo: "Transporte seguro",
    itens: [
      { id: "s26-bebe-conforto", t: "c", txt: "Bebê-conforto (grupo 0+) com selo do Inmetro", qtd: "1", nota: "Obrigatório no carro para bebês, instalado no banco de trás, voltado para trás. Evite cadeirinha usada de procedência desconhecida (pode ter sofrido acidente ou estar vencida).", f: ["contran-819", "inmetro"] },
      { id: "s26-instalar-teste", t: "p", txt: "Testar a instalação do bebê-conforto no carro que vocês vão usar", nota: "Siga o manual: cinto de 3 pontos ou ISOFIX, sem folga lateral maior que 2–3 cm, alça de ombro na altura certa." }
    ]
  },
  27: {
    titulo: "Passeio",
    itens: [
      { id: "s27-carrinho", t: "c", txt: "Carrinho (opcional; útil se vocês andam muito a pé)", qtd: "1" },
      { id: "s27-sling", t: "c", txt: "Sling ou canguru ergonômico (opcional)", qtd: "1", nota: "Posição em \"M\" (joelhos acima do bumbum), rosto do bebê visível e livre, queixo longe do peito." },
      { id: "s27-bolsa", t: "c", txt: "Bolsa de passeio/maternidade", qtd: "1" }
    ]
  },
  28: {
    titulo: "Início do 3º trimestre — fraldas",
    itens: [
      { id: "s28-fralda-rn", t: "c", txt: "Fraldas descartáveis RN", qtd: "1 a 2 pacotes", nota: "Só o suficiente para os primeiros dias. Teste a marca antes de estocar." },
      { id: "s28-fralda-p", t: "c", txt: "Fraldas descartáveis P", qtd: "3 a 5 pacotes" },
      { id: "s28-lenco", t: "c", txt: "Lenços umedecidos sem perfume (para passeio) — em casa, algodão e água morna", qtd: "2 a 4 pacotes" },
      { id: "s28-lixeira", t: "c", txt: "Lixeira com tampa para fraldas", qtd: "1" }
    ]
  },
  29: {
    titulo: "Lavar e organizar roupas",
    itens: [
      { id: "s29-lavar", t: "p", txt: "Lavar todas as roupas, lençóis e fraldas de pano do bebê", nota: "Sabão neutro ou de coco, enxágue bem, sem amaciante. Tire as etiquetas que pinicam." },
      { id: "s29-organizar", t: "p", txt: "Organizar gavetas por tamanho (RN / P / M)" },
      { id: "s29-pesquisar-maternidade", t: "p", txt: "Conhecer a maternidade: visita, rota, documentos exigidos, política de alojamento conjunto" }
    ]
  },
  30: {
    titulo: "Amamentação",
    itens: [
      { id: "s30-curso", t: "p", txt: "Fazer curso de gestante/amamentação (UBS, maternidade ou banco de leite)", f: ["oms-amamentacao"] },
      { id: "s30-blh", t: "p", txt: "Anotar o contato do Banco de Leite Humano mais próximo", nota: "Os bancos de leite oferecem orientação gratuita para pega, dor e produção de leite.", f: ["rblh"] },
      { id: "s30-sutia-amam", t: "c", txt: "Sutiã de amamentação", qtd: "2 a 3" },
      { id: "s30-absorvente-seio", t: "c", txt: "Absorventes para seios", qtd: "1 caixa" },
      { id: "s30-almofada", t: "c", txt: "Almofada de amamentação (opcional)", qtd: "1", nota: "Nunca deixe o bebê dormir apoiado nela." }
    ]
  },
  31: {
    titulo: "Plano de parto e direitos",
    itens: [
      { id: "s31-plano-parto", t: "p", txt: "Escrever o plano de parto e conversar sobre ele no pré-natal" },
      { id: "s31-acompanhante", t: "p", txt: "Definir quem será o acompanhante no parto", nota: "Direito garantido por lei durante o trabalho de parto, parto e pós-parto imediato.", f: ["lei-11108"] },
      { id: "s31-licenca", t: "p", txt: "Organizar licença-maternidade/paternidade com o RH", nota: "Licença-maternidade de 120 dias pela CLT (180 em empresas do Programa Empresa Cidadã). Confirme com o RH as regras vigentes da licença-paternidade, que podem ter mudado.", f: ["clt-392", "lei-11770"] }
    ]
  },
  32: {
    titulo: "Mala da maternidade — bebê",
    itens: [
      { id: "s32-mala-bebe", t: "p", txt: "Montar a mala do bebê (separe cada troca em saquinho identificado)", nota: "Sugestão para 2 a 3 dias: 6 bodies, 6 calças/macacões, 4 pares de meias, 2 toucas, 1 manta, 4 fraldas de pano, 1 pacote de fraldas RN, roupa de saída. Confira a lista da sua maternidade." },
      { id: "s32-saida", t: "c", txt: "Roupa de saída da maternidade (adequada ao clima)", qtd: "1" },
      { id: "s32-bicos", t: "p", txt: "Decidir sobre mamadeira e chupeta com calma (não são itens essenciais)", nota: "O Ministério da Saúde orienta evitar bicos artificiais, que podem atrapalhar a amamentação. Se precisar, decida com o pediatra.", f: ["ms-guia", "lei-11265"] }
    ]
  },
  33: {
    titulo: "Mala da maternidade — mãe",
    itens: [
      { id: "s33-mala-mae", t: "p", txt: "Montar a mala da mãe", nota: "Camisolas/pijamas com abertura frontal (3), calcinhas confortáveis de cintura alta (6+), absorventes pós-parto, sutiã de amamentação, chinelo, itens de higiene, carregador, roupa de saída." },
      { id: "s33-absorvente-pos", t: "c", txt: "Absorventes noturnos/pós-parto", qtd: "2 a 3 pacotes" },
      { id: "s33-acompanhante-mala", t: "p", txt: "Separar uma mochila pequena para o acompanhante (roupa, lanche, carregador)" }
    ]
  },
  34: {
    titulo: "Documentos",
    itens: [
      { id: "s34-docs", t: "p", txt: "Pasta de documentos: RG/CPF, Caderneta da Gestante, exames e ultrassons, cartão do SUS/plano, plano de parto", f: ["ms-caderneta-gestante"] },
      { id: "s34-docs-registro", t: "p", txt: "Separar documentos para o registro civil (documentos dos pais e certidão de casamento, se houver)", nota: "O registro e a primeira certidão de nascimento são gratuitos.", f: ["lei-9534"] },
      { id: "s34-nome", t: "p", txt: "Definir o nome do bebê (e a grafia!)" }
    ]
  },
  35: {
    titulo: "Casa pronta para o pós-parto",
    itens: [
      { id: "s35-congelados", t: "p", txt: "Congelar refeições prontas para as primeiras semanas" },
      { id: "s35-gbs", t: "s", txt: "Rastreio de estreptococo do grupo B (entre 35 e 37 semanas, conforme protocolo do seu pré-natal)", f: ["febrasgo"] },
      { id: "s35-estacao-noturna", t: "p", txt: "Montar uma \"estação de mamada\" noturna: luz fraca, água, fraldas, lenços e celular com este app" }
    ]
  },
  36: {
    titulo: "Tudo pronto para sair",
    itens: [
      { id: "s36-mala-carro", t: "p", txt: "Deixar a mala na porta ou no carro" },
      { id: "s36-instalar", t: "p", txt: "Instalar o bebê-conforto de forma definitiva", f: ["contran-819"] },
      { id: "s36-rota", t: "p", txt: "Planejar a rota até a maternidade (dia e noite) e um plano B de transporte" },
      { id: "s36-contatos", t: "p", txt: "Lista de contatos: obstetra, maternidade, acompanhante, quem cuida dos pets/outros filhos" }
    ]
  },
  37: {
    titulo: "Termo — rede de apoio",
    itens: [
      { id: "s37-rede", t: "p", txt: "Combinar a rede de apoio para as primeiras semanas (refeições, casa, visitas)" },
      { id: "s37-visitas", t: "p", txt: "Definir regras de visita (vacinas em dia, sem visitas doentes, lavar as mãos)" },
      { id: "s37-licenca-inicio", t: "p", txt: "Confirmar a data de início da licença-maternidade", nota: "Pode começar a partir do 28º dia antes do parto.", f: ["clt-392"] }
    ]
  },
  38: {
    titulo: "Sinais de trabalho de parto",
    itens: [
      { id: "s38-sinais", t: "s", txt: "Revisar com a equipe os sinais para ir à maternidade", nota: "Contrações regulares, perda de líquido, sangramento, diminuição dos movimentos do bebê, dor de cabeça forte, visão turva ou inchaço súbito: procure atendimento.", f: ["ms-caderneta-gestante"] },
      { id: "s38-app", t: "p", txt: "Testar a aba Mamadas deste app e criar o atalho na tela inicial" }
    ]
  },
  39: {
    titulo: "Reta final",
    itens: [
      { id: "s39-conferir", t: "p", txt: "Conferir as malas e os documentos mais uma vez" },
      { id: "s39-descanso", t: "p", txt: "Descansar, hidratar-se e manter as consultas de rotina" }
    ]
  },
  40: {
    titulo: "Data provável do parto",
    itens: [
      { id: "s40-dpp", t: "s", txt: "Ao chegar à DPP, seguir o acompanhamento definido pela equipe (avaliação a partir de 40–41 semanas)", f: ["ms-caderneta-gestante"] },
      { id: "s40-nasceu", t: "p", txt: "Quando o bebê nascer: informar a data em ⚙️ Ajustes para liberar o checklist pós-nascimento" }
    ]
  }
};

/* Checklist após o nascimento (exibido quando a data de nascimento é informada ou após a semana 40) */
const POS_NASCIMENTO = {
  titulo: "Primeiras semanas do bebê",
  itens: [
    { id: "pn-mamada1", t: "s", txt: "Amamentação na primeira hora de vida, se possível (contato pele a pele)", f: ["oms-amamentacao"] },
    { id: "pn-vacinas", t: "s", txt: "Vacinas ao nascer: BCG e Hepatite B", f: ["ms-pni"] },
    { id: "pn-pezinho", t: "s", txt: "Teste do pezinho (ideal entre o 3º e o 5º dia de vida)", f: ["ms-triagem"] },
    { id: "pn-orelhinha", t: "s", txt: "Teste da orelhinha", f: ["lei-12303"] },
    { id: "pn-olhinho", t: "s", txt: "Teste do olhinho (reflexo vermelho)", f: ["ms-caderneta-crianca"] },
    { id: "pn-coracao", t: "s", txt: "Teste do coraçãozinho (oximetria, entre 24 e 48 h de vida)", f: ["ms-caderneta-crianca"] },
    { id: "pn-linguinha", t: "s", txt: "Teste da linguinha (avaliação do frênulo lingual)", f: ["lei-13002"] },
    { id: "pn-registro", t: "p", txt: "Registrar o bebê no cartório (há unidades dentro de algumas maternidades) — gratuito", f: ["lei-9534"] },
    { id: "pn-plano", t: "p", txt: "Incluir o bebê no plano de saúde em até 30 dias (sem carência)", f: ["lei-9656"] },
    { id: "pn-consulta", t: "s", txt: "Primeira consulta na UBS/pediatra na primeira semana de vida", f: ["ms-caderneta-crianca"] },
    { id: "pn-caderneta", t: "p", txt: "Guardar a Caderneta da Criança e levá-la a todas as consultas e vacinas", f: ["ms-caderneta-crianca"] },
    { id: "pn-licenca", t: "p", txt: "Entregar a certidão de nascimento ao RH/INSS (licença e salário-maternidade)", f: ["clt-392"] },
    { id: "pn-fralda-m", t: "c", txt: "Repor fraldas (tamanho M) conforme o ganho de peso", qtd: "conforme o uso" },
    { id: "pn-alerta", t: "s", txt: "Conhecer os sinais de perigo: febre, recusa em mamar, sonolência excessiva, pele amarelada que aumenta, respiração difícil, menos de 6 fraldas molhadas por dia após o 5º dia", f: ["ms-caderneta-crianca"] }
  ]
};

/* Referências usadas na aba Mamadas */
const MAMADAS_INFO = {
  refMin24h: 8,
  refMax24h: 12,
  texto: [
    "Nas primeiras semanas, é comum o bebê mamar de 8 a 12 vezes em 24 horas, inclusive à noite.",
    "A amamentação é em livre demanda: não existe tempo fixo de mamada nem horário rígido. Deixe o bebê esvaziar bem uma mama antes de oferecer a outra — o leite do fim da mamada é mais rico em gordura.",
    "Comece a próxima mamada pela mama que ficou menos esvaziada: se o bebê mamou nos dois lados, pela última oferecida; se mamou em um só, pela outra. O app sugere o lado automaticamente.",
    "Aleitamento materno exclusivo até os 6 meses (sem água, chás ou outros leites) e continuado até 2 anos ou mais.",
    "Sinais de que está tudo indo bem: bebê ativo, ao menos 6 fraldas molhadas por dia após o 5º dia de vida e ganho de peso nas consultas."
  ],
  fontes: ["oms-amamentacao", "ms-guia", "ms-caderneta-crianca"]
};

if (typeof module !== "undefined") {
  module.exports = { FONTES, TIPOS, CRONOGRAMA, POS_NASCIMENTO, MAMADAS_INFO };
}
