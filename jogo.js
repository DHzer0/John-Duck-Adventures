// John Duck Adventures

// --- valores para testar e ajustar ---
const CFG = {
  run: 100,            // velocidade de corrida
  accel: 700,          // aceleração no chão
  fric: 500,           // freio quando solta a tecla
  jump: 400,           // força do pulo
  grav: 900,           // gravidade
  breathSec: 12,       // segundos de fôlego embaixo d'água
  breathRegen: 100,    // recarga do fôlego na superfície
  bubbleRegen: 180,    // recarga do fôlego nas bolhas
  stamSec: 4,          // segundos de planeio
  stamRegen: 40,       // recarga da estamina no chão
  glideFall: 40,       // velocidade de queda planando
  glideMax: 140,       // velocidade lateral planando
  softFall: 90,        // queda suave quando a estamina acaba
  swim: 500,           // força de nado
  current: 140,        // força da correnteza
  updraft: 700,        // força da corrente de ar
  updraftMax: 120,     // velocidade máxima de subida
  updraftRegen: 160    // recarga da estamina dentro da corrente
};

// --- fase ---
const SURF = 170;                // altura da superfície da água
const POOL = [1600, 2600];       // onde começa e termina o pântano
const END = 4600;                // onde está o bando
const UPW = 70;                  // largura das correntes de ar

// relevo: cada par é [x, altura do chão]
const PTS = [
  [0, 200], [800, 200], [960, 140], [961, 250], [1000, 250], [1200, 150],
  [1600, 150], [1601, 300], [2599, 300], [2600, 120], [3000, 120],
  [3001, 500], [4399, 500], [4400, 140], [4800, 140]
];
const UPS = [3150, 3470, 3790, 4110];    // x de cada corrente de ar
const CUR = [1800, 2250];                // zona de correnteza
const BUB = [[1720, 250], [1900, 262], [2080, 238], [2260, 258], [2440, 246]];   // bolhas

// cores
const PAL = {
  sky: '#6EB5E8', mus: '#1F5A2E', leaf: '#6CC24A', dirt: '#6B4A2E',
  dist: '#5E86B4', deep: '#1F4E5F', wind: '#BFE9FF', gold: '#FEB915'
};

// --- tela ---
const tela = document.getElementById('c');
const ctx = tela.getContext('2d');
let zoom = 1;

// deixa a tela em escala inteira para o pixel não borrar
function fit() {
  const escala = Math.max(1, Math.min(
    Math.floor((innerWidth - 30) / 480),
    Math.floor((innerHeight - 90) / 270)
  ));
  zoom = escala * (window.devicePixelRatio || 1);
  tela.width = Math.round(480 * zoom);
  tela.height = Math.round(270 * zoom);
  tela.style.width = 480 * escala + 'px';
  tela.style.height = 270 * escala + 'px';
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', fit);
fit();

// --- funções de apoio ---
// altura do chão em um x, olhando os pontos de PTS
function alturaChao(x) {
  for (let i = 1; i < PTS.length; i++) {
    const a = PTS[i - 1];
    const b = PTS[i];
    if (x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }
  return 140;
}

// inclinação do chão (negativo = subida)
function inclinacao(x) {
  const valor = (alturaChao(x + 3) - alturaChao(x - 3)) / 6;
  return limitar(valor, -0.6, 0.6);
}

function limitar(v, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, v));
}

// --- variáveis do jogo ---
let pato, estado, stats, checkpoint, camX, camY;
let tick = 0;          // tempo, usado nas animações
let pulou = false;     // apertou pulo neste quadro
let festa = 0;         // tempo desde que o John chegou no bando
const teclas = {};

const JUMP = ['Space', 'ArrowUp', 'KeyW'];
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const DOWN = ['ArrowDown', 'KeyS'];

function algumaTecla(lista) {
  return lista.some(t => teclas[t]);
}

function reset() {
  pato = {
    x: 60, y: 200, vx: 0, vy: 0, face: 1,
    ground: true, coy: 0,
    breath: 100, stam: 100,
    glide: false, dive: 0, forced: 0,
    water: false, stamEmpty: false
  };
  checkpoint = 60;
  camX = 0;
  camY = 0;
  festa = 0;
  stats = { t: 0, falls: 0, breath: 0, stam: 0 };
  estado = 'title';
}
reset();

