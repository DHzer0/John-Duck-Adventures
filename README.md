# 🦆 John Duck Adventures

Jogo de plataforma 2D em pixel art feito para rodar direto no navegador. Você controla **John**, um pato-real que se perdeu do bando e precisa atravessar a floresta, o pântano e os penhascos para reencontrá-los.

> Projeto de curso — Etapa 8 · **Design e Desenvolvimento de Jogos** · **UFOP**
> Autor: **Dhaniel Henrique Ferreira Soares**

🎮 **[Jogue agora no navegador](https://dhzer0.github.io/John-Duck-Adventures/)**

![Tela inicial](docs/tela-inicial.png)

## 🎥 Vídeo de gameplay

▶️ **[Assistir no YouTube](https://youtu.be/-m7RLToi61M)**

## 📖 Sobre o jogo

A fase tem três trechos, todos com uma mecânica própria:

| Trecho | O que acontece |
|---|---|
| 🌲 **Floresta** | Corra, suba rampas e pule os buracos. Segurando o pulo no ar, John **plana**, mas a estamina é limitada. |
| 🌊 **Pântano** | John nada em qualquer direção. Mergulhar gasta **fôlego**: as bolhas de ar recarregam, e subir à superfície também. Há uma zona de **correnteza** que empurra para a direita. |
| ⛰️ **Penhascos** | Um abismo enorme separa John do bando. As **correntes de ar** o levantam e recarregam a estamina, então é só ir de uma a outra, com uma ilha no meio para respirar. |

Cair no abismo ou ficar sem fôlego leva John de volta ao último **checkpoint** (o início do pântano, o início dos penhascos e a ilha). Ficar sem estamina não mata, só atrapalha. Com três falhas é fim de jogo: aperte `R` para tentar de novo. Ao chegar no bando, uma tela final mostra o tempo e quantas vezes você caiu ou esgotou o fôlego e a estamina.

![Gameplay](docs/gameplay.png)

## 🎮 Controles

| Tecla | Ação |
|---|---|
| `←` `→` ou `A` `D` | Andar / nadar |
| `Espaço`, `↑` ou `W` | Pular (**segure no ar** para planar) |
| `↓` ou `S` | Mergulhar (na água) |
| `P` | Pausar / continuar |
| `R` | Reiniciar a fase |

O jogo também pausa sozinho se a janela perder o foco. A música começa na primeira tecla que você apertar.

## 💻 Instalação e como jogar

O jogo é feito só com HTML, CSS e JavaScript puro. **Não precisa instalar nada, nem compilar.**

### Requisitos

- Um navegador atual: Google Chrome, Microsoft Edge, Firefox ou Safari.
- Conexão com a internet apenas para carregar as fontes pixeladas (Google Fonts). Sem internet o jogo funciona normalmente, só com uma fonte padrão no lugar.
- Teclado (o jogo não tem controles de toque).

### Opção 1 — Jogar online (mais simples)

Abra **<https://dhzer0.github.io/John-Duck-Adventures/>** no navegador, aperte uma tecla e jogue. Não precisa baixar nada.

### Opção 2 — Baixar e abrir

1. Nesta página do GitHub, clique em **Code ▸ Download ZIP**.
2. Extraia o arquivo `.zip` em qualquer pasta.
3. Dê dois cliques em **`index.html`**. O jogo abre no navegador.

### Opção 3 — Clonar com Git

```bash
git clone https://github.com/DHzer0/John-Duck-Adventures.git
cd John-Duck-Adventures
```

Depois abra o arquivo `index.html` no navegador.

### Opção 4 — Servidor local (opcional)

Se preferir rodar por um servidor local, execute na pasta do projeto:

```bash
# Python 3
python3 -m http.server 8000
```

Depois acesse <http://localhost:8000> no navegador.

## 🗂️ Estrutura do projeto

```
John-Duck-Adventures/
├── index.html     # página e canvas do jogo
├── estilo.css     # estilo da página (tema claro/escuro)
├── jogo.js        # toda a lógica: física, desenho, interface e música
├── docs/          # imagens usadas neste README
├── gameplay/      # vídeo de gameplay
└── README.md
```

## 🛠️ Tecnologias

- **HTML5 Canvas** para desenhar tudo, em resolução 480×270 e escala inteira para o pixel não borrar.
- **JavaScript** puro, sem bibliotecas nem frameworks.
- **Web Audio API**: a música é gerada por código (ondas quadradas e triangulares), então o jogo não usa arquivos de áudio.
- **Google Fonts**: *Press Start 2P* e *Pixelify Sans*.

Os valores de física (velocidade, pulo, gravidade, fôlego, estamina etc.) ficam no objeto `CFG` no começo de `jogo.js`, para facilitar testes e ajustes de dificuldade.

## 🏁 Telas

| Início | Final |
|---|---|
| ![Início](docs/tela-inicial.png) | ![Final](docs/tela-final.png) |

## 👤 Autor

**Dhaniel Henrique Ferreira Soares** — [github.com/DHzer0](https://github.com/DHzer0)