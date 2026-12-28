# CÉU E MAR

A previsão do tempo em pixel art. Arraste pelas horas: a luz, o céu, o clima e as cores acompanham o dia.

**Ver no navegador:** https://saulofilho.github.io/CLIMAX/ (CLIMAX era o nome antigo; o endereço ficou)

![Capitais, estados e países em horas e climas diferentes](docs/cidades.png)

- **Previsão real** de qualquer cidade, pelo [Open-Meteo](https://open-meteo.com/), sem chave.
- **Uma cena para cada lugar**, 114 ao todo:
  - as 27 capitais brasileiras e Tóquio têm a sua;
  - as outras cidades do Brasil mostram a cena do estado: Campinas mostra o interior paulista, Ouro Preto as igrejas de Minas;
  - as cidades de fora mostram o país. São 46 países com cena própria; os demais dividem 14 cenas de região, como savana, Alpes e Caribe.
- As cenas são composições: os marcos aparecem juntos, não na posição real.
- **Tela inteira:** a cena se abre para os lados e para cima, do celular em pé ao monitor largo, e a curva da temperatura fica embaixo.
- **Tudo é código:** um canvas 2D, dez tintas e um dithering ordenado 8×8. Não há imagens.

## Maré

A aba **Maré** ([/#mare](https://saulofilho.github.io/CLIMAX/#mare)) ocupa a tela inteira com quatro praias desenhadas por código, em cores cheias: coqueiros, mar aberto, costão e vista do alto. O mar sobe e desce com a maré, cobre as pedras e molha a areia, e a luz e o tempo são os do lugar. As praias são inventadas, não são retratos das cidades. Embaixo fica a curva do dia, que se arrasta; acima dela, a faixa mostra a maré de 9 dias como uma onda só, e tocar num dia leva a praia até ele. A tábua com os horários abre num botão. Os horários vêm do nível do mar do Open-Meteo, corrigidos em 30 min porque o modelo carimba cada média no começo da hora. **Não serve para navegar.** A ideia da aba veio do [tabua-mare](https://github.com/saulofilho/tabua-mare).

Para ver as praias sem abrir o site: `node scripts/praias.ts praias.png coqueiros:18.5:0.4,costao:12:0.8`.

Os ícones (`public/icon.png` e `public/coqueiro-*.png`) saem de `node scripts/icon.ts`.

## Vários dias

As duas abas têm uma faixa de dias acima da curva: 10 no Tempo, com ícone, chance de chuva, máxima e mínima, e 9 na Maré, até onde vai o modelo do mar. O dia escolhido vale nas duas. O ícone resume das 7h às 19h, não o dia inteiro.

## No celular

O CÉU E MAR se instala como app, sem loja: no Android e no computador, pelo botão **Instalar**; no iPhone, em Compartilhar → Adicionar à Tela de Início. Instalado, ele abre sem internet e mostra os últimos dados baixados, dizendo de quando são. A previsão guardada vale até o dia seguinte; a maré, só no mesmo dia.

O modo sem internet só existe no site compilado (`npm run build`), não em `npm run dev`.

## Rodar

```bash
npm install
npm run dev
```

Abre em http://localhost:9603.

## Onde mexer

- `src/places.ts`: que cena cada lugar mostra.
- `src/cities.ts` e `src/capitals.ts`: as capitais e Tóquio.
- `src/states.ts`: os 26 estados.
- `src/countries.ts`: os países e as regiões que cobrem os demais.
- `src/parts.ts`: as peças comuns, como igreja, coqueiro, ponte e pirâmide.
- `src/scene.ts`: paletas, luz, água, clima e dithering.
- `src/WeatherView.tsx` e `src/TideView.tsx`: as duas abas. A curva do dia, comum a elas, está em `src/DayCurve.tsx`.
- `src/DayStrip.tsx`: a faixa de dias e os ícones.
- `src/openMeteo.ts`: previsão e busca de cidade. `src/saved.ts` guarda as últimas respostas.
- `src/sw.js`, `src/Install.tsx` e `public/manifest.webmanifest`: o app instalável.

Para ver várias horas numa imagem só:

```bash
node scripts/sheet.ts sheet.png clear:7:rio,clear:18.8:rio,storm:16:rio
# estados são uf-xx e países pais-xx
node scripts/sheet.ts sheet.png clear:18.3:uf-mg,clear:21:pais-fr
# em tela inteira: colunas, largura e altura em células
node scripts/sheet.ts sheet.png clear:18.8:rio 1 427 267
```

A imagem que aparece ao compartilhar o link (`public/share.png`) sai de `node scripts/share.ts`.

## Origem

Derivado do componente [Pixel weather](https://chatcn.dev/docs/components/pixel-weather), do chatcn, de @AadiChowdhury7. A licença dele não é open source: leia o [NOTICE.md](NOTICE.md) antes de reutilizar o código. Dados do tempo por Open-Meteo.com (CC BY 4.0).
