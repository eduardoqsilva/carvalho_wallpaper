# Colina Ventosa — Carvalho

Wallpaper interativo em estilo anime de uma colina ventosa com um velho carvalho, pinheiros, flores, relógio com clima e ciclo solar em tempo real.

> [!IMPORTANT]
> **Feito especificamente para o Wallpaper Engine usando WebGPU**
>
> 🔗 **Item oficial na Oficina Steam (Wallpaper Engine):**
> **[https://steamcommunity.com/sharedfiles/filedetails/?id=3855929718](https://steamcommunity.com/sharedfiles/filedetails/?id=3855929718)**

---

## Inspiração

Este projeto foi inspirado no canal **[@codeframes](https://youtube.com/@codeframes?si=hrWEeOPeywfbDJfw)**, que deu a ideia de transformar essa cena em um wallpaper interativo:

- **Canal:** [https://youtube.com/@codeframes?si=hrWEeOPeywfbDJfw](https://youtube.com/@codeframes?si=hrWEeOPeywfbDJfw)
- **Vídeo específico:** [https://youtu.be/UmZYL8eV9WA](https://youtu.be/UmZYL8eV9WA)

---

## Requisitos importantes

- **Wallpaper Engine** (wallpaper do tipo **Web** — configurado via `project.json` e `index.html`).
- **Suporte a WebGPU:** toda a renderização da cena (`1920×1080`) é feita via **WebGPU** (`navigator.gpu`). Certifique-se de que o Wallpaper Engine e os drivers da sua placa de vídeo estejam atualizados e com suporte a WebGPU habilitado.
- **Conexão com a internet (opcional):** necessária apenas se você usar o modo de **Clima em Tempo Real** (via Open-Meteo). Nos modos offline (`Automático`, `Céu Limpo`, `Neblina`, `Chuva`, `Tempestade` ou `Neve`), o wallpaper funciona sem rede.

---

## Como usar no Wallpaper Engine

### Opção 1 — Pela Oficina Steam (recomendado)

1. Acesse o item do projeto na Oficina Steam:
   👉 **[https://steamcommunity.com/sharedfiles/filedetails/?id=3855929718](https://steamcommunity.com/sharedfiles/filedetails/?id=3855929718)**
2. Clique em **Inscrever-se** (*Subscribe*).
3. Abra o **Wallpaper Engine**, selecione **Colina Ventosa — Carvalho** e ajuste as opções na barra lateral direita.

### Opção 2 — Importando este repositório localmente no Wallpaper Engine

1. Baixe ou clone este repositório.
2. Caso tenha editado arquivos em `src/`, gere o bundle antes (veja a seção de desenvolvimento abaixo) para atualizar o `bundle.js`.
3. No **Wallpaper Engine**, clique em **Abrir Wallpaper** → **Abrir de um arquivo** (*Open Offline / Open from File*) e selecione o arquivo `index.html` na raiz do projeto (ou gere e use `dist/index.html` com `npm run build:single`).
4. O Wallpaper Engine carregará automaticamente as configurações definidas em `project.json`.

---

## Opções personalizáveis no Wallpaper Engine

Todas as propriedades configuráveis em `project.json` aparecem diretamente na interface do Wallpaper Engine:

- **Clima (`weathersource`):**
  - **Tempo Real (Open-Meteo):** busca clima atual e temperatura sem necessidade de API key, com cache local de 30 minutos (`localStorage`). Você pode informar uma **Cidade** (`city`) ou deixar em branco para usar **Latitude** e **Longitude**.
  - **Automático (`auto`)** ou modos fixos: **Céu Limpo**, **Neblina**, **Chuva**, **Tempestade com Raios** e **Neve**.
- **Estações do Ano (`season`) e Datas Comemorativas (`holidays`):**
  - **Automática:** adapta a cena conforme a data do sistema e o hemisfério (definido pela latitude), além de ativar eventos especiais automaticamente:
    - **Halloween** (`15/10` a `02/11`): abóboras e morcegos.
    - **Natal** (`01/12` a `25/12`): neve, luzes natalinas e trenó do Papai Noel.
    - **Réveillon / Ano Novo** (`31/12` e `01/01`): fogos de artifício e luzes festivas.
  - Também permite fixar manualmente: `Verão`, `Outono`, `Inverno (Neve)`, `Halloween`, `Natal` ou `Réveillon`.
- **Vegetação e Flores:**
  - **Quantidade de Árvores (`treedensity`):** `25%` a `200%`.
  - **Quantidade de Arbustos (`shrubdensity`):** `0%` a `250%`.
  - **Cores das Flores (`flowercolors`):** automática por estação, presets (`sakura`, `lavender`, `blue`, `red`, `yellow`, `white`, `wildflower`) ou até 3 cores personalizadas.
- **Iluminação, Horário e Efeitos:**
  - **Horário em Tempo Real (`realtime`):** calcula a posição do sol e da lua pela data, hora e latitude; quando desativado, permite escolher períodos fixos (`Amanhecer`, `Manhã`, `Meio-dia`, `Golden Hour`, `Pôr do Sol`, `Crepúsculo`, `Noite`) ou uma hora específica (`0`–`24`).
  - **Neblina Manual (`fogoverride` / `fogamount`)**, **Vagalumes à Noite**, **Meteoros à Noite**, **Brilho / Bloom** (`0%`–`40%`).
  - **Movimento de Câmera**, **Parallax com o Mouse** e **Pássaros, Borboletas e Sementes (`wildlife`)**.
- **Relógio e Clima (`showclock`):**
  - Posição em 9 pontos da tela, escala (`60%`–`160%`), deslocamento X/Y, formato 24h/12h, idioma (`pt-BR`, `auto`, `en`, `es`, `fr`, `de`, `it`, `ja`, `ko`, `zh-CN`, `zh-TW`, `ru`) e unidade de temperatura (`°C` ou `°F`).
- **HUD de Diagnóstico (`showhud`):** exibe FPS, hora simulada, elevação solar, estação, clima, vento e neblina.

---

## Desenvolvimento e execução no navegador

Para testar ou modificar o código-fonte TypeScript localmente (requer **Node.js** e um navegador compatível com **WebGPU**, como Chrome ou Edge atualizados):

```bash
# 1. Instalar dependências
npm install

# 2. Gerar bundle.js (usado por index.html)
npm run build
```

Outros scripts disponíveis em `package.json`:

- `npm run watch`: recompila `bundle.js` automaticamente ao salvar alterações em `src/`.
- `npm run preview`: inicia um servidor HTTP local em `http://127.0.0.1:4173/preview.html` com painel lateral contendo todos os controles do Wallpaper Engine (`project.json`, limite de FPS e pausa). Use `npm run preview -- --open` para abrir automaticamente no navegador.
- `npm run build:single`: gera um arquivo único minificado em `dist/index.html` (via `scripts/build-single.mjs`).
- `npm run build:preview`: gera um arquivo único de testes em `dist/preview.html` com todos os controles na lateral embutidos (funciona até mesmo offline ou via `file://`).

Para visualizar no navegador, você pode usar `npm run preview` (recomendado) ou servir a pasta raiz via servidor HTTP local e acessar `/preview.html` (painel completo na lateral) ou `/index.html` (wallpaper puro):

```bash
npm run preview
# ou: npx serve .
```

### Como funciona o `preview.html` (sem duplicar código)

- **Via servidor HTTP (`npm run preview` / `npx serve .`):** o `preview.html` renderiza o próprio `index.html` dentro de um `<iframe>`, lê `project.json` dinamicamente e exibe todos os controles na barra lateral (incluindo limite de FPS, pausa e filtro/recolhimento com `Alt+H`). Todas as alterações são enviadas para dentro do `<iframe>` via `wallpaperPropertyListener`, idêntico ao Wallpaper Engine.
- **Atualizações automáticas:** modificações em `src/` (compiladas para `bundle.js` via `npm run build` ou `npm run watch`) e em `project.json` refletem automaticamente no `preview.html` ao recarregar o navegador, mantendo `index.html` limpo para produção.
- **Via `file://` ou `dist/preview.html`:** quando aberto diretamente pelo disco (`file://`) ou como arquivo único (`npm run build:preview`), o `preview.html` alterna automaticamente para montagem direta na página com `bundle.js` e o fallback embutido de `project.json`, contornando restrições de `fetch`/`<iframe>` do protocolo `file://`.

### Atalhos de teclado (teste no navegador)

- **Estações:** `1` Verão · `2` Outono · `3` Inverno · `4` Natal · `5` Halloween · `6` Réveillon · `0` Automática
- **Clima:** `o` Tempo Real (Open-Meteo) · `a` Automático · `c` Céu Limpo · `f` Neblina · `r` Chuva · `t` Tempestade · `n` Neve
- **Iluminação:** `g` alterna o modo *Golden Hour*

### Parâmetros de URL úteis para testes

Você também pode testar combinações diretamente pela query string da URL no navegador:

- `?weather=api|auto|clear|fog|rain|storm|snow`
- `?season=auto|summer|autumn|winter|christmas|halloween|newyear`
- `?phase=dawn|morning|noon|golden|sunset|dusk|night` ou `?hour=17.5` ou `?cycle=120`
- `?date=2026-12-24`
- `?city=Sao+Paulo` ou `?lat=-23.55&lon=-46.63`
- `?trees=100&shrubs=100`
- `?debug=1` (exibe o HUD de diagnóstico) e `?clock=0` (oculta o relógio)

---

## Estrutura do projeto

- `index.html` — Página principal carregada pelo Wallpaper Engine.
- `preview.html` — Página especial para testes locais no navegador com barra lateral interativa de todos os controles do Wallpaper Engine.
- `project.json` — Metadados e painel de propriedades do Wallpaper Engine.
- `bundle.js` — Bundle JavaScript gerado a partir de `src/main.ts`.
- `src/main.ts` — Inicialização, loop de animação e listener `wallpaperPropertyListener`.
- `src/gpu/renderer.ts` — Engine de renderização em **WebGPU** (sprites, grama instanciada, sombras, pós-processamento/bloom e partículas).
- `src/anime/` — Geração procedural de árvores, nuvens, colinas, vento, clima, céu solar e integração Open-Meteo.
- `src/ui/clock.ts` — Widget de relógio, data e temperatura.
- `scripts/build-single.mjs` — Script para gerar `dist/index.html` autocontido.
- `scripts/build-preview.mjs` — Script para gerar `dist/preview.html` autocontido com os controles na lateral.
- `scripts/preview-server.mjs` — Servidor HTTP local para testar `preview.html` e `index.html` no navegador.

---

## Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
