/*
 * desenvolvimento.js — Como está o bebê em cada semana.
 *
 * Valores APROXIMADOS (médias populacionais), usados apenas para ilustrar.
 *  - Até a 19ª semana: comprimento cabeça–nádegas (o bebê fica encolhido).
 *  - A partir da 20ª semana: comprimento cabeça–pés (por isso há um "salto" nessa semana).
 *  - Pesos baseados em tabelas de crescimento fetal amplamente usadas em ultrassonografia
 *    (ex.: Hadlock et al., Radiology 1991) e nas curvas INTERGROWTH-21st.
 * Cada bebê cresce no próprio ritmo: os números da SUA ultrassonografia são os que valem.
 *
 * Campos: cm (comprimento), g (peso em gramas, null quando ainda é pouco significativo),
 *         fruta, emoji, marco (o que está acontecendo).
 */

const DESENVOLVIMENTO = {
  4:  { cm: 0.1,  g: null, fruta: "semente de papoula", emoji: "⚫", marco: "O embrião acaba de se implantar no útero. Começa a se formar a placenta." },
  5:  { cm: 0.2,  g: null, fruta: "semente de gergelim", emoji: "🌱", marco: "Formam-se o tubo neural (futuro cérebro e medula) e o coração primitivo." },
  6:  { cm: 0.4,  g: null, fruta: "grão de lentilha", emoji: "🫘", marco: "O coraçãozinho já bate e pode aparecer no ultrassom transvaginal." },
  7:  { cm: 1.0,  g: null, fruta: "mirtilo", emoji: "🫐", marco: "Surgem os brotos de braços e pernas. O cérebro cresce rapidamente." },
  8:  { cm: 1.6,  g: 1,    fruta: "uva", emoji: "🍇", marco: "Dedinhos começam a se separar. O bebê já faz pequenos movimentos." },
  9:  { cm: 2.3,  g: 2,    fruta: "azeitona", emoji: "🫒", marco: "Os órgãos principais estão formados e começam a amadurecer." },
  10: { cm: 3.1,  g: 4,    fruta: "morango", emoji: "🍓", marco: "Fim do período embrionário: agora ele é chamado de feto." },
  11: { cm: 4.1,  g: 7,    fruta: "figo", emoji: "🟣", marco: "Unhas e folículos capilares começam a se formar." },
  12: { cm: 5.4,  g: 14,   fruta: "limão", emoji: "🍋", marco: "Os reflexos aparecem: abre e fecha as mãos. Época do ultrassom morfológico do 1º trimestre." },
  13: { cm: 7.4,  g: 23,   fruta: "maracujá", emoji: "🟡", marco: "Impressões digitais em formação. Fim do 1º trimestre." },
  14: { cm: 8.7,  g: 43,   fruta: "limão-siciliano", emoji: "🍋", marco: "Consegue fazer caretas e chupar o dedo." },
  15: { cm: 10.1, g: 70,   fruta: "maçã", emoji: "🍎", marco: "Os ossos ficam mais firmes e ele já percebe a luz através da barriga." },
  16: { cm: 11.6, g: 100,  fruta: "abacate", emoji: "🥑", marco: "Os músculos das costas e do pescoço se fortalecem; segura melhor a cabeça." },
  17: { cm: 13.0, g: 140,  fruta: "romã", emoji: "🍎", marco: "Começa a acumular gordura sob a pele." },
  18: { cm: 14.2, g: 190,  fruta: "pimentão", emoji: "🫑", marco: "A audição se desenvolve: ele começa a ouvir sons de dentro do corpo." },
  19: { cm: 15.3, g: 240,  fruta: "manga pequena", emoji: "🥭", marco: "A pele ganha uma camada protetora (vérnix). Muitas mães começam a sentir os movimentos." },
  20: { cm: 25.6, g: 300,  fruta: "banana", emoji: "🍌", marco: "Metade da gestação! A partir de agora a medida é da cabeça aos pés." },
  21: { cm: 26.7, g: 360,  fruta: "cenoura", emoji: "🥕", marco: "Engole líquido amniótico e treina a digestão." },
  22: { cm: 27.8, g: 430,  fruta: "mamão papaia", emoji: "🟠", marco: "Sobrancelhas e cílios aparecem. O tato está se aperfeiçoando." },
  23: { cm: 28.9, g: 500,  fruta: "manga grande", emoji: "🥭", marco: "Reconhece a voz da mãe e reage a sons altos." },
  24: { cm: 30.0, g: 600,  fruta: "espiga de milho", emoji: "🌽", marco: "Os pulmões começam a produzir surfactante, essencial para respirar." },
  25: { cm: 34.6, g: 660,  fruta: "couve-flor", emoji: "🥦", marco: "Ganha peso e a pele fica menos enrugada." },
  26: { cm: 35.6, g: 760,  fruta: "pé de alface", emoji: "🥬", marco: "Os olhos começam a se abrir." },
  27: { cm: 36.6, g: 875,  fruta: "repolho", emoji: "🥬", marco: "Alterna ciclos de sono e vigília. Última semana do 2º trimestre." },
  28: { cm: 37.6, g: 1000, fruta: "berinjela", emoji: "🍆", marco: "Início do 3º trimestre. Pisca e pode ter fases de sono com sonhos (REM)." },
  29: { cm: 38.6, g: 1150, fruta: "abóbora pequena", emoji: "🎃", marco: "Músculos e pulmões continuam amadurecendo; os chutes ficam mais fortes." },
  30: { cm: 39.9, g: 1300, fruta: "coco", emoji: "🥥", marco: "O cérebro ganha dobras e cresce muito." },
  31: { cm: 41.1, g: 1500, fruta: "abacaxi pequeno", emoji: "🍍", marco: "Vira a cabeça de um lado para o outro e reage à luz." },
  32: { cm: 42.4, g: 1700, fruta: "abóbora-japonesa", emoji: "🎃", marco: "Treina a respiração e a sucção. Muitos já estão de cabeça para baixo." },
  33: { cm: 43.7, g: 1900, fruta: "abacaxi", emoji: "🍍", marco: "Os ossos endurecem, mas o crânio continua flexível para o parto." },
  34: { cm: 45.0, g: 2100, fruta: "melão", emoji: "🍈", marco: "O sistema nervoso central e os pulmões seguem amadurecendo." },
  35: { cm: 46.2, g: 2400, fruta: "melão grande", emoji: "🍈", marco: "Espaço apertado: os movimentos mudam, mas devem continuar presentes." },
  36: { cm: 47.4, g: 2600, fruta: "mamão formosa", emoji: "🟠", marco: "Acumula gordura e fica mais \"fofinho\"." },
  37: { cm: 48.6, g: 2900, fruta: "acelga", emoji: "🥬", marco: "Termo precoce: o bebê está quase pronto para nascer." },
  38: { cm: 49.8, g: 3100, fruta: "abóbora-moranga", emoji: "🎃", marco: "Os órgãos estão prontos; segue ganhando peso." },
  39: { cm: 50.7, g: 3300, fruta: "melancia pequena", emoji: "🍉", marco: "Termo completo. A qualquer momento!" },
  40: { cm: 51.2, g: 3500, fruta: "melancia", emoji: "🍉", marco: "Data provável do parto. Só cerca de 5% dos bebês nascem exatamente nesse dia." },
  41: { cm: 51.7, g: 3600, fruta: "melancia", emoji: "🍉", marco: "Termo tardio: a equipe vai acompanhar você e o bebê mais de perto." },
  42: { cm: 51.9, g: 3700, fruta: "melancia grande", emoji: "🍉", marco: "Pós-termo: siga a conduta combinada com a equipe." }
};

const FONTES_DESENVOLVIMENTO = [
  "Hadlock FP et al. In utero analysis of fetal growth: a sonographic weight standard. Radiology, 1991;181(1):129-133.",
  "Papageorghiou AT et al. INTERGROWTH-21st — International standards for fetal growth. The Lancet, 2014;384:869-879.",
  "Moore KL, Persaud TVN, Torchia MG. Embriologia Clínica. Elsevier (marcos do desenvolvimento embrionário e fetal).",
  "Ministério da Saúde. Caderneta da Gestante (edição vigente)."
];

if (typeof module !== "undefined") {
  module.exports = { DESENVOLVIMENTO, FONTES_DESENVOLVIMENTO };
}
