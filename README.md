# CLIMAX

A previsão do tempo em pixel art. Arraste pelas horas: a luz, o céu, o clima e as cores acompanham o dia.

**Ver no navegador:** https://saulofilho.github.io/CLIMAX/

![Nove cidades em horas e climas diferentes](docs/cidades.png)

- **Previsão real** de qualquer cidade, pelo [Open-Meteo](https://open-meteo.com/), sem chave.
- **Cenas próprias** para São Paulo, Rio de Janeiro, Brasília, Salvador, Recife, Belo Horizonte, Porto Alegre, Curitiba e Tóquio. O resto do mundo mostra a montanha.
- **Tela inteira:** a cena se abre para os lados e para cima, do celular em pé ao monitor largo, e a curva da temperatura fica embaixo.
- **Tudo é código:** um canvas 2D, dez tintas e um dithering ordenado 8×8. Não há imagens.

## Maré

A aba **Maré** ([/#mare](https://saulofilho.github.io/CLIMAX/#mare)) ocupa a tela inteira com quatro praias desenhadas por código, em cores cheias: coqueiros, mar aberto, costão e vista do alto. O mar sobe e desce com a maré, cobre as pedras e molha a areia, e a luz e o tempo são os do lugar. As praias são inventadas, não são retratos das cidades. Embaixo fica a curva do dia, que se arrasta; a tábua de 7 dias abre num botão. Os horários vêm do nível do mar do Open-Meteo, corrigidos em 30 min porque o modelo carimba cada média no começo da hora. **Não serve para navegar.** A ideia da aba veio do [tabua-mare](https://github.com/saulofilho/tabua-mare).

Para ver as praias sem abrir o site: `node scripts/praias.ts praias.png coqueiros:18.5:0.4,costao:12:0.8`.

O ícone (`public/icon.png`) sai de `node scripts/icon.ts`.

## Rodar

```bash
npm install
npm run dev
```

Abre em http://localhost:9603.

## Onde mexer

- `src/cities.ts`: as cenas de cada cidade.
- `src/scene.ts`: paletas, luz, água, clima e dithering.
- `src/WeatherView.tsx` e `src/TideView.tsx`: as duas abas. A curva do dia, comum a elas, está em `src/DayCurve.tsx`.
- `src/openMeteo.ts`: previsão e busca de cidade.

Para ver várias horas numa imagem só:

```bash
node scripts/sheet.ts sheet.png clear:7:rio,clear:18.8:rio,storm:16:rio
# em tela inteira: colunas, largura e altura em células
node scripts/sheet.ts sheet.png clear:18.8:rio 1 427 267
```

A imagem que aparece ao compartilhar o link (`public/share.png`) sai de `node scripts/share.ts`.

## Origem

Derivado do componente [Pixel weather](https://chatcn.dev/docs/components/pixel-weather), do chatcn, de @AadiChowdhury7. A licença dele não é open source: leia o [NOTICE.md](NOTICE.md) antes de reutilizar o código. Dados do tempo por Open-Meteo.com (CC BY 4.0).
