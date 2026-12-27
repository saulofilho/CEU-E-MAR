# CLIMAX

A previsão do tempo em pixel art. Arraste pelas horas: a luz, o céu, o clima e as cores acompanham o dia.

**Ver no navegador:** https://saulofilho.github.io/CLIMAX/

![Nove cidades em horas e climas diferentes](docs/cidades.png)

- **Previsão real** de qualquer cidade, pelo [Open-Meteo](https://open-meteo.com/), sem chave.
- **Cenas próprias** para São Paulo, Rio de Janeiro, Brasília, Salvador, Recife, Belo Horizonte, Porto Alegre, Curitiba e Tóquio. O resto do mundo mostra a montanha.
- **Tudo é código:** um canvas 2D, dez tintas e um dithering ordenado 8×8. Não há imagens.

## Rodar

```bash
npm install
npm run dev
```

Abre em http://localhost:9603.

## Onde mexer

- `src/cities.ts`: as cenas de cada cidade.
- `src/scene.ts`: paletas, luz, água, clima e dithering.
- `src/openMeteo.ts`: previsão e busca de cidade.

Para ver várias horas numa imagem só:

```bash
node scripts/sheet.ts sheet.png clear:7:rio,clear:18.8:rio,storm:16:rio
```

A imagem que aparece ao compartilhar o link (`public/share.png`) sai de `node scripts/share.ts`.

## Origem

Derivado do componente [Pixel weather](https://chatcn.dev/docs/components/pixel-weather), do chatcn, de @AadiChowdhury7. A licença dele não é open source: leia o [NOTICE.md](NOTICE.md) antes de reutilizar o código. Dados do tempo por Open-Meteo.com (CC BY 4.0).
