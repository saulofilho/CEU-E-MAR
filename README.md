# CÉU E MAR

**O tempo e a maré em pixel art.** Arraste pelas horas: a luz, o céu, o clima e o mar acompanham o dia do lugar.

### [Abrir o app](https://saulofilho.github.io/CEU-E-MAR/) · [Ver a maré](https://saulofilho.github.io/CEU-E-MAR/#mare)

![O Rio de Janeiro ao entardecer na aba Tempo, com 10 dias de previsão e a curva da temperatura](docs/tela-tempo.png)

- **Previsão real** de qualquer cidade do mundo, 10 dias à frente.
- **Maré de 9 dias**, com a praia subindo e descendo na tela.
- **114 cenas** desenhadas: as 27 capitais, os 26 estados, 46 países e mais.
- **Vira app** no celular e no computador, sem loja, e abre sem internet.
- **Tudo é código.** Cada paisagem é calculada num canvas, sem nenhuma imagem pronta.

## Um dia inteiro

O sol nasce e se põe na hora certa de cada lugar. A luz corre pelas montanhas, os prédios acendem e a lua aparece na água.

![O Rio de Janeiro ao longo de 24 horas, do amanhecer à madrugada](docs/um-dia.gif)

O clima muda a mesma cena. Aqui, São Paulo:

![São Paulo com sol, nublado, com neblina, chuva, tempestade e à noite](docs/clima.png)

## Uma cena para cada lugar

![Nove cenas: Manaus, Belém, Porto Velho, Minas Gerais, Paraná, Bahia, França, Egito e Reino Unido](docs/cenas.png)

| Lugar buscado | O que aparece |
|---|---|
| Capital brasileira | A cena dela. Tóquio também tem a sua. |
| Outra cidade do Brasil | A do estado: Campinas mostra o interior paulista; Ouro Preto, as igrejas de Minas. |
| Cidade de outro país | A do país, ou a da região, como savana, Alpes e Caribe. |

As cenas são composições: os marcos aparecem juntos, não na posição real.

<details>
<summary><b>Ver as 27 capitais</b></summary>

![As 27 capitais brasileiras](docs/capitais.png)

</details>

<details>
<summary><b>Ver os 26 estados</b></summary>

![Os 26 estados brasileiros](docs/estados.png)

</details>

<details>
<summary><b>Ver Tóquio e os 46 países</b></summary>

![Tóquio e os 46 países com cena própria](docs/paises.png)

</details>

<details>
<summary><b>Ver as 14 regiões que cobrem os demais países</b></summary>

![As 14 cenas de região](docs/regioes.png)

</details>

## A maré

![A aba Maré com a praia de coqueiros, a onda de 9 dias e a curva do dia](docs/tela-mare.png)

O mar avança e recua com a maré, cobre as pedras e molha a areia. A faixa de dias é uma onda só: toque num dia e a praia vai até ele. A **Tábua de 9 dias** lista os horários de preamar e baixa-mar.

São doze praias, inventadas, com a luz e o tempo do lugar. Cada cidade começa com uma, e o menu **Praia** troca:

![As doze praias: Coqueiros, Mar aberto, Costão, Vista do alto, Canoas, Varanda, Mata, Poente, Guarda-sol, Nuvem gigante, Espelho e Avenida](docs/praias.png)

