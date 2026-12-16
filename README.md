# 🧺 Enxoval & Mamadas

Um app web simples, bonito e **100% offline** para acompanhar a gestação e os primeiros meses do bebê:

- 🤰 **Como está o bebê**: semana de gestação, tamanho, peso aproximado, **fruta de comparação** e o que está se desenvolvendo, semana a semana (da 4ª à 42ª).
- 🏠 **Quarto do bebê em vista isométrica**: um quarto em cores neutras que vai sendo "mobiliado" conforme vocês compram. Cada item aparece **apagado** enquanto falta e ganha **cor** (com animação) quando é marcado como comprado. Ao tocar em um objeto aparece a **% comprada** daquele conjunto: pilha de fraldas, guarda-roupa com as roupinhas, trocador com pomada, algodão, lenços etc.
- 🧺 **Enxoval semana a semana**: o que **comprar**, o que **preparar** e os lembretes de **saúde** de cada semana (da 12ª à 40ª), com quantidades sugeridas, explicações e fontes. Depois vem um checklist para as primeiras semanas do bebê.
- 🍼 **Mamadas**: cronômetro com um toque (esquerdo/direito, trocar lado, pausar), **registro rápido** de mamadas que já aconteceram, sugestão do próximo lado, contagem por dia e nas últimas 24 h, intervalos, gráfico de 7 dias e controle de **fraldas**.
- 📲 **Atalho na tela inicial** (iPhone e Android) e **atalhos com ação pronta** (ex.: um toque para iniciar a mamada pelo lado sugerido).
- 🔒 **Privacidade**: sem conta, sem servidor, sem rastreamento. Os dados ficam só no aparelho, com backup em JSON e exportação das mamadas em CSV.

<p align="center"><img src="docs/tela-quarto.png" width="420" alt="Quarto do bebê em vista isométrica sendo montado"></p>

<p align="center">
  <img src="docs/tela-bebe.png" width="230" alt="Tela Bebê: semana, fruta e tamanho">
  <img src="docs/tela-mamadas.png" width="230" alt="Tela Mamadas: cronômetro">
  <img src="docs/tela-editar-escuro.png" width="230" alt="Edição de mamada no modo escuro">
</p>

> ⚠️ Este app é uma ferramenta de **organização**. Ele **não substitui** o pré-natal, a pediatria ou a consultoria em amamentação. As medidas do bebê são médias populacionais. Em caso de dúvida ou sinal de alerta, procure a equipe de saúde.

---