// --- música ---
// Gerada aqui mesmo, não precisa de arquivo de som.
const musica = { ctx: null, mestre: null, volume: 0.07, passo: 0, proximo: 0 };

const PASSO = 0.2;   // duração de cada nota, em segundos

const NOTAS = { G4: 392, A4: 440, C5: 523, D5: 587, E5: 659, G5: 784 };

// melodia: 0 = silêncio
const MELODIA = [
  'E5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 0,
  'G4', 'A4', 'C5', 'D5', 'E5', 0, 'D5', 0,
  'C5', 'D5', 'E5', 'G5', 'E5', 'D5', 'C5', 0,
  'A4', 'C5', 'D5', 'C5', 'A4', 'G4', 0, 0
];

// baixo: uma nota a cada 4 passos
const BAIXO = [131, 131, 110, 110, 87, 87, 98, 98];

function tocarNota(freq, inicio, duracao, tipo, volume) {
  const osc = musica.ctx.createOscillator();
  const ganho = musica.ctx.createGain();
  osc.type = tipo;
  osc.frequency.value = freq;
  ganho.gain.setValueAtTime(volume, inicio);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  osc.connect(ganho);
  ganho.connect(musica.mestre);
  osc.start(inicio);
  osc.stop(inicio + duracao);
}

// agenda as próximas notas um pouco antes de tocarem
function agendarMusica() {
  while (musica.proximo < musica.ctx.currentTime + 0.3) {
    const nota = MELODIA[musica.passo % MELODIA.length];
    if (nota) tocarNota(NOTAS[nota], musica.proximo, PASSO * 0.9, 'square', 0.5);
    if (musica.passo % 4 === 0) {
      const baixo = BAIXO[(musica.passo / 4) % BAIXO.length];
      tocarNota(baixo, musica.proximo, PASSO * 3.6, 'triangle', 0.9);
    }
    musica.passo++;
    musica.proximo += PASSO;
  }
}

function iniciarMusica() {
  if (musica.ctx) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  musica.ctx = new AudioCtx();
  musica.mestre = musica.ctx.createGain();
  musica.mestre.gain.value = musica.volume;
  musica.mestre.connect(musica.ctx.destination);
  musica.proximo = musica.ctx.currentTime + 0.1;
  setInterval(agendarMusica, 100);
}