> [!WARNING]
> **Não use para navegar.** Os horários são estimativas de um modelo. Para isso, siga a [tábua da Marinha](https://www.marinha.mil.br/chm/tabuas-de-mare).

## No celular

<p>
  <img src="docs/celular-tempo.png" width="32%" alt="A aba Tempo no celular">
  <img src="docs/celular-mare.png" width="32%" alt="A aba Maré no celular">
  <img src="docs/celular-tabua.png" width="32%" alt="A tábua de maré no celular">
</p>

| Aparelho | Como instalar |
|---|---|
| **iPhone e iPad** | No Safari: Compartilhar → **Adicionar à Tela de Início** |
| **Android** | O botão laranja com a seta, no topo |
| **Computador** | O mesmo botão, no Chrome ou no Edge |

Sem internet, o app mostra os últimos dados baixados e diz de quando são. A previsão guardada vale até o dia seguinte; a maré, só no mesmo dia.

## Rodar

```bash
npm install
npm run dev
```

Abre em http://localhost:9603. O modo sem internet só existe no site compilado, com `npm run build`.

## App de iPhone, com widget

![Widget médio e widget grande na tela inicial, com o Rio de Janeiro, a temperatura e as próximas marés](docs/widget.png)

A pasta `ios/` tem o app para iPhone e um widget em três tamanhos: a cidade em pixel art na luz da hora, a temperatura e a próxima maré. O widget mostra a cidade escolhida no app. **A maré é uma estimativa: não use para navegar.**

Ainda não está na App Store. Para instalar no seu iPhone, com o Xcode:

1. Rode `npm install` e `npm run ios`. Repita o segundo sempre que mudar algo em `src/`.
2. Abra `ios/CeuEMar.xcodeproj`. Nos alvos **CeuEMar** e **CeuEMarWidget**, em *Signing & Capabilities*, escolha o seu time.
3. Se o Xcode recusar o identificador, troque `io.github.saulofilho.ceuemar` por um seu nos dois alvos, e o grupo também em `ios/Config/CeuEMar.entitlements` e `ios/Shared/Store.swift`.
4. Conecte o iPhone e aperte ▶. Depois, segure o ícone do app e escolha um tamanho de widget.

<details>
<summary><b>Onde mexer no código</b></summary>

| Arquivo | O que tem |
|---|---|
| `src/scene.ts` | Paletas, luz, água, clima e pontilhado |
| `src/places.ts` | Que cena cada lugar mostra |
| `src/cities.ts`, `src/capitals.ts` | As capitais e Tóquio |
| `src/states.ts` | Os 26 estados |
| `src/countries.ts` | Os países e as regiões |
| `src/parts.ts` | Peças comuns: igreja, coqueiro, ponte, pirâmide |
| `src/praia.ts` | As doze praias |
| `src/praia-objetos.ts` | Gente, canoas, bangalô, carro e prédios das praias |
| `src/WeatherView.tsx`, `src/TideView.tsx` | As duas abas |
| `src/DayCurve.tsx`, `src/DayStrip.tsx` | A curva do dia e a faixa de dias |
| `src/openMeteo.ts`, `src/tide.ts` | Previsão, busca de cidade e maré |
| `src/saved.ts` | As últimas respostas, para o uso sem internet |
| `src/sw.js`, `src/Install.tsx`, `public/manifest.webmanifest` | O app instalável |

</details>

<details>
<summary><b>Gerar as imagens</b></summary>

```bash
# as imagens deste README (precisa do Chrome, do ffmpeg e de internet)
npm run build && node scripts/readme.ts

# a imagem de compartilhar e os ícones
node scripts/share.ts
node scripts/icon.ts

# várias cenas numa folha: clima:hora:cena (estados são uf-xx; países, pais-xx)
node scripts/sheet.ts sheet.png clear:7:rio,storm:16:uf-mg,clear:21:pais-fr
# o mesmo em tela inteira: colunas, largura e altura em células
node scripts/sheet.ts sheet.png clear:18.8:rio 1 427 267

# as praias: praia:hora:nível da maré, de 0 a 1
node scripts/praias.ts praias.png coqueiros:18.5:0.4,costao:12:0.8
```

</details>

<details>
<summary><b>Como os dados são tratados</b></summary>

- **Ícone do dia:** resume das 7h às 19h, não o dia inteiro.
- **Vento:** com céu aberto e 35 km/h ou mais, aparece "Ventania".
- **Altura da maré:** é medida acima da mais baixa dos 9 dias, não do zero das cartas náuticas.
- **Horário da maré:** o nível do mar do Open-Meteo é corrigido em 30 minutos, porque o modelo carimba cada média no começo da hora.
- **Lugar sem mar:** mostra o porto mais próximo da lista.

</details>

## Créditos

- **Dados:** [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
- **Código de origem:** derivado do [Pixel weather](https://chatcn.dev/docs/components/pixel-weather), do chatcn, de @AadiChowdhury7. A licença dele **não é open source**: leia o [NOTICE.md](NOTICE.md) antes de reutilizar.
- **Ideia da aba Maré:** [tabua-mare](https://github.com/saulofilho/tabua-mare).