## Sumário
1. [Publicar no GitHub Pages (5 minutos)](#1-publicar-no-github-pages)
2. [Instalar como atalho na tela inicial](#2-instalar-como-atalho-na-tela-inicial)
3. [Atalhos com ação pronta (app Atalhos do iPhone / Android)](#3-atalhos-com-ação-pronta)
4. [Como usar](#4-como-usar)
5. [Embasamento](#5-embasamento)
6. [Estrutura do projeto](#6-estrutura-do-projeto)
7. [Personalizar e contribuir](#7-personalizar-e-contribuir)
8. [Privacidade e backup](#8-privacidade-e-backup)

---

## 1. Publicar no GitHub Pages

O app é só HTML, CSS e JavaScript puros: **não precisa de build, servidor nem dependências**.

1. Crie um repositório no GitHub (ex.: `enxoval-bebe`). Pode ser público ou privado. O GitHub Pages em repositório privado exige um plano pago.
2. Envie todos os arquivos desta pasta para a branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Enxoval & Mamadas"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/enxoval-bebe.git
   git push -u origin main
   ```
   Pelo navegador: **Add file → Upload files** e arraste o conteúdo da pasta, mantendo as subpastas `css/`, `js/`, `icons/` e `docs/`.
3. No repositório, abra **Settings → Pages**. Em *Source*, escolha **Deploy from a branch**, depois **main** e **/(root)**, e salve.
4. Em 1 ou 2 minutos o app estará em `https://SEU-USUARIO.github.io/enxoval-bebe/`.

> Para testar no computador: `python3 -m http.server 8000` dentro da pasta e acesse `http://localhost:8000`.

## 2. Instalar como atalho na tela inicial

**iPhone (Safari):** abra o link → botão **Compartilhar** (quadrado com seta) → **Adicionar à Tela de Início** → **Adicionar**. O app abre em tela cheia, como um aplicativo, e funciona sem internet.

**Android (Chrome):** abra o link → menu **⋮** → **Instalar app** (ou **Adicionar à tela inicial**). Segure o ícone para ver os atalhos rápidos: *Mamar*, *Finalizar*, *Fralda* e *Enxoval*.

> 💡 Instale no celular de quem vai usar. Os dados ficam no aparelho em que foram registrados (veja [Backup](#8-privacidade-e-backup)).

## 3. Atalhos com ação pronta

O app aceita ações pela URL. Troque `BASE` pelo endereço do seu GitHub Pages:

| Ação | URL |
|---|---|
| Iniciar mamada pelo lado **sugerido** | `BASE/?acao=iniciar&lado=auto` |
| Iniciar lado esquerdo / direito | `BASE/?acao=iniciar&lado=E` · `BASE/?acao=iniciar&lado=D` |
| Trocar de lado | `BASE/?acao=trocar` |
| Finalizar a mamada em andamento | `BASE/?acao=finalizar` |
| Registrar mamada já feita | `BASE/?acao=add&lado=E&min=12` (lado `E`, `D`, `A`=ambos, `M`=mamadeira; com mamadeira, opcional `&ml=90`) |
| Registrar fralda | `BASE/?acao=fralda&tipo=xixi` (`xixi`, `coco` ou `ambos`) |
| Abrir em uma aba | `BASE/?aba=mamadas` (`bebe`, `enxoval`, `mamadas`, `ajustes`) |

A lista com o seu endereço aparece pronta em **⚙️ Ajustes → Atalhos**.

### iPhone: atalho "Registrar mamada" que pergunta os minutos
No app **Atalhos**, toque em **+** e adicione as ações:
1. **Escolher do Menu**, com o texto "Qual lado?" e as opções *Esquerdo*, *Direito*, *Ambos* e *Mamadeira*.
2. Em cada opção, adicione **Texto** com `E`, `D`, `A` ou `M`.
3. Depois do menu: **Pedir Entrada** do tipo *Número*, com a pergunta "Quantos minutos?".
4. **URL**: `BASE/?acao=add&lado=` + *Resultado do Menu* + `&min=` + *Entrada Fornecida*.
5. **Abrir URLs**.

Dê um nome (ex.: "Mamada") e toque em **Adicionar à Tela de Início**. Também dá para pedir pela Siri: *"E aí Siri, Mamada"*.

> Atalhos de uma ação só (ex.: "Iniciar mamada") precisam apenas de **URL** e **Abrir URLs**.

**Android:** use os atalhos do ícone (segurar o ícone) ou apps como *Atalhos de URL* com as URLs acima.

## 4. Como usar

**Primeiro acesso:** informe a **DUM** (data da última menstruação) ou a **DPP** (data provável do parto). Se informar as duas, vale a DPP, que costuma vir corrigida pelo ultrassom. O nome do bebê é opcional.

**🤰 Bebê:** mostra a idade gestacional, a fruta, o comprimento, o peso e o marco da semana. As setas ‹ › comparam outras semanas. A barra mostra o progresso da gestação, os dias que faltam e uma dica de roupas conforme a **estação em que o bebê vai nascer** (hemisfério sul).

**🏠 Quarto do bebê** (no topo da aba Enxoval):
- Cada móvel ou objeto do desenho está ligado a um item do enxoval. Apagado = falta comprar; colorido = comprado.
- Toque em um objeto (ou nos botões abaixo do desenho) para ver a **porcentagem comprada** daquele conjunto e marcar os itens ali mesmo. Ao fechar, os itens novos "chegam" ao quarto com uma animação.
- Conjuntos: guarda-roupa e roupinhas (bodies RN/P, macacões, calças, casaquinhos, meias, touquinhas, fraldas de pano, saco de dormir, cueiros), berço (berço, colchão, lençol), trocador e higiene (cômoda, sabonete, álcool 70%, algodão, lenços, pomada, termômetro, escova, tesourinha), pilha de fraldas (RN, P, M), banho (banheira, toalha, termômetro), cantinho da amamentação (poltrona, almofada, manta), luz noturna, passeio (carrinho, bolsa, sling), bebê-conforto, cestos, lixeira e mala da maternidade.
- **🔍 Ampliar** aumenta o desenho para ver os detalhes. Dá para arrastar para os lados.
- O berço fica **vazio de propósito**, só com o lençol: é a recomendação de sono seguro.

**🧺 Enxoval:**
- A semana atual (📍) abre automaticamente. Itens não feitos de semanas anteriores aparecem em **⏰ Pendentes**.
- Toque em **ⓘ** para ver a explicação, as fontes e o campo **R$** do valor pago. O total gasto aparece no topo.
- Filtros: *Comprar*, *Preparar*, *Saúde* e *Ocultar feitos*. Dá para **adicionar itens próprios** em qualquer semana.

**🍼 Mamadas:**
- **Cronômetro:** toque em *Esquerdo* ou *Direito* para começar. Use *Trocar lado* sem parar o tempo, *Pausar* e *Finalizar*. O app registra o tempo de cada lado e uma **mamada só**, mesmo com troca de lado. Se fechar o app, o cronômetro continua contando.
- **Registro rápido:** escolha o lado, toque em +1, +5, +10 ou +15 para somar minutos (ou digite), ajuste a hora em que terminou e salve.
- **Editar ou excluir:** toque numa mamada da lista. Toda exclusão tem **Desfazer**.
- **Resumo:** número de mamadas, tempo total, duração média, tempo desde a última, intervalos, contagem nas últimas 24 h comparada à referência de recém-nascidos (8 a 12) e gráfico de 7 dias.
- **Fraldas:** um toque para xixi, cocô ou ambos, com **Desfazer**.
- **Sugestão de lado:** se o bebê mamou nos dois lados, sugere começar pelo último; se mamou em um só, sugere o outro.

**Quando o bebê nascer:** informe a data em **⚙️ Ajustes**. O app passa a abrir em *Mamadas*, mostra a idade do bebê e libera o checklist das primeiras semanas (testes do pezinho, orelhinha, olhinho, coraçãozinho e linguinha, vacinas, registro, plano de saúde).

**Modo escuro:** automático, segue o celular. É pensado para as mamadas de madrugada, com brilho baixo e tons quentes.

## 5. Embasamento

O conteúdo foi montado a partir de recomendações oficiais e da literatura. A lista completa, com links, está em **[docs/FONTES.md](docs/FONTES.md)** e também em **⚙️ Ajustes** no app. Cada item do enxoval mostra a própria fonte no **ⓘ**.

| Tema | Base |
|---|---|
| Amamentação em livre demanda, 8–12 mamadas/24 h no RN, exclusiva até 6 meses | OMS/UNICEF; Ministério da Saúde (*Guia Alimentar para Crianças Menores de 2 Anos*, 2019) |
| Bicos artificiais (mamadeira/chupeta) não essenciais | Ministério da Saúde; Lei 11.265/2006 (NBCAL) |
| Sono seguro: barriga para cima, colchão firme, berço vazio, mesmo quarto | AAP 2022; Sociedade Brasileira de Pediatria |
| Bebê-conforto obrigatório, voltado para trás | Resolução CONTRAN 819/2021; certificação Inmetro |
| Vacina dTpa a partir de 20 semanas; BCG e Hepatite B ao nascer | Calendário Nacional de Vacinação (PNI) |
| Testes do pezinho, orelhinha, olhinho, coraçãozinho e linguinha | Programa Nacional de Triagem Neonatal; Leis 12.303/2010 e 13.002/2014 |
| Acompanhante no parto | Lei 11.108/2005 |
| Licença-maternidade, Empresa Cidadã | CLT art. 392; Leis 11.770/2008 e 13.257/2016 |
| Inclusão do RN no plano em 30 dias sem carência | Lei 9.656/1998, art. 12 |
| Registro de nascimento gratuito | Lei 9.534/1997 |
| Tamanho e peso fetal | Hadlock et al. (1991); INTERGROWTH-21st (2014); Moore, *Embriologia Clínica* |

> As quantidades de roupas e fraldas são **pontos de partida** comuns em listas de enxoval, não regras. A recomendação geral é comprar pouco tamanho RN, porque o bebê cresce rápido. Leis e calendários vacinais mudam: confira sempre a versão vigente.

## 6. Estrutura do projeto

```
enxoval-bebe/
├── index.html             # Estrutura das 4 abas
├── css/styles.css         # Visual (claro/escuro, mobile-first)
├── js/
│   ├── data.js            # Cronograma do enxoval, checklist pós-nascimento, fontes
│   ├── desenvolvimento.js # Tamanho, peso, fruta e marco de cada semana
│   ├── quarto.js          # Quarto isométrico (SVG gerado por código) ligado aos itens
│   └── app.js             # Lógica: gestação, enxoval, cronômetro, mamadas, backup, atalhos
├── manifest.webmanifest   # Instalação como app e atalhos do ícone (Android)
├── sw.js                  # Service worker: funciona offline
├── icons/                 # Ícones do app
├── docs/                  # Fontes e capturas de tela
├── .nojekyll              # Faz o GitHub Pages servir os arquivos como estão
└── LICENSE
```

Sem frameworks e sem dependências: dá para abrir e editar com qualquer editor.

## 7. Personalizar e contribuir

- **Mudar ou adicionar itens do enxoval:** edite `js/data.js`. Cada item tem `id` (único e estável, porque o progresso é salvo por ele), `t` (`c` comprar, `p` preparar, `s` saúde), `txt`, e opcionalmente `qtd`, `nota` e `f` (ids das fontes).
- **Quarto:** em `js/quarto.js`, cada objeto é desenhado com `parte("peça", ["id-do-item"], desenho)`. Para ligar um objeto a outro item, troque o id. A paleta fica no objeto `COR`.
- **Cores:** variáveis no topo de `css/styles.css` (`--pri` rosé, `--sec` sálvia, `--bg` creme).
- **Publicar uma atualização:** depois de alterar arquivos, aumente a versão em `sw.js` (`const CACHE = "enxoval-v1.0.1"`) para os celulares baixarem a versão nova.
- Sugestões e correções de conteúdo são bem-vindas via *Issues* e *Pull Requests*. Inclua a fonte quando for uma recomendação de saúde.

## 8. Privacidade e backup

- Tudo fica no `localStorage` do navegador **do aparelho**. Nada é enviado para servidores, nem para o GitHub.
- **Faça backup** de vez em quando em **⚙️ Ajustes → Baixar backup (.json)**. Limpar os dados do navegador ou desinstalar o app apaga os registros.
- Para usar em **outro celular** (ex.: o do pai), baixe o backup e use **Restaurar backup** no outro aparelho. Não há sincronização automática: o último backup restaurado substitui os dados.
- **Exportar mamadas (.csv)** abre no Excel ou no Google Planilhas e é útil para mostrar ao pediatra.

---

Licença [MIT](LICENSE). Feito com carinho para quem está esperando um bebê. 💗