// --- teclado ---
addEventListener('keydown', e => {
  const teclasDoJogo = [...JUMP, ...LEFT, ...RIGHT, ...DOWN];
  if (teclasDoJogo.includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  teclas[e.code] = true;
  iniciarMusica();

  if (e.code === 'KeyR') {
    reset();
    estado = 'play';
    stats.start = performance.now();
    return;
  }
  if (estado === 'title') {
    estado = 'play';
    stats.start = performance.now();
    return;
  }
  if (e.code === 'KeyP') {
    if (estado === 'play') estado = 'pause';
    else if (estado === 'pause') estado = 'play';
  }
  if (JUMP.includes(e.code)) pulou = true;
});

addEventListener('keyup', e => { teclas[e.code] = false; });

// pausa sozinho se a janela perder o foco
addEventListener('blur', () => {
  if (estado === 'play') estado = 'pause';
  if (musica.ctx) musica.ctx.suspend();
});
addEventListener('focus', () => {
  if (musica.ctx) musica.ctx.resume();
});

// --- movimento ---
function update(dt) {
  const esquerda = algumaTecla(LEFT);
  const direita = algumaTecla(RIGHT);
  const baixo = algumaTecla(DOWN);
  const segurandoPulo = algumaTecla(JUMP);
  const dir = (direita ? 1 : 0) - (esquerda ? 1 : 0);

  const noPantano = pato.x > POOL[0] && pato.x < POOL[1];
  const centroY = pato.y - 8;
  pato.water = noPantano && centroY > SURF;
  if (dir) pato.face = dir;
  pato.glide = false;

  if (pato.water) {
    // na água: nada em qualquer direção e gasta fôlego
    pato.ground = false;
    pato.dive = Math.max(pato.dive, pato.vy);   // guarda a velocidade do mergulho

    const naCorrenteza = pato.x > CUR[0] && pato.x < CUR[1];
    const empurrao = naCorrenteza ? CFG.current : 0;
    pato.vx += (dir * CFG.swim + empurrao) * dt;
    pato.vy += (((baixo ? 1 : 0) - (segurandoPulo ? 1 : 0)) * CFG.swim - 30) * dt;
    pato.vx -= pato.vx * 2.5 * dt;   // resistência da água
    pato.vy -= pato.vy * 2.5 * dt;

    // fôlego: gasta fundo, recupera na superfície
    if (centroY > SURF + 8) {
      pato.breath -= 100 / CFG.breathSec * dt;
    } else {
      pato.breath = Math.min(100, pato.breath + CFG.breathRegen * dt);
    }
    // bolhas recarregam o fôlego
    for (const b of BUB) {
      if (Math.hypot(pato.x - b[0], centroY - b[1]) < 18) {
        pato.breath = Math.min(100, pato.breath + CFG.bubbleRegen * dt);
      }
    }
    // sem fôlego: sobe à superfície e perde velocidade, mas não morre
    if (pato.breath <= 0) {
      pato.breath = 35;
      pato.vy = -200;
      pato.vx *= 0.4;
      pato.forced = 1;
      stats.breath++;
    }
    if (pato.forced > 0) {
      pato.forced -= dt;
      pato.vy = Math.min(pato.vy, -120);
    }
    // impulso ao sair da água: quanto mais fundo mergulhou, mais alto sobe
    if (pulou && centroY < SURF + 14) {
      pato.vy = -Math.min(520, 260 + 0.5 * Math.max(0, pato.dive));
      pato.dive = 0;
    }

  } else if (pato.ground) {
    // no chão: corre, sobe e desce rampas
    pato.dive = 0;
    const s = inclinacao(pato.x);
    const velMax = CFG.run * (s < 0 ? 1 + s * 0.9 : 1);   // subida deixa mais lento

    if (dir) {
      if (Math.sign(pato.vx) !== dir || Math.abs(pato.vx) < velMax) {
        pato.vx += dir * CFG.accel * dt;
      }
      // se passou da velocidade máxima (rampa), vai freando devagar
      if (Math.sign(pato.vx) === dir && Math.abs(pato.vx) > velMax) {
        pato.vx -= dir * Math.min(Math.abs(pato.vx) - velMax, 120 * dt);
      }
    } else {
      pato.vx -= Math.sign(pato.vx) * Math.min(Math.abs(pato.vx), CFG.fric * dt);
    }
    pato.vx += s * 400 * dt;   // descida acelera, subida segura

    pato.stam = Math.min(100, pato.stam + CFG.stamRegen * dt);
    pato.stamEmpty = false;
    pato.coy = 0.1;

  } else {
    // no ar: cai, pode planar e pegar corrente de ar
    pato.coy -= dt;
    pato.vy += CFG.grav * dt;

    const naCorrente = UPS.some(u => pato.x > u && pato.x < u + UPW) && centroY > 20 && centroY < 340;
    if (naCorrente) {
      pato.vy -= (CFG.grav + CFG.updraft) * dt;
      pato.vy = Math.max(pato.vy, -CFG.updraftMax);
    }

    // segurando o pulo enquanto cai: planeia
    if (segurandoPulo && pato.vy > 0) {
      if (pato.stam > 0) {
        pato.vy = Math.min(pato.vy, CFG.glideFall);
        pato.glide = true;
        if (!naCorrente) pato.stam -= 100 / CFG.stamSec * dt;
      } else {
        // sem estamina: desce devagar, sem punição
        pato.vy = Math.min(pato.vy, CFG.softFall);
        if (!pato.stamEmpty) {
          pato.stamEmpty = true;
          stats.stam++;
        }
      }
    }
    if (naCorrente) {
      pato.stam = Math.min(100, pato.stam + CFG.updraftRegen * dt);
    } else if (!pato.glide) {
      pato.stam = Math.min(100, pato.stam + CFG.stamRegen * 0.25 * dt);
    }
    pato.stam = Math.max(0, pato.stam);

    // controle lateral no ar
    const velMax = pato.glide ? CFG.glideMax : CFG.run;
    if (dir) {
      if (Math.sign(pato.vx) !== dir || Math.abs(pato.vx) < velMax) {
        pato.vx += dir * 350 * dt;
      }
      if (Math.sign(pato.vx) === dir && Math.abs(pato.vx) > velMax) {
        pato.vx -= dir * Math.min(Math.abs(pato.vx) - velMax, 60 * dt);
      }
    }
  }

  // pulo (aceita um pouquinho depois de sair do chão)
  if (pulou && !pato.water && pato.coy > 0) {
    pato.vy = -CFG.jump;
    pato.ground = false;
    pato.coy = 0;
  }
  pulou = false;

  // anda para o lado e para se bater na parede
  let proximoX = pato.x + pato.vx * dt;
  if (alturaChao(proximoX + Math.sign(pato.vx) * 6) < pato.y - 14) {
    pato.vx = 0;
    proximoX = pato.x;
  }
  pato.x = limitar(proximoX, 8, 4780);

  // sobe ou desce
  const chao = alturaChao(pato.x);
  if (pato.ground) {
    if (chao - pato.y > 8) {
      // saiu da borda: a rampa joga o pato para cima
      pato.ground = false;
      pato.vy = Math.min(0, inclinacao(pato.x) * pato.vx * 2.2);
    } else {
      pato.y = chao;
    }
  }
  if (!pato.ground) {
    const proximoY = pato.y + pato.vy * dt;
    if (proximoY >= chao && pato.vy >= 0 && pato.y <= chao + 14) {
      pato.y = chao;
      pato.vy = 0;
      pato.ground = true;
      pato.coy = 0.1;
    } else {
      pato.y = proximoY;
    }
    // fundo do pântano
    if (pato.water && pato.y >= 300) {
      pato.y = 300;
      pato.vy = 0;
    }
  }

  // caiu no abismo: volta para o último ponto salvo
  if (pato.y > 380) {
    stats.falls++;
    pato.x = checkpoint;
    pato.y = alturaChao(checkpoint);
    pato.vx = 0;
    pato.vy = 0;
    pato.ground = true;
    pato.stam = 100;
  }
  if (pato.x > 1450 && checkpoint < 1450) checkpoint = 1450;
  if (pato.x > 2700 && checkpoint < 2700) checkpoint = 2700;

  // chegou no bando: começa a comemoração
  if (estado === 'play' && pato.x >= END) {
    estado = 'chegada';
    festa = 0.01;
    stats.t = (performance.now() - stats.start) / 1000;
  }

  // câmera segue o pato
  camX += (limitar(pato.x - 190 + pato.vx * 0.25, 0, 4800 - 480) - camX) * Math.min(1, 6 * dt);
  camY += (limitar(pato.y - 170, 0, 130) - camY) * Math.min(1, 6 * dt);
}

// --- desenho dos patos ---
// retângulo do pato, virado para o lado em que ele olha
function duck(x, y) {
  const f = pato.face;
  const r = (dx, dy, w, h, cor) => {
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(f > 0 ? x + dx : x - dx - w), Math.round(y + dy), w, h);
  };
  const correndo = pato.ground && Math.abs(pato.vx) > 20;
  const passo = correndo ? Math.floor(tick * 10) % 2 : 0;
  const noAr = !pato.ground && !pato.water;

  // corpo
  r(-8, -14, 16, 12, '#000');
  r(-7, -13, 14, 10, '#A35B2A');

  // asa: bate no ar, fica dobrada no chão e na água
  if (noAr) {
    const batidas = pato.vy < 0 ? 14 : (pato.glide ? 5 : 10);   // batidas por segundo
    const fase = Math.floor(tick * batidas) % 4;
    const altura = [-15, -12, -9, -12][fase];
    r(-7, altura, 8, 4, '#BC7144');
  } else {
    r(-4, -11, 6, 5, '#BC7144');
  }

  // cabeça, colar e bico
  r(3, -22, 8, 9, '#000');
  r(4, -21, 6, 7, '#1AAF89');
  r(4, -15, 6, 1, '#EEE');
  r(7, -19, 2, 2, '#000');
  r(9, -17, 6, 3, PAL.gold);

  // patas
  r(-4 + passo * 3, -3, 3, 3, PAL.gold);
  r(1 - passo * 3, -3, 3, 3, PAL.gold);
}

// pato do bando: sempre olhando para a esquerda, esperando o John
function patoDoBando(x, y, corDaCabeca) {
  const r = (dx, dy, w, h, cor) => {
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(x - dx - w), Math.round(y + dy), w, h);
  };
  r(-8, -14, 16, 12, '#000');
  r(-7, -13, 14, 10, '#BC7144');
  r(-4, -11, 6, 5, '#8B4223');
  r(3, -22, 8, 9, '#000');
  r(4, -21, 6, 7, corDaCabeca);
  r(4, -15, 6, 1, '#EEE');
  r(7, -19, 2, 2, '#000');
  r(9, -17, 6, 3, PAL.gold);
  r(-4, -3, 3, 3, PAL.gold);
  r(1, -3, 3, 3, PAL.gold);
}

// --- desenho da fase ---
function draw() {
  tick += 1 / 60;
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);

  // céu
  ctx.fillStyle = PAL.sky;
  ctx.fillRect(0, 0, 480, 270);

  const ox = Math.round(camX);
  const oy = Math.round(camY);

  // montanhas ao fundo (andam mais devagar que a câmera)
  ctx.fillStyle = PAL.dist;
  for (let i = -1; i < 8; i++) {
    const bx = i * 220 - (ox * 0.25) % 220;
    const altura = 70 + ((i * 37) % 5) * 10;
    ctx.beginPath();
    ctx.moveTo(bx, 270 - oy * 0.3);
    ctx.lineTo(bx + 110, 270 - oy * 0.3 - altura - 40);
    ctx.lineTo(bx + 220, 270 - oy * 0.3);
    ctx.fill();
  }

  // nuvens
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 6; i++) {
    const nx = ((i * 170 - ox * 0.15) % 560 + 560) % 560 - 40;
    ctx.fillRect(nx, 24 + (i % 3) * 26, 28, 6);
  }

  // daqui para baixo tudo acompanha a câmera
  ctx.translate(-ox, -oy);

  // árvores da floresta
  for (let x = 60; x < 1600; x += 120) {
    ctx.fillStyle = PAL.dirt;
    ctx.fillRect(x + 14, alturaChao(x) - 34, 8, 34);
    ctx.fillStyle = PAL.mus;
    ctx.fillRect(x - 4, alturaChao(x) - 78, 44, 48);
  }

  // chão, desenhado em colunas de 4 px
  for (let x = Math.floor(ox / 4) * 4; x < ox + 484; x += 4) {
    const g = alturaChao(x);
    if (g >= 400) continue;   // abismo
    const naAgua = x > POOL[0] && x < POOL[1];
    ctx.fillStyle = naAgua ? PAL.deep : PAL.dirt;
    ctx.fillRect(x, g, 4, 400 - g);
    ctx.fillStyle = x > 2600 ? '#7B8794' : naAgua ? '#5B7F3A' : PAL.leaf;
    ctx.fillRect(x, g, 4, 3);
  }

  // correntes de ar
  for (const u of UPS) {
    ctx.fillStyle = 'rgba(191,233,255,.35)';
    ctx.fillRect(u, 20, UPW, 320);
    ctx.fillStyle = 'rgba(234,242,247,.8)';
    for (let n = 0; n < 6; n++) {
      const yy = 340 - ((tick * 70 + n * 55) % 320);
      ctx.fillRect(u + 10 + (n % 3) * 18, yy, 4, 14);
    }
  }

  // bolhas de ar
  for (const b of BUB) {
    const balanco = Math.sin(tick * 3 + b[0]) * 2;
    ctx.fillStyle = PAL.wind;
    ctx.beginPath();
    ctx.arc(b[0], b[1] + balanco, 6, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(b[0] - 2, b[1] + balanco - 2, 2, 2);
  }

  // John
  duck(pato.x, pato.y);

  // água por cima do pato, com as correntezas
  ctx.fillStyle = 'rgba(60,127,134,.72)';
  ctx.fillRect(POOL[0], SURF, POOL[1] - POOL[0], 130);
  ctx.fillStyle = 'rgba(191,233,255,.9)';
  ctx.fillRect(POOL[0], SURF, POOL[1] - POOL[0], 2);
  for (let n = 0; n < 14; n++) {
    const xx = CUR[0] + ((tick * 90 + n * 38) % (CUR[1] - CUR[0]));
    ctx.fillStyle = 'rgba(191,233,255,.7)';
    ctx.fillRect(xx, 215 + (n % 3) * 22, 14, 2);
    ctx.fillRect(xx + 10, 213 + (n % 3) * 22, 2, 6);
  }

  // bando: três patos esperando, pulam quando o John chega
  const chaoDoBando = alturaChao(END);
  for (let i = 0; i < 3; i++) {
    const salto = festa > 0 ? Math.abs(Math.sin(festa * 5 + i * 0.8)) * 20 : 0;
    const balanco = festa > 0 ? 0 : Math.floor(tick * 2 + i) % 2;
    const cabeca = i === 0 ? '#1AAF89' : '#A35B2A';
    patoDoBando(END + 30 + i * 22, chaoDoBando - salto - balanco, cabeca);
  }

  // volta para a tela fixa para desenhar a interface
  ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
  hud();
}

// --- interface ---
function barra(x, y, largura, valor, cor, nome, piscando) {
  ctx.fillStyle = '#1E2A3A';
  ctx.fillRect(x - 1, y - 1, largura + 2, 8);
  ctx.fillStyle = piscando && Math.floor(tick * 6) % 2 ? '#E5484D' : cor;
  ctx.fillRect(x, y, largura * valor / 100, 6);
  ctx.fillStyle = '#1E2A3A';
  ctx.font = '8px "Pixelify Sans", monospace';
  ctx.fillText(nome, x, y - 3);
}

function escrever(texto, x, y, cor, centralizado) {
  ctx.fillStyle = cor;
  ctx.textAlign = centralizado ? 'center' : 'left';
  ctx.fillText(texto, x, y);
  ctx.textAlign = 'left';
}

// tela escura com título e linhas de texto
function painel(titulo, linhas) {
  ctx.fillStyle = 'rgba(30,42,58,.78)';
  ctx.fillRect(0, 0, 480, 270);
  ctx.font = '16px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E2A3A';
  ctx.fillText(titulo, 242, 92);      // sombra
  ctx.fillStyle = PAL.gold;
  ctx.fillText(titulo, 240, 90);
  ctx.font = '8px "Pixelify Sans", monospace';
  ctx.fillStyle = '#F6EFD9';
  linhas.forEach((linha, i) => ctx.fillText(linha, 240, 120 + i * 14));
  ctx.textAlign = 'left';
}

function hud() {
  ctx.font = '8px "Pixelify Sans", monospace';

  // as barras só aparecem quando estão em uso
  const mostraFolego = pato.water || pato.breath < 100;
  if (mostraFolego) {
    barra(8, 14, 100, pato.breath, '#38BDF8', 'FÔLEGO', pato.breath < 25);
  }
  if (pato.glide || pato.stam < 100) {
    barra(8, mostraFolego ? 34 : 14, 100, pato.stam, '#A3E635', 'ESTAMINA', false);
  }

  // progresso até o bando
  ctx.fillStyle = '#1E2A3A';
  ctx.fillRect(366, 9, 104, 8);
  ctx.fillStyle = '#F6EFD9';
  ctx.fillRect(367, 10, 102, 6);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(367, 10, 102 * limitar(pato.x / END, 0, 1), 6);
  ctx.fillStyle = '#1E2A3A';
  ctx.fillText('BANDO', 366, 7);
  ctx.fillText('P pausa', 436, 264);

  // dica dos controles no começo
  if (estado === 'play' && pato.x < 400) {
    escrever('←→ andar · Espaço pula · segure no ar: planar', 240, 254, '#1E2A3A', true);
  }

  if (estado === 'title') {
    painel('JOHN DUCK ADVENTURES', [
      
      'Aperte qualquer tecla para começar.'
    ]);
  }
  if (estado === 'pause') {
    painel('PAUSA', ['P para continuar · R para reiniciar']);
  }
  if (estado === 'end') {
    painel('O BANDO!', [
      `Tempo: ${stats.t.toFixed(1)} s`,
      `Quedas no abismo: ${stats.falls}`,
      `Fôlego esgotado: ${stats.breath}`,
      `Estamina esgotada: ${stats.stam}`,
      'R para jogar de novo'
    ]);
  }
}

// --- laço principal ---
let ultimoQuadro = performance.now();

function loop(agora) {
  const dt = Math.min(1 / 30, (agora - ultimoQuadro) / 1000);
  ultimoQuadro = agora;

  // durante a chegada o pato ainda se move, para terminar o pouso
  if (estado === 'play' || estado === 'chegada') update(dt);

  // comemoração: depois de 2,5 s aparece a tela final
  if (estado === 'chegada' || estado === 'end') festa += dt;
  if (estado === 'chegada' && festa > 2.5) estado = 'end';

  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);