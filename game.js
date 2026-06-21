const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const keys = new Set();
const HIGH_SCORE_KEY = "fuseJackHighScores";
const JACK_SPRITE_W = 32;
const JACK_SPRITE_H = 40;
const DEFAULT_HIGH_SCORES = [
  { name: "JAK", score: 50000, round: 5 },
  { name: "BOM", score: 30000, round: 4 },
  { name: "TEK", score: 15000, round: 3 }
];

const jackSprites = createJackSprites();

const screens = [
  {
    name: "City Fuses",
    sky: ["#10233d", "#142c4e"],
    accent: "#f4cd54",
    platforms: [
      [120, 602, 240, 18], [560, 602, 280, 18],
      [82, 462, 220, 16], [386, 462, 220, 16], [690, 462, 220, 16],
      [196, 330, 212, 16], [560, 330, 212, 16],
      [360, 206, 240, 16]
    ],
    bombs: [[92, 580], [208, 580], [326, 580], [596, 580], [718, 580], [832, 580], [112, 438], [224, 438], [424, 438], [536, 438], [724, 438], [842, 438], [226, 306], [338, 306], [588, 306], [702, 306], [388, 182], [480, 182], [572, 182], [82, 132], [230, 112], [480, 92], [724, 112], [876, 132]]
  },
  {
    name: "Temple Heat",
    sky: ["#21192d", "#3b2142"],
    accent: "#58d5c9",
    platforms: [
      [90, 590, 260, 18], [610, 590, 260, 18],
      [172, 470, 150, 16], [424, 470, 150, 16], [676, 470, 150, 16],
      [66, 348, 170, 16], [382, 330, 196, 16], [764, 348, 170, 16],
      [220, 214, 162, 16], [580, 214, 162, 16]
    ],
    bombs: [[120, 566], [240, 566], [330, 566], [640, 566], [760, 566], [850, 566], [194, 446], [302, 446], [448, 446], [548, 446], [700, 446], [804, 446], [84, 324], [196, 324], [416, 306], [480, 306], [544, 306], [796, 324], [908, 324], [246, 190], [354, 190], [606, 190], [714, 190], [480, 94]]
  },
  {
    name: "Open Air",
    sky: ["#10282e", "#173f43"],
    accent: "#ff7b5b",
    platforms: [],
    bombs: [[86, 602], [220, 578], [354, 602], [622, 602], [756, 578], [890, 602], [130, 462], [270, 414], [410, 462], [550, 414], [690, 462], [830, 414], [98, 298], [238, 250], [378, 298], [518, 250], [658, 298], [798, 250], [170, 138], [310, 114], [450, 138], [590, 114], [730, 138], [870, 114]]
  },
  {
    name: "Castle Circuit",
    sky: ["#1a1734", "#2d2854"],
    accent: "#b56dff",
    platforms: [
      [92, 584, 190, 18], [388, 584, 190, 18], [684, 584, 190, 18],
      [204, 462, 178, 16], [578, 462, 178, 16],
      [84, 340, 166, 16], [382, 340, 196, 16], [748, 340, 166, 16],
      [270, 222, 150, 16], [560, 222, 150, 16]
    ],
    bombs: [[118, 560], [202, 560], [274, 560], [414, 560], [498, 560], [570, 560], [710, 560], [794, 560], [866, 560], [230, 438], [356, 438], [604, 438], [730, 438], [108, 316], [224, 316], [416, 316], [480, 316], [544, 316], [774, 316], [896, 316], [292, 198], [398, 198], [584, 198], [690, 198]]
  },
  {
    name: "Neon Towers",
    sky: ["#0e172b", "#202340"],
    accent: "#24a8ff",
    platforms: [
      [116, 606, 210, 18], [636, 606, 210, 18],
      [80, 500, 140, 16], [320, 500, 140, 16], [560, 500, 140, 16], [800, 500, 140, 16],
      [196, 382, 150, 16], [616, 382, 150, 16],
      [88, 256, 132, 16], [374, 256, 212, 16], [760, 256, 132, 16],
      [420, 140, 140, 16]
    ],
    bombs: [[144, 582], [236, 582], [662, 582], [754, 582], [98, 476], [206, 476], [344, 476], [452, 476], [584, 476], [692, 476], [824, 476], [932, 476], [224, 358], [332, 358], [644, 358], [752, 358], [116, 232], [212, 232], [412, 232], [480, 232], [548, 232], [786, 232], [884, 232], [490, 116]]
  }
];

const player = {
  x: 88, y: 544, w: 34, h: 42, vx: 0, vy: 0,
  grounded: false, facing: 1, invuln: 0, airPulse: 0
};

let state = "title";
let level = 0;
let score = 0;
let lives = 3;
let multiplier = 1;
let litIndex = 0;
let bonusMeter = 0;
let chain = 0;
let feverMeter = 0;
let feverTime = 0;
let powerTime = 0;
let powerFlashTime = 0;
let levelTime = 0;
let introTime = 0;
let clearTime = 0;
let clearBonus = 0;
let deathTime = 0;
let pendingGameOver = false;
let bombs = [];
let enemies = [];
let powerups = [];
let particles = [];
let popups = [];
let highScores = loadHighScores();
let scoreSaved = false;
let last = performance.now();
let accumulator = 0;
let fps = 60;
let jumpWasDown = false;
let audioCtx = null;
let debugVisible = false;
let pausedByVisibility = false;
const FIXED_DT = 1 / 60;
const FUSE_TIME = 7.5;

function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function tone(freq, duration = 0.08, type = "square", volume = 0.08, slide = 1) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + duration);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noise(duration = 0.18, volume = 0.12) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * duration, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.buffer = buffer;
  source.connect(gain);
  gain.connect(audioCtx.destination);
  source.start(now);
}

function playSound(name) {
  if (!audioCtx) return;
  if (name === "jump") tone(220, 0.12, "square", 0.07, 1.9);
  if (name === "bomb") tone(660, 0.06, "square", 0.055, 1.25);
  if (name === "lit") {
    tone(780, 0.07, "square", 0.07, 1.45);
    setTimeout(() => tone(1040, 0.07, "square", 0.06, 1.25), 45);
  }
  if (name === "chain") {
    tone(980, 0.07, "square", 0.06, 1.28);
    setTimeout(() => tone(1240, 0.08, "triangle", 0.055, 1.22), 45);
    setTimeout(() => tone(1560, 0.09, "sine", 0.045, 1.12), 90);
  }
  if (name === "fever") {
    [660, 880, 1175, 1568, 2093].forEach((f, i) => {
      setTimeout(() => tone(f, 0.11, i % 2 ? "triangle" : "square", 0.07, 1.12), i * 58);
    });
    setTimeout(() => noise(0.14, 0.035), 120);
  }
  if (name === "intro") {
    tone(330, 0.09, "square", 0.055, 1.1);
    setTimeout(() => tone(494, 0.1, "square", 0.055, 1.1), 90);
    setTimeout(() => tone(659, 0.16, "triangle", 0.06, 1.05), 180);
  }
  if (name === "power") {
    tone(220, 0.08, "square", 0.08, 2.2);
    setTimeout(() => tone(440, 0.09, "square", 0.08, 1.8), 55);
    setTimeout(() => tone(880, 0.11, "triangle", 0.08, 1.55), 115);
    setTimeout(() => tone(1320, 0.13, "square", 0.065, 1.25), 195);
    setTimeout(() => tone(1760, 0.18, "sine", 0.055, 0.96), 310);
    setTimeout(() => noise(0.12, 0.04), 80);
    setTimeout(() => noise(0.18, 0.035), 250);
  }
  if (name === "coin") {
    tone(1568, 0.035, "triangle", 0.06, 1.02);
    setTimeout(() => tone(1175, 0.04, "triangle", 0.05, 1.04), 28);
    setTimeout(() => tone(1976, 0.075, "square", 0.045, 1.12), 58);
    setTimeout(() => tone(3136, 0.04, "sine", 0.025, 0.98), 92);
  }
  if (name === "death") {
    tone(420, 0.08, "square", 0.09, 0.55);
    setTimeout(() => tone(260, 0.13, "sawtooth", 0.095, 0.42), 70);
    setTimeout(() => tone(150, 0.28, "sawtooth", 0.09, 0.28), 160);
    setTimeout(() => noise(0.24, 0.12), 80);
    setTimeout(() => noise(0.2, 0.07), 260);
  }
  if (name === "gameover") {
    [392, 349, 294, 247, 196, 147].forEach((f, i) => {
      setTimeout(() => tone(f, 0.2, i % 2 ? "triangle" : "sawtooth", 0.08, 0.86), i * 165);
    });
    setTimeout(() => tone(98, 0.55, "sawtooth", 0.075, 0.55), 980);
    setTimeout(() => noise(0.35, 0.06), 920);
  }
  if (name === "fuse") {
    tone(260, 0.16, "sawtooth", 0.065, 0.55);
    setTimeout(() => noise(0.16, 0.07), 60);
  }
  if (name === "clear") {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => tone(f, 0.13, i % 2 ? "triangle" : "square", 0.07, 1.08), i * 85);
    });
    setTimeout(() => tone(2093, 0.22, "sine", 0.05, 0.92), 520);
    setTimeout(() => noise(0.12, 0.035), 120);
    setTimeout(() => noise(0.16, 0.035), 360);
  }
}

function createJackSprites() {
  const frames = {};
  ["idle0", "idle1", "jump", "fall0", "fall1", "glide"].forEach((name) => {
    const c = document.createElement("canvas");
    c.width = JACK_SPRITE_W;
    c.height = JACK_SPRITE_H;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    drawJackSpriteFrame(g, name);
    frames[name] = c;
  });
  return frames;
}

function px(g, color, x, y, w = 1, h = 1) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function drawJackSpriteFrame(g, frame) {
  const P = {
    outline: "#151923",
    suitDark: "#8f1430",
    suit: "#e53d55",
    suitLight: "#ff7b5b",
    suitShine: "#ffb38f",
    skin: "#f7d6aa",
    skinShade: "#c99669",
    skinLight: "#ffeccd",
    hair: "#24a8ff",
    hairDark: "#1664b7",
    hairLight: "#7fd0ff",
    boot: "#58d5c9",
    bootDark: "#1b8088",
    bootLight: "#b8f3ec",
    cape: "#f7f2df",
    capeShade: "#cbd9e4",
    gold: "#f4cd54",
    eye: "#10151f"
  };
  const airborne = frame === "jump" || frame.startsWith("fall") || frame === "glide";
  const bob = frame === "idle1" ? 1 : 0;
  const bodyY = airborne ? 12 : 14 + bob;
  const headY = airborne ? 4 : 6 + bob;
  const legY = airborne ? 29 : 30 + bob;

  // Legs.
  const legSpread = frame === "jump" ? 3 : frame.startsWith("fall") ? 2 : frame === "glide" ? 4 : frame === "idle1" ? 1 : 0;
  px(g, P.outline, 11 - legSpread, legY - 1, 6, 10);
  px(g, P.outline, 19 + legSpread, legY - 1, 6, 10);
  px(g, P.boot, 12 - legSpread, legY, 4, 8);
  px(g, P.boot, 20 + legSpread, legY, 4, 8);
  px(g, P.bootLight, 12 - legSpread, legY, 1, 5);
  px(g, P.bootLight, 20 + legSpread, legY, 1, 5);
  px(g, P.bootDark, 14 - legSpread, legY + 3, 2, 4);
  px(g, P.bootDark, 22 + legSpread, legY + 3, 2, 4);
  px(g, P.bootDark, 12 - legSpread, legY + 7, 5, 2);
  px(g, P.bootDark, 20 + legSpread, legY + 7, 5, 2);
  px(g, P.bootLight, 12 - legSpread, legY + 6, 4, 1);
  px(g, P.bootLight, 20 + legSpread, legY + 6, 4, 1);

  // Body and arms.
  px(g, P.outline, 10, bodyY - 1, 16, 19);
  px(g, P.suit, 11, bodyY, 14, 17);
  px(g, P.suitLight, 11, bodyY + 1, 4, 11);
  px(g, P.suitShine, 11, bodyY + 1, 2, 7);
  px(g, P.suitDark, 22, bodyY + 1, 3, 14);
  px(g, P.suitDark, 11, bodyY + 13, 14, 4);
  // Gold chest emblem.
  px(g, P.gold, 17, bodyY + 3, 2, 1);
  px(g, P.gold, 16, bodyY + 4, 4, 2);
  px(g, P.gold, 17, bodyY + 6, 2, 1);
  px(g, "#ffffff", 16, bodyY + 4, 1, 1);
  if (frame.startsWith("fall")) {
    const flapUp = frame === "fall0";
    const armY = bodyY + (flapUp ? -2 : 6);
    px(g, P.outline, 1, armY - 1, 13, 5);
    px(g, P.outline, 23, armY - 1, 9, 5);
    px(g, P.suitLight, 2, armY, 12, 3);
    px(g, P.suitShine, 2, armY, 12, 1);
    px(g, P.suitLight, 23, armY, 8, 3);
    px(g, P.suitShine, 23, armY, 8, 1);
    px(g, P.cape, 0, armY + 1, 8, 2);
    px(g, P.cape, 28, armY + 1, 4, 2);
  } else if (frame === "glide") {
    px(g, P.outline, 5, bodyY - 7, 6, 10);
    px(g, P.outline, 24, bodyY - 7, 6, 10);
    px(g, P.suitLight, 6, bodyY - 6, 4, 8);
    px(g, P.suitLight, 24, bodyY - 6, 4, 8);
    px(g, P.suitShine, 6, bodyY - 6, 1, 8);
    px(g, P.suitShine, 24, bodyY - 6, 1, 8);
    px(g, P.cape, 6, bodyY - 9, 4, 2);
    px(g, P.cape, 24, bodyY - 9, 4, 2);
  } else if (frame === "jump") {
    px(g, P.outline, 6, bodyY + 11, 6, 10);
    px(g, P.outline, 24, bodyY + 11, 6, 10);
    px(g, P.suitLight, 7, bodyY + 12, 4, 8);
    px(g, P.suitLight, 24, bodyY + 12, 4, 8);
    px(g, P.suitShine, 7, bodyY + 12, 1, 8);
    px(g, P.suitShine, 24, bodyY + 12, 1, 8);
    px(g, P.cape, 7, bodyY + 20, 4, 2);
    px(g, P.cape, 24, bodyY + 20, 4, 2);
  } else {
    px(g, P.outline, 7, bodyY + 5, 5, 9);
    px(g, P.outline, 24, bodyY + 5, 5, 9);
    px(g, P.suitLight, 8, bodyY + 6, 3, 7);
    px(g, P.suitLight, 24, bodyY + 6, 3, 7);
    px(g, P.suitShine, 8, bodyY + 6, 1, 7);
    px(g, P.suitShine, 24, bodyY + 6, 1, 7);
    px(g, P.cape, 8, bodyY + 11, 3, 2);
    px(g, P.cape, 24, bodyY + 11, 3, 2);
  }

  // Head.
  px(g, P.outline, 9, headY + 4, 17, 13);
  px(g, P.skin, 10, headY + 5, 15, 11);
  px(g, P.skinLight, 11, headY + 6, 12, 2);
  px(g, P.skinShade, 10, headY + 13, 15, 3);
  px(g, P.skinShade, 10, headY + 5, 1, 11);
  // Nose.
  px(g, P.skin, 25, headY + 9, 2, 3);
  px(g, P.skinShade, 25, headY + 11, 2, 1);
  // Brow, eye with shine, mouth.
  px(g, P.hairDark, 18, headY + 7, 5, 1);
  px(g, "#ffffff", 19, headY + 8, 4, 3);
  px(g, P.eye, 21, headY + 8, 2, 3);
  px(g, "#ffffff", 21, headY + 8, 1, 1);
  px(g, "#a05a43", 20, headY + 14, 4, 1);

  // Spiky hair with sheen.
  px(g, P.hairDark, 8, headY + 2, 4, 6);
  px(g, P.hair, 9, headY, 4, 7);
  px(g, P.hairLight, 9, headY + 1, 2, 3);
  px(g, P.hair, 13, headY + 1, 4, 6);
  px(g, P.hairLight, 13, headY + 1, 2, 2);
  px(g, P.hair, 17, headY - 1, 5, 8);
  px(g, P.hairLight, 17, headY, 2, 3);
  px(g, P.hairDark, 22, headY + 2, 4, 5);
  px(g, P.hair, 22, headY + 1, 3, 5);
  px(g, P.hairLight, 22, headY + 1, 1, 2);

  // Belt with gold buckle, face highlight.
  px(g, P.cape, 10, bodyY + 10, 16, 2);
  px(g, P.capeShade, 10, bodyY + 11, 16, 1);
  px(g, P.gold, 16, bodyY + 10, 4, 2);
  px(g, "#ffffff", 12, headY + 6, 4, 2);
}

function resetLevel() {
  const screen = screens[level % screens.length];
  bombs = screen.bombs.map((p, i) => ({ x: p[0], y: p[1], taken: false, expired: false, lit: i === 0, fuse: i === 0 ? FUSE_TIME : 0 }));
  enemies = [
    enemy(820, 110, "bird", 72 + level * 9),
    enemy(130, 220, "mummy", 92 + level * 8),
    enemy(730, 560, "bird", 70 + level * 7)
  ];
  if (level > 0) enemies.push(enemy(462, 90, "saucer", 88 + level * 8, true));
  if (level > 1) enemies.push(enemy(520, 132, "belzebut", 96 + level * 10, true));
  powerups = [];
  particles = [];
  popups = [];
  litIndex = 0;
  bonusMeter = 0;
  chain = 0;
  feverMeter = 0;
  feverTime = 0;
  powerTime = 0;
  levelTime = 0;
  spawnPlayer();
}

function spawnPlayer() {
  Object.assign(player, { x: 76, y: 520, vx: 0, vy: 0, grounded: false, invuln: 1.4, airPulse: 0 });
}

function enemy(x, y, type, speed, evolved = false) {
  const e = { x, y, type, speed, evolved, a: Math.random() * 6, r: 22, coin: false };
  if (type === "mummy") e.homeY = y;
  return e;
}

function startGame() {
  state = "intro";
  level = 0;
  score = 0;
  lives = 3;
  multiplier = 1;
  scoreSaved = false;
  resetLevel();
  startLevelIntro();
}

addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) e.preventDefault();
  initAudio();
  if (e.code === "Backquote") {
    debugVisible = !debugVisible;
    return;
  }
  if (e.code === "KeyR" && e.shiftKey && state === "title") {
    localStorage.removeItem(HIGH_SCORE_KEY);
    highScores = loadHighScores();
    return;
  }
  keys.add(e.code);
  if (e.code === "Enter" && (state === "title" || state === "gameover")) startGame();
});

addEventListener("keyup", (e) => keys.delete(e.code));

document.addEventListener("visibilitychange", () => {
  pausedByVisibility = document.hidden;
  last = performance.now();
  accumulator = 0;
});

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  fps = fps * 0.92 + (1 / Math.max(dt, 0.001)) * 0.08;
  if ((state === "intro" || state === "playing" || state === "levelclear" || state === "dying") && !pausedByVisibility) {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 5) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
  }
  draw();
  requestAnimationFrame(loop);
}

function update(dt) {
  levelTime += dt;
  if (state === "intro") {
    introTime -= dt;
    particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter((p) => p.life > 0);
    updatePopups(dt);
    if (introTime <= 0) state = "playing";
    return;
  }

  if (state === "dying") {
    deathTime -= dt;
    particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; });
    particles = particles.filter((p) => p.life > 0);
    updatePopups(dt);
    if (deathTime <= 0) {
      if (pendingGameOver) {
        recordHighScore();
        state = "gameover";
      } else {
        state = "playing";
        spawnPlayer();
      }
    }
    return;
  }

  if (state === "levelclear") {
    clearTime -= dt;
    particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter((p) => p.life > 0);
    updatePopups(dt);
    if (clearTime <= 0) {
      level += 1;
      multiplier = clamp(multiplier + 0.25, 1, 5);
      state = "intro";
      resetLevel();
      startLevelIntro();
    }
    return;
  }

  if (player.invuln > 0) player.invuln -= dt;
  if (powerTime > 0) {
    powerTime -= dt;
    if (powerTime <= 0) enemies.forEach((e) => e.coin = false);
  }
  if (powerFlashTime > 0) powerFlashTime -= dt;
  if (feverTime > 0) {
    feverTime -= dt;
    if (feverTime <= 0) feverMeter = Math.min(feverMeter, 80);
  }

  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  const jump = keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW");
  const jumpPressed = jump && !jumpWasDown;
  jumpWasDown = jump;
  player.airPulse = Math.max(0, player.airPulse - dt);

  const accel = player.grounded ? 2900 : 2050;
  const max = player.grounded ? 258 : 232;
  if (left) player.vx -= accel * dt;
  if (right) player.vx += accel * dt;
  if (!left && !right) player.vx *= player.grounded ? 0.66 : 0.93;
  player.vx = clamp(player.vx, -max, max);
  if (player.grounded && jumpPressed) {
    player.vy = -610;
    player.grounded = false;
    player.airPulse = 0.18;
    playSound("jump");
  }
  const gravity = jump && !player.grounded ? 245 : 980;
  player.vy += gravity * dt;
  if (jump && !player.grounded) {
    if (player.vy > 96) player.vy = 96;
    if (player.vy > 0) player.vy *= 0.965;
  } else if (!player.grounded && player.vy > 0) {
    player.vy = Math.min(player.vy, 520);
  }
  player.x += player.vx * dt;
  moveY(dt);
  wrapPlayer();
  if (Math.abs(player.vx) > 8) player.facing = Math.sign(player.vx);

  updateEnemies(dt);
  updateBombFuses(dt);
  collectThings(dt);
  particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
  particles = particles.filter((p) => p.life > 0);
  updatePopups(dt);
}

function startLevelIntro() {
  introTime = 1.75;
  levelTime = 0;
  playSound("intro");
  const screen = screens[level % screens.length];
  for (let i = 0; i < 6; i++) {
    setTimeout(() => burst(190 + i * 120, 148 + Math.sin(i) * 28, screen.accent, 10), i * 95);
  }
}

function updatePopups(dt) {
  popups.forEach((p) => {
    p.y += p.vy * dt;
    p.life -= dt;
  });
  popups = popups.filter((p) => p.life > 0);
}

function updateBombFuses(dt) {
  for (const b of bombs) {
    if (!b.lit || b.taken || b.expired) continue;
    b.fuse -= dt;
    if (b.fuse <= 0) expireBomb(b);
  }
}

function expireBomb(b) {
  b.taken = true;
  b.expired = true;
  b.lit = false;
  chain = 0;
  feverMeter = Math.max(0, feverMeter - 30);
  feverTime = 0;
  bonusMeter = Math.max(0, bonusMeter - 8);
  playSound("fuse");
  burst(b.x, b.y, "#ff7b5b", 24);
  burst(b.x, b.y, "#f4cd54", 10);
  addPopup(b.x, b.y - 38, "BOOM!", "#ff7b5b", 42);
  addPopup(b.x, b.y - 78, "LOST", "#f4cd54", 22);
  advanceLitBomb();
}

function moveY(dt) {
  const previousBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.grounded = false;
  const platforms = screens[level % screens.length].platforms;
  for (const p of platforms) {
    const [x, y, w, h] = p;
    const fallingOnto = previousBottom <= y && player.y + player.h >= y;
    if (fallingOnto && player.x + player.w > x && player.x < x + w && player.vy >= 0) {
      player.y = y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }
  if (player.y + player.h >= H - 38) {
    player.y = H - 38 - player.h;
    player.vy = 0;
    player.grounded = true;
  }
}

function wrapPlayer() {
  if (player.x < -player.w) player.x = W;
  if (player.x > W) player.x = -player.w;
  if (player.y < -70) {
    player.y = -70;
    player.vy = 20;
  }
}

function updateEnemies(dt) {
  const target = { x: player.x + player.w / 2, y: player.y + player.h / 2 };
  const feverBoost = feverTime > 0 ? 1.18 : 1;
  for (const e of enemies) {
    e.a += dt;
    if (e.coin) {
      e.y += Math.sin(e.a * 5) * 20 * dt;
      continue;
    }
    if (e.type === "bird") {
      e.x += Math.cos(e.a * 1.4) * e.speed * feverBoost * dt;
      e.y += Math.sin(e.a * 2.1) * e.speed * feverBoost * 0.58 * dt;
    } else if (e.type === "mummy") {
      e.x += Math.cos(e.a * 1.1) * e.speed * feverBoost * dt;
      e.y = e.homeY + Math.sin(e.a * 1.5) * 52;
    } else if (e.type === "robot") {
      e.x += Math.sin(e.a * 1.2) * e.speed * feverBoost * dt;
      e.y += Math.cos(e.a * 2.7) * e.speed * feverBoost * 0.62 * dt;
    } else if (e.type === "saucer") {
      e.x += Math.cos(e.a * 1.9) * e.speed * feverBoost * 1.08 * dt;
      e.y += Math.sin(e.a * 2.5) * e.speed * feverBoost * 0.78 * dt;
    } else {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * e.speed * feverBoost * dt;
      e.y += (dy / d) * e.speed * feverBoost * dt;
    }
    if (!e.evolved && e.type !== "mummy" && e.y > H - 88) evolveEnemy(e);
    if (e.x < 28) e.x = W - 28;
    if (e.x > W - 28) e.x = 28;
    e.y = clamp(e.y, 76, H - 82);
  }
}

function evolveEnemy(e) {
  const forms = e.type === "mummy" ? ["robot", "orb"] : ["saucer", "orb"];
  e.type = forms[Math.floor(Math.random() * forms.length)];
  e.evolved = true;
  e.speed *= 1.28;
  e.y = H - 92;
  burst(e.x, e.y, "#b56dff", 12);
}

function collectThings(dt) {
  for (const b of bombs) {
    if (!b.taken && hitCircle(player, b.x, b.y, 24)) {
      b.taken = true;
      const lit = b.lit;
      const baseScore = (lit ? 200 : 100) * multiplier;
      score += baseScore;
      playSound(lit ? "lit" : "bomb");
      bonusMeter = clamp(bonusMeter + (lit ? 10 : 4), 0, 100);
      chain = lit ? chain + 1 : 0;
      if (!lit) feverMeter = Math.max(0, feverMeter - 12);
      burst(b.x, b.y, lit ? "#f4cd54" : "#ff595e", 12);
      addPopup(b.x, b.y - 20, `+${Math.floor(baseScore)}`, lit ? "#f4cd54" : "#f7f2df", lit ? 24 : 18);
      if (lit) addFever(14 + Math.min(chain, 8) * 4, b.x, b.y);
      if (lit && chain > 1) awardLitChainBonus(b.x, b.y);
      advanceLitBomb();
      if (bonusMeter >= 100 && !powerups.some((p) => p.type === "P")) {
        powerups.push(powerup(W / 2, 120, "P"));
        bonusMeter = 0;
      }
      if (lit && chain > 0 && chain % 6 === 0 && !powerups.some((p) => p.type === "B")) {
        powerups.push(powerup(b.x, b.y - 34, "B"));
      }
      if (score > 0 && score % 5000 < 220 && lives < 5 && !powerups.some((p) => p.type === "E")) {
        powerups.push(powerup(b.x, b.y - 34, "E"));
      }
      if (lit && Math.random() < 0.015 && !powerups.some((p) => p.type === "S")) {
        powerups.push(powerup(b.x, b.y - 34, "S"));
      }
    }
  }

  for (const p of powerups) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 42 || p.x > W - 42) p.vx *= -1;
    if (p.y < 88 || p.y > H - 82) p.vy *= -1;
      if (!p.taken && hitCircle(player, p.x, p.y, 26)) {
      p.taken = true;
      activatePower(p.type);
      addPopup(p.x, p.y - 28, `${p.type}!`, "#f4cd54", 28);
    }
  }
  powerups = powerups.filter((p) => !p.taken);

  for (const e of enemies) {
    if (hitCircle(player, e.x, e.y, e.r + 10)) {
      if (e.coin) {
        const coinScore = 500 * multiplier;
        score += coinScore;
        playSound("coin");
        addPopup(e.x, e.y - 24, `+${Math.floor(coinScore)}`, "#58d5c9", 22);
        burst(e.x, e.y, "#58d5c9", 14);
        e.x = -1000;
      } else if (player.invuln <= 0) {
        loseLife();
        break;
      }
    }
  }
  enemies = enemies.filter((e) => e.x > -900);

  if (bombs.every((b) => b.taken)) {
    const chainBonus = [0, 0, 0, 1000, 2200, 3600][Math.min(5, Math.floor(chain / 4))];
    const collectedBombs = bombs.filter((b) => b.taken && !b.expired).length;
    clearBonus = Math.floor((chainBonus + 2000 + collectedBombs * 75) * multiplier);
    score += clearBonus;
    startLevelClear();
  }
}

function awardLitChainBonus(x, y) {
  const feverMultiplier = feverTime > 0 ? 2 : 1;
  const chainScore = Math.min(5000, chain * 250) * multiplier * feverMultiplier;
  score += chainScore;
  playSound("chain");
  addPopup(x, y - 46, `${feverTime > 0 ? "FEVER " : ""}CHAIN x${chain}`, "#58d5c9", 24);
  addPopup(x, y - 70, `+${Math.floor(chainScore)}`, "#f4cd54", 22);
  burst(x, y, "#58d5c9", 8 + Math.min(chain, 10));
}

function addFever(amount, x, y) {
  if (feverTime > 0) {
    feverTime = Math.min(7, feverTime + 0.55);
    return;
  }
  feverMeter = clamp(feverMeter + amount, 0, 100);
  if (feverMeter >= 100) startFever(x, y);
}

function startFever(x, y) {
  feverMeter = 100;
  feverTime = 6;
  playSound("fever");
  addPopup(x, y - 92, "COMBO FEVER!", "#ff7b5b", 32);
  burst(x, y, "#ff7b5b", 32);
  burst(x, y, "#f4cd54", 28);
  powerFlashTime = Math.max(powerFlashTime, 2.2);
}

function addPopup(x, y, text, color = "#f7f2df", size = 20) {
  popups.push({ x, y, text, color, size, vy: -52, life: 0.95, max: 0.95 });
}

function startLevelClear() {
  state = "levelclear";
  clearTime = 2.4;
  powerups = [];
  enemies.forEach((e) => {
    burst(e.x, e.y, "#f4cd54", 10);
    e.coin = true;
  });
  for (let i = 0; i < 9; i++) {
    setTimeout(() => burst(120 + i * 92, 150 + Math.sin(i) * 80, i % 2 ? "#58d5c9" : "#f4cd54", 18), i * 110);
  }
  playSound("clear");
}

function advanceLitBomb() {
  bombs.forEach((b) => b.lit = false);
  const remaining = bombs.map((b, i) => b.taken || b.expired ? -1 : i).filter((i) => i >= 0);
  if (!remaining.length) return;
  litIndex = (litIndex + 1) % bombs.length;
  for (let i = 0; i < bombs.length; i++) {
    const index = (litIndex + i) % bombs.length;
    if (!bombs[index].taken && !bombs[index].expired) {
      bombs[index].lit = true;
      bombs[index].fuse = FUSE_TIME;
      litIndex = index;
      break;
    }
  }
}

function activatePower(type) {
  playSound("power");
  powerFlashTime = type === "P" ? 7 : 1.2;
  burst(player.x + player.w / 2, player.y + player.h / 2, "#f4cd54", 28);
  burst(player.x + player.w / 2, player.y + player.h / 2, "#58d5c9", 18);
  if (type === "P") {
    powerTime = 7;
    enemies.forEach((e) => e.coin = true);
    score += 1000;
  } else if (type === "B") {
    multiplier = clamp(multiplier + 1, 1, 5);
    score += 750;
  } else if (type === "E") {
    lives = clamp(lives + 1, 1, 5);
    score += 1250;
  } else if (type === "S") {
    lives = clamp(lives + 2, 1, 6);
    multiplier = 5;
    score += 10000;
  }
}

function powerup(x, y, type) {
  return { x, y, type, vx: 130 + Math.random() * 60, vy: 105 + Math.random() * 40 };
}

function loadHighScores() {
  try {
    const saved = JSON.parse(localStorage.getItem(HIGH_SCORE_KEY) || "[]");
    if (Array.isArray(saved)) {
      const cleaned = saved
        .filter((s) => Number.isFinite(s.score))
        .map((s) => ({ name: String(s.name || "JAK").slice(0, 3), score: Math.floor(s.score), round: Math.max(1, Math.floor(s.round || 1)) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      if (cleaned.length) return cleaned;
    }
  } catch (err) {
    // Ignore malformed local storage and fall back to defaults.
  }
  return DEFAULT_HIGH_SCORES.map((s) => ({ ...s }));
}

function saveHighScores() {
  localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(highScores.slice(0, 10)));
}

function recordHighScore() {
  if (scoreSaved || score <= 0) return;
  scoreSaved = true;
  highScores.push({ name: "YOU", score: Math.floor(score), round: level + 1 });
  highScores.sort((a, b) => b.score - a.score);
  highScores = highScores.slice(0, 10);
  saveHighScores();
}

function loseLife() {
  lives -= 1;
  state = "dying";
  deathTime = 1.35;
  pendingGameOver = lives <= 0;
  playSound("death");
  if (pendingGameOver) setTimeout(() => playSound("gameover"), 420);
  const x = player.x + player.w / 2;
  const y = player.y + player.h / 2;
  burst(x, y, "#ffffff", 32);
  burst(x, y, "#ff7b5b", 26);
  burst(x, y, "#58d5c9", 16);
  addPopup(x, y - 28, pendingGameOver ? "GAME OVER" : "LIFE LOST", "#ff7b5b", 30);
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 120 + Math.random() * 260;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 180,
      size: 5 + Math.random() * 6,
      color: i % 3 === 0 ? "#f4cd54" : i % 3 === 1 ? "#e53d55" : "#f7f2df",
      life: 0.9 + Math.random() * 0.45,
      max: 1.35
    });
  }
}

function draw() {
  const screen = screens[level % screens.length];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, screen.sky[0]);
  g.addColorStop(1, screen.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawBackdrop(screen);
  if (feverTime > 0) drawFeverEffect(screen);
  drawHud(screen);
  drawPlatforms(screen);
  bombs.forEach(drawBomb);
  powerups.forEach(drawPowerup);
  enemies.forEach(drawEnemy);
  if (state !== "dying") drawPlayer();
  drawParticles();
  drawPopups();
  drawVignette();
  if (debugVisible) drawDebugOverlay();
  if (state === "dying") drawDeathOverlay();
  if (state === "intro") drawLevelIntro(screen);
  if (state === "levelclear") drawLevelClear();
  if (state === "title") overlay("Fuse Jack", "Press Enter to start");
  if (state === "gameover") overlay("Game Over", "Press Enter to play again");
}

function glow(x, y, radius, color, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
}

function glassPanel(x, y, w, h, r, accent = "#f4cd54") {
  ctx.save();
  // Frosted body.
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, "rgba(28, 38, 58, 0.78)");
  body.addColorStop(0.5, "rgba(12, 17, 28, 0.82)");
  body.addColorStop(1, "rgba(20, 28, 44, 0.8)");
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRect(x, y, w, h, r);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Top sheen.
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.45);
  sheen.addColorStop(0, "rgba(255,255,255,0.18)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  roundRect(x + 2, y + 2, w - 4, h * 0.45, r - 2);
  ctx.fillStyle = sheen;
  ctx.fill();
  // Edge light.
  roundRect(x, y, w, h, r);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  roundRect(x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
  ctx.strokeStyle = hexAlpha(accent, 0.5);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function hexAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function drawVignette() {
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.85);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(2,4,10,0.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function drawFeverEffect(screen) {
  ctx.save();
  const pulse = 0.16 + Math.sin(levelTime * 18) * 0.06;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ff7b5b";
  ctx.fillRect(0, 64, W, H - 102);
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = screen.accent;
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const x = (levelTime * 180 + i * 140) % (W + 120) - 60;
    ctx.beginPath();
    ctx.moveTo(x, 90);
    ctx.lineTo(x - 120, H - 70);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackdrop(screen) {
  ctx.save();
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < 80; i++) {
    const x = (i * 83 + Math.sin(i) * 40) % W;
    const y = 78 + ((i * 47) % 500);
    const twinkle = 0.25 + Math.sin(levelTime * 2 + i) * 0.18;
    ctx.fillStyle = `rgba(247,242,223,${twinkle})`;
    ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, 2);
  }

  if (level % screens.length === 1) {
    drawTempleBackdrop(screen);
  } else if (level % screens.length === 2) {
    drawAirBackdrop(screen);
  } else if (level % screens.length === 3) {
    drawCastleBackdrop(screen);
  } else if (level % screens.length === 4) {
    drawTowerBackdrop(screen);
  } else {
    drawCityBackdrop(screen);
  }

  ctx.globalAlpha = 0.18;
  ctx.fillStyle = screen.accent;
  for (let i = 0; i < 10; i++) {
    const x = (i * 117 + levelTime * 10) % (W + 100) - 50;
    const y = 92 + Math.sin(i * 2.1) * 36;
    ctx.fillRect(x, y, 34, 7);
    ctx.fillRect(x + 12, y - 15, 7, 37);
  }
  ctx.restore();
}

function drawCityBackdrop(screen) {
  for (let i = 0; i < 9; i++) {
    const x = 36 + i * 112;
    const h = 84 + (i % 4) * 26;
    ctx.fillStyle = i % 2 ? "rgba(132,163,190,0.2)" : "rgba(79,111,145,0.24)";
    ctx.fillRect(x, H - 38 - h, 72, h);
    ctx.fillStyle = "rgba(247,242,223,0.2)";
    for (let y = H - 38 - h + 18; y < H - 58; y += 28) {
      ctx.fillRect(x + 14, y, 8, 16);
      ctx.fillRect(x + 44, y, 8, 16);
    }
  }
  glow(W - 128, 118, 130, screen.accent, 0.16);
}

function drawTempleBackdrop(screen) {
  ctx.fillStyle = "rgba(244,205,84,0.28)";
  ctx.beginPath();
  ctx.moveTo(170, H - 38);
  ctx.lineTo(390, 230);
  ctx.lineTo(594, H - 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(239,224,183,0.42)";
  ctx.beginPath();
  ctx.moveTo(530, H - 38);
  ctx.quadraticCurveTo(642, 310, 754, H - 38);
  ctx.fill();
  ctx.fillRect(602, 388, 112, 38);
  ctx.fillStyle = "rgba(16,21,31,0.42)";
  ctx.fillRect(632, 404, 14, 10);
  ctx.fillRect(674, 404, 14, 10);
  glow(480, 160, 150, screen.accent, 0.13);
}

function drawAirBackdrop(screen) {
  ctx.fillStyle = "rgba(88,213,201,0.16)";
  for (let i = 0; i < 6; i++) {
    const x = (i * 190 + levelTime * 24) % (W + 170) - 110;
    const y = 130 + i % 3 * 88;
    ctx.beginPath();
    ctx.ellipse(x, y, 70, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 48, y + 6, 54, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(120, 130, 150, screen.accent, 0.14);
}

function drawCastleBackdrop(screen) {
  ctx.fillStyle = "rgba(214,231,239,0.18)";
  for (let i = 0; i < 6; i++) {
    const x = 80 + i * 150;
    const y = H - 248 - (i % 2) * 28;
    ctx.fillRect(x, y, 88, 210);
    ctx.fillRect(x - 12, y - 26, 24, 26);
    ctx.fillRect(x + 28, y - 34, 24, 34);
    ctx.fillRect(x + 76, y - 26, 24, 26);
    ctx.fillStyle = "rgba(16,21,31,0.34)";
    for (let wy = y + 32; wy < H - 72; wy += 42) {
      ctx.fillRect(x + 18, wy, 14, 18);
      ctx.fillRect(x + 56, wy, 14, 18);
    }
    ctx.fillStyle = "rgba(214,231,239,0.18)";
  }
  glow(760, 126, 160, screen.accent, 0.16);
}

function drawTowerBackdrop(screen) {
  for (let i = 0; i < 12; i++) {
    const x = i * 84;
    const h = 140 + (i % 5) * 36;
    ctx.fillStyle = i % 2 ? "rgba(36,168,255,0.16)" : "rgba(88,213,201,0.14)";
    ctx.fillRect(x, H - 38 - h, 62, h);
    ctx.fillStyle = "rgba(247,242,223,0.22)";
    for (let y = H - 38 - h + 22; y < H - 68; y += 34) {
      ctx.fillRect(x + 12, y, 8, 16);
      ctx.fillRect(x + 34, y, 8, 16);
    }
  }
  ctx.strokeStyle = "rgba(36,168,255,0.22)";
  ctx.lineWidth = 2;
  for (let y = 112; y < H - 60; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y + Math.sin(y) * 10);
    ctx.stroke();
  }
  glow(480, 118, 170, screen.accent, 0.15);
}

function drawHud(screen) {
  // Frosted glass strip.
  const hud = ctx.createLinearGradient(0, 0, 0, 64);
  hud.addColorStop(0, "rgba(24, 32, 50, 0.92)");
  hud.addColorStop(0.5, "rgba(10, 14, 24, 0.88)");
  hud.addColorStop(1, "rgba(16, 22, 36, 0.9)");
  ctx.fillStyle = hud;
  ctx.fillRect(0, 0, W, 64);
  const hudSheen = ctx.createLinearGradient(0, 0, 0, 26);
  hudSheen.addColorStop(0, "rgba(255,255,255,0.14)");
  hudSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hudSheen;
  ctx.fillRect(0, 0, W, 26);
  // Accent edge with glow.
  ctx.save();
  ctx.shadowColor = screen.accent;
  ctx.shadowBlur = 10;
  ctx.fillStyle = screen.accent;
  ctx.fillRect(0, 62, W, 2.5);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(0, 61, W, 1);

  ctx.font = "700 24px Segoe UI, sans-serif";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = "#f7f2df";
  ctx.fillText(`SCORE ${Math.floor(score)}`, 24, 37);
  ctx.fillText("LIVES", 288, 37);
  ctx.fillText(`ROUND ${level + 1}`, 500, 37);
  ctx.fillStyle = "#fff0b8";
  ctx.fillText(`x${multiplier.toFixed(multiplier % 1 ? 2 : 0)}`, 662, 37);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  for (let i = 0; i < Math.min(lives, 6); i++) {
    drawLifeIcon(380 + i * 24, 31);
  }

  drawGlassMeter(760, 16, 176, 18, bonusMeter / 100, ["#f4cd54", screen.accent], "rgba(247,242,223,0.4)");
  const feverFill = (feverTime > 0 ? 100 : feverMeter) / 100;
  drawGlassMeter(760, 39, 176, 15, feverFill, ["#ff7b5b", "#f4cd54", "#58d5c9"], feverTime > 0 ? "#ff7b5b" : "rgba(247,242,223,0.3)");
  if (feverTime > 0) {
    ctx.fillStyle = "#f7f2df";
    ctx.font = "800 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 4;
    ctx.fillText(`FEVER ${Math.ceil(feverTime)}`, 848, 50);
    ctx.shadowBlur = 0;
    ctx.textAlign = "left";
  }
}

function drawGlassMeter(x, y, w, h, ratio, colors, borderColor) {
  const r = h / 2;
  // Recessed track.
  roundRect(x, y, w, h, r);
  const track = ctx.createLinearGradient(x, y, x, y + h);
  track.addColorStop(0, "rgba(0,0,0,0.5)");
  track.addColorStop(1, "rgba(255,255,255,0.07)");
  ctx.fillStyle = track;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Liquid fill.
  const fillW = (w - 6) * clamp(ratio, 0, 1);
  if (fillW > 2) {
    const fill = ctx.createLinearGradient(x, y, x + w, y);
    colors.forEach((c, i) => fill.addColorStop(i / Math.max(1, colors.length - 1), c));
    ctx.save();
    ctx.shadowColor = colors[colors.length - 1];
    ctx.shadowBlur = 8;
    roundRect(x + 3, y + 3, fillW, h - 6, (h - 6) / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
    // Gloss highlight on the liquid.
    const gloss = ctx.createLinearGradient(x, y + 3, x, y + h / 2);
    gloss.addColorStop(0, "rgba(255,255,255,0.55)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    roundRect(x + 4, y + 4, fillW - 2, (h - 6) * 0.45, 3);
    ctx.fillStyle = gloss;
    ctx.fill();
  }
}

function drawLifeIcon(x, y) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(jackSprites.idle0, x - 8, y - 15, 16, 20);
  ctx.restore();
}

function drawPlatforms(screen) {
  // Ground slab with depth.
  const slab = ctx.createLinearGradient(0, H - 38, 0, H);
  slab.addColorStop(0, "#141b2c");
  slab.addColorStop(1, "#060910");
  ctx.fillStyle = slab;
  ctx.fillRect(0, H - 38, W, 38);
  const ground = ctx.createLinearGradient(0, H - 46, 0, H - 26);
  ground.addColorStop(0, "#fffdf0");
  ground.addColorStop(0.3, screen.accent);
  ground.addColorStop(1, "#6b5023");
  ctx.fillStyle = ground;
  ctx.fillRect(0, H - 46, W, 8);
  // Glossy reflection line on top of the ground.
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(0, H - 46, W, 1.5);
  ctx.save();
  ctx.shadowColor = screen.accent;
  ctx.shadowBlur = 12;
  ctx.fillStyle = hexAlpha(screen.accent, 0.5);
  ctx.fillRect(0, H - 45, W, 1);
  ctx.restore();

  for (const [x, y, w, h] of screen.platforms) {
    const r = Math.min(7, h / 2);
    // Soft drop shadow + glow under the platform.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;
    const body = ctx.createLinearGradient(0, y, 0, y + h);
    body.addColorStop(0, "#fffbe0");
    body.addColorStop(0.45, "#f0e6c4");
    body.addColorStop(0.8, "#b8924a");
    body.addColorStop(1, "#7c5e26");
    roundRect(x, y, w, h, r);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.restore();
    // Accent cap with glow.
    ctx.save();
    roundRect(x, y, w, h, r);
    ctx.clip();
    ctx.shadowColor = screen.accent;
    ctx.shadowBlur = 8;
    ctx.fillStyle = screen.accent;
    ctx.fillRect(x, y, w, 4.5);
    ctx.shadowBlur = 0;
    // Specular streak across the top edge.
    const sheen = ctx.createLinearGradient(0, y, 0, y + h * 0.55);
    sheen.addColorStop(0, "rgba(255,255,255,0.6)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(x + 2, y + 1, w - 4, h * 0.4);
    // Dark underside bevel.
    ctx.fillStyle = "rgba(10,13,22,0.4)";
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.restore();
    // Crisp edge light.
    roundRect(x + 0.5, y + 0.5, w - 1, h - 1, r);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawBomb(b) {
  if (b.taken) return;
  ctx.save();
  ctx.translate(b.x, b.y);
  const fuseRatio = b.lit ? clamp(b.fuse / FUSE_TIME, 0, 1) : 1;
  const danger = b.lit ? 1 - fuseRatio : 0;
  const pulse = b.lit ? 1 + Math.sin(levelTime * (10 + danger * 18)) * (0.08 + danger * 0.07) : 1;
  if (b.lit) glow(0, 4, 36 + danger * 18, danger > 0.7 ? "#ff7b5b" : "#f4cd54", 0.44 + danger * 0.28);
  ctx.scale(pulse, pulse);
  const body = ctx.createRadialGradient(-5, -4, 2, 0, 4, 18);
  body.addColorStop(0, b.lit ? "#fff6a8" : "#ff9a86");
  body.addColorStop(0.45, b.lit ? (danger > 0.72 ? "#ff7b5b" : "#f4cd54") : "#ff595e");
  body.addColorStop(1, "#8f1d35");
  // Contact shadow grounding the bomb.
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 19, 12, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#20151c";
  ctx.lineWidth = 3;
  ctx.stroke();
  // Rim light along the lower-right curve.
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 4, 11.6, Math.PI * 0.1, Math.PI * 0.62);
  ctx.stroke();
  // Primary and secondary specular highlights.
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(-5.5, -2.5, 4.4, 3.2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.arc(2, -6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = b.lit ? (danger > 0.72 ? "#ffdf7e" : "#fff6a8") : "#f7f2df";
  ctx.lineWidth = b.lit ? Math.max(2, 5 * fuseRatio) : 3;
  ctx.beginPath();
  ctx.moveTo(7, -7);
  ctx.quadraticCurveTo(12, -22, 9 + 15 * fuseRatio, -14);
  ctx.stroke();
  if (b.lit) {
    ctx.fillStyle = danger > 0.72 ? "#f7f2df" : "#ff7b5b";
    ctx.beginPath();
    ctx.arc(11 + 15 * fuseRatio, -13, 5 + danger * 5 + Math.sin(levelTime * (18 + danger * 18)) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff595e";
    ctx.beginPath();
    ctx.arc(11 + 15 * fuseRatio, -13, 2 + danger * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(b.x, b.y);
    ctx.fillStyle = danger > 0.65 ? "#ff7b5b" : "#f7f2df";
    ctx.font = "800 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.ceil(b.fuse)}`, 0, 33);
  }
  ctx.restore();
}

function drawPowerup(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const colors = { P: "#58d5c9", B: "#f4cd54", E: "#ff7b5b", S: "#b56dff" };
  const color = colors[p.type] || "#58d5c9";
  glow(0, 0, 42, color, 0.34);
  // Glass orb body.
  const badge = ctx.createRadialGradient(-7, -9, 3, 0, 2, 26);
  badge.addColorStop(0, "#ffffff");
  badge.addColorStop(0.3, color);
  badge.addColorStop(0.78, hexAlpha(color, 0.55));
  badge.addColorStop(1, "#0c1a30");
  ctx.fillStyle = badge;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  // Curved glass highlight across the top.
  const cap = ctx.createLinearGradient(0, -22, 0, 2);
  cap.addColorStop(0, "rgba(255,255,255,0.75)");
  cap.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.ellipse(0, -9, 15, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rim light at the base.
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 19.5, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  if (p.type === "S") {
    ctx.strokeStyle = "#f7f2df";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 27 + Math.sin(levelTime * 8) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#10233d";
  ctx.font = "800 26px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(p.type, 0, 1);
  ctx.restore();
}

function drawEnemy(e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 4;
  if (e.coin) {
    drawCoin(e);
  } else if (e.type === "bird") {
    drawBirdEnemy(e);
  } else if (e.type === "mummy") {
    drawMummyEnemy(e);
  } else if (e.type === "saucer") {
    drawSaucerEnemy(e);
  } else if (e.type === "robot") {
    drawRobotEnemy(e);
  } else if (e.type === "belzebut") {
    drawBelzebutEnemy(e);
  } else {
    drawOrbEnemy(e);
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.restore();
}

function drawCoin(e) {
  // Horizontal squash simulates spinning.
  const sx = 0.55 + Math.abs(Math.cos(e.a * 4)) * 0.45;
  ctx.save();
  ctx.scale(sx, 1);
  const coin = ctx.createRadialGradient(-6, -8, 3, 0, 0, 21);
  coin.addColorStop(0, "#fffbe0");
  coin.addColorStop(0.45, "#f4cd54");
  coin.addColorStop(1, "#8a5413");
  ctx.fillStyle = coin;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff6a8";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(122, 74, 17, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#4f310e";
  ctx.font = "800 18px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", 0, 1);
  // Sweeping gloss band.
  ctx.rotate(e.a * 1.5);
  const gloss = ctx.createLinearGradient(-18, -18, 18, 18);
  gloss.addColorStop(0.35, "rgba(255,255,255,0)");
  gloss.addColorStop(0.5, "rgba(255,255,255,0.45)");
  gloss.addColorStop(0.65, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBirdEnemy(e) {
  const flap = Math.sin(e.a * 10) * 7;
  // Wings behind the body.
  const wing = ctx.createLinearGradient(0, -18, 0, 6);
  wing.addColorStop(0, "#ffffff");
  wing.addColorStop(1, "#aebdcb");
  for (const dir of [-1, 1]) {
    ctx.fillStyle = wing;
    ctx.strokeStyle = "#3a4350";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dir * 6, -2);
    ctx.quadraticCurveTo(dir * 22, -14 - flap, dir * 34, -6 - flap);
    ctx.quadraticCurveTo(dir * 24, 4 - flap * 0.3, dir * 6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Feather notches.
    ctx.strokeStyle = "rgba(58,67,80,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dir * 29, -7 - flap);
    ctx.lineTo(dir * 23, -2 - flap * 0.6);
    ctx.moveTo(dir * 24, -10 - flap);
    ctx.lineTo(dir * 19, -4 - flap * 0.6);
    ctx.stroke();
  }
  // Round body.
  const body = ctx.createRadialGradient(-4, -6, 2, 0, 0, 14);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.6, "#e3ebf2");
  body.addColorStop(1, "#93a3b2");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3a4350";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Chest patch.
  ctx.fillStyle = "rgba(255,123,91,0.85)";
  ctx.beginPath();
  ctx.ellipse(0, 5.5, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes with shine.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-4.2, -3.5, 3.4, 0, Math.PI * 2);
  ctx.arc(4.2, -3.5, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10151f";
  ctx.beginPath();
  ctx.arc(-3.4, -3.2, 1.6, 0, Math.PI * 2);
  ctx.arc(5, -3.2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-4, -4.3, 1.2, 1.2);
  ctx.fillRect(4.4, -4.3, 1.2, 1.2);
  // Beak.
  ctx.fillStyle = "#ff9a3d";
  ctx.beginPath();
  ctx.moveTo(-3, 1);
  ctx.lineTo(3, 1);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fillRect(-2, 1, 4, 1);
}

function drawMummyEnemy(e) {
  const sway = Math.sin(e.a * 3) * 2;
  // Loose trailing bandage.
  ctx.strokeStyle = "#d9caa0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.quadraticCurveTo(-24 - sway, 12, -22 - sway * 2, 24);
  ctx.stroke();
  // Wrapped body.
  const wrap = ctx.createLinearGradient(-16, 0, 16, 0);
  wrap.addColorStop(0, "#fdf3d3");
  wrap.addColorStop(0.55, "#e8d9ae");
  wrap.addColorStop(1, "#9d8c60");
  roundRect(-16, -24, 32, 46, 9);
  ctx.fillStyle = wrap;
  ctx.fill();
  ctx.strokeStyle = "#241c14";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Bandage seams with highlight threads.
  ctx.save();
  roundRect(-16, -24, 32, 46, 9);
  ctx.clip();
  for (let y = -22; y < 22; y += 7) {
    const off = Math.abs(y / 7) % 2 ? 3 : -2;
    ctx.strokeStyle = "rgba(36,28,20,0.3)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, y + off);
    ctx.lineTo(16, y + off + 4);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, y + off - 1.5);
    ctx.lineTo(16, y + off + 2.5);
    ctx.stroke();
  }
  ctx.restore();
  // Eye slot with glowing eyes.
  ctx.save();
  roundRect(-12, -15, 24, 9, 4);
  ctx.fillStyle = "#1a130c";
  ctx.fill();
  ctx.shadowColor = "#ffd24a";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#ffd24a";
  ctx.beginPath();
  ctx.arc(-6, -10.5, 2.4, 0, Math.PI * 2);
  ctx.arc(6, -10.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSaucerEnemy(e) {
  glow(0, 10, 26, "#58d5c9", 0.25);
  // Glass dome with pilot, behind the hull rim.
  const dome = ctx.createRadialGradient(-5, -14, 2, 0, -8, 16);
  dome.addColorStop(0, "rgba(255,255,255,0.95)");
  dome.addColorStop(0.4, "rgba(201,251,255,0.75)");
  dome.addColorStop(1, "rgba(120,200,215,0.35)");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, -6, 14, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#79e08a";
  ctx.beginPath();
  ctx.arc(0, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10233d";
  ctx.beginPath();
  ctx.arc(-2.2, -11, 1.5, 0, Math.PI * 2);
  ctx.arc(2.2, -11, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -6, 12.5, Math.PI * 1.15, Math.PI * 1.6);
  ctx.stroke();
  // Hull.
  const hull = ctx.createLinearGradient(0, -8, 0, 16);
  hull.addColorStop(0, "#eafdff");
  hull.addColorStop(0.45, "#58d5c9");
  hull.addColorStop(1, "#0a3d4a");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 2, 29, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(10, 40, 50, 0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Specular streak.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(-9, -2.5, 12, 3, -0.12, 0, Math.PI * 2);
  ctx.fill();
  // Blinking running lights.
  for (let i = 0; i < 4; i++) {
    const on = Math.floor(e.a * 6 + i) % 4 === 0;
    ctx.save();
    if (on) {
      ctx.shadowColor = "#fff6a8";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 0;
    }
    ctx.fillStyle = on ? "#fff6a8" : "#10233d";
    ctx.beginPath();
    ctx.arc(-16.5 + i * 11, 7, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRobotEnemy(e) {
  // Antenna with blinking tip.
  ctx.strokeStyle = "#8798a8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, -29);
  ctx.stroke();
  const blink = Math.floor(e.a * 4) % 2 === 0;
  ctx.save();
  if (blink) {
    ctx.shadowColor = "#ff595e";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 0;
  }
  ctx.fillStyle = blink ? "#ff595e" : "#7a2a30";
  ctx.beginPath();
  ctx.arc(0, -31, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Brushed metal chassis.
  const metal = ctx.createLinearGradient(0, -20, 0, 18);
  metal.addColorStop(0, "#f4f9fc");
  metal.addColorStop(0.45, "#c2d0da");
  metal.addColorStop(1, "#5d6c79");
  roundRect(-19, -20, 38, 37, 8);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.strokeStyle = "#222a33";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  roundRect(-16, -17, 5, 28, 3);
  ctx.fill();
  // Visor with scanning eyes.
  roundRect(-13, -13, 26, 10, 4);
  ctx.fillStyle = "#0c1320";
  ctx.fill();
  const scan = Math.sin(e.a * 3) * 4;
  ctx.save();
  ctx.shadowColor = "#58d5c9";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#7df3e6";
  ctx.fillRect(-7.5 + scan, -11, 4, 6);
  ctx.fillRect(3.5 + scan, -11, 4, 6);
  ctx.restore();
  // Chest plate and rivets.
  roundRect(-10, 1, 20, 10, 3);
  ctx.fillStyle = "rgba(16, 27, 38, 0.35)";
  ctx.fill();
  ctx.fillStyle = "#f4cd54";
  ctx.fillRect(-7, 4, 14, 3);
  ctx.fillStyle = "#39434d";
  for (const [rx, ry] of [[-15, -16], [14, -16], [-15, 12], [14, 12]]) {
    ctx.beginPath();
    ctx.arc(rx + 0.5, ry + 0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBelzebutEnemy(e) {
  const flap = Math.sin(e.a * 6) * 4;
  // Bat wings.
  const wing = ctx.createLinearGradient(0, -18, 0, 18);
  wing.addColorStop(0, "#3c2358");
  wing.addColorStop(1, "#1c1029");
  for (const dir of [-1, 1]) {
    ctx.fillStyle = wing;
    ctx.strokeStyle = "#0e0816";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dir * 10, -6);
    ctx.quadraticCurveTo(dir * 28, -22 - flap, dir * 30, -2 - flap);
    ctx.quadraticCurveTo(dir * 27, 6, dir * 22, 4);
    ctx.quadraticCurveTo(dir * 20, 12, dir * 14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Body.
  const body = ctx.createRadialGradient(-5, -8, 3, 0, 0, 22);
  body.addColorStop(0, "#dcb1ff");
  body.addColorStop(0.5, "#b56dff");
  body.addColorStop(1, "#54258f");
  roundRect(-15, -16, 30, 34, 10);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "#241335";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Horns.
  const horn = ctx.createLinearGradient(0, -32, 0, -14);
  horn.addColorStop(0, "#ff8d92");
  horn.addColorStop(1, "#a3232c");
  ctx.fillStyle = horn;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 5, -14);
    ctx.quadraticCurveTo(dir * 14, -22, dir * 18, -31);
    ctx.quadraticCurveTo(dir * 10, -25, dir * 11, -13);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing slanted eyes.
  ctx.save();
  ctx.shadowColor = "#f4cd54";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#ffe07e";
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(-3, -4);
  ctx.lineTo(-10, -1.5);
  ctx.closePath();
  ctx.moveTo(10, -6);
  ctx.lineTo(3, -4);
  ctx.lineTo(10, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Grin with fangs.
  ctx.strokeStyle = "#241335";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 4, 7, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-5.2, 9);
  ctx.lineTo(-3.8, 13);
  ctx.lineTo(-2.4, 9.6);
  ctx.closePath();
  ctx.moveTo(5.2, 9);
  ctx.lineTo(3.8, 13);
  ctx.lineTo(2.4, 9.6);
  ctx.closePath();
  ctx.fill();
}

function drawOrbEnemy(e) {
  glow(0, 0, 44, "#b56dff", 0.35);
  const tilt = Math.sin(e.a) * 0.5;
  // Glassy body.
  const body = ctx.createRadialGradient(-7, -7, 2, 0, 0, 24);
  body.addColorStop(0, "#f3e3ff");
  body.addColorStop(0.45, "#b56dff");
  body.addColorStop(1, "#3c1670");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 23, 17, tilt, 0, Math.PI * 2);
  ctx.fill();
  // Pulsing inner core.
  ctx.save();
  ctx.globalAlpha = 0.55 + Math.sin(e.a * 7) * 0.25;
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 3, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Glass cap highlight.
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(-6, -7, 9, 4.5, tilt - 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Glowing orbit ring.
  ctx.save();
  ctx.shadowColor = "#f4cd54";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#f4cd54";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 29, Math.sin(e.a), Math.sin(e.a) + Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();
  // Angry eyes.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-7, -2, 4.4, 0, Math.PI * 2);
  ctx.arc(7, -2, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10151f";
  ctx.beginPath();
  ctx.arc(-6, -1.4, 2, 0, Math.PI * 2);
  ctx.arc(8, -1.4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2c1450";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.lineTo(-3, -5.4);
  ctx.moveTo(11, -8);
  ctx.lineTo(3, -5.4);
  ctx.stroke();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  if (player.invuln > 0 && Math.floor(levelTime * 12) % 2 === 0) ctx.globalAlpha = 0.55;
  if (player.grounded) {
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 27, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(player.facing, 1);
  drawRiseSpeedLines();
  drawPowerAura();
  const frame = getJackFrame();
  if (frame === "glide") drawParachute();
  const flashOn = powerFlashTime > 0 && Math.floor(levelTime * 18) % 2 === 0;
  ctx.shadowColor = "rgba(0,0,0,0.48)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 4;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(jackSprites[frame], -24, -34, 48, 60);
  if (flashOn) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = Math.floor(levelTime * 36) % 2 === 0 ? "#f4cd54" : "#58d5c9";
    ctx.fillRect(-24, -34, 48, 60);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = player.invuln > 0 && Math.floor(levelTime * 12) % 2 === 0 ? 0.55 : 1;
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.restore();
}

function getJackFrame() {
  const jumpHeld = keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW");
  if (!player.grounded && player.vy < -80) return "jump";
  if (!player.grounded && jumpHeld && player.vy >= 0) return "glide";
  if (!player.grounded) return Math.floor(levelTime * 10) % 2 === 0 ? "fall0" : "fall1";
  return Math.floor(levelTime * 5) % 2 === 0 ? "idle0" : "idle1";
}

function drawParachute() {
  ctx.save();
  const sway = Math.sin(levelTime * 6) * 3;
  ctx.translate(sway, -48);
  ctx.fillStyle = "#20151c";
  ctx.beginPath();
  ctx.arc(0, 0, 30, Math.PI, Math.PI * 2);
  ctx.lineTo(30, 2);
  ctx.lineTo(-30, 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f7f2df";
  ctx.beginPath();
  ctx.arc(0, 0, 27, Math.PI, Math.PI * 2);
  ctx.lineTo(27, 0);
  ctx.lineTo(-27, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e53d55";
  ctx.beginPath();
  ctx.moveTo(-27, 0);
  ctx.arc(0, 0, 27, Math.PI, Math.PI * 1.25);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.arc(0, 0, 27, Math.PI * 1.75, Math.PI * 2);
  ctx.lineTo(27, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#f7f2df";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-9 - sway * 0.2, 42);
  ctx.moveTo(0, -26);
  ctx.lineTo(0 - sway * 0.2, 42);
  ctx.moveTo(22, 0);
  ctx.lineTo(9 - sway * 0.2, 42);
  ctx.stroke();
  ctx.restore();
}

function drawPowerAura() {
  if (powerFlashTime <= 0) return;
  const pulse = 1 + Math.sin(levelTime * 28) * 0.12;
  ctx.save();
  ctx.globalAlpha = 0.45 + Math.sin(levelTime * 22) * 0.18;
  ctx.strokeStyle = Math.floor(levelTime * 16) % 2 === 0 ? "#f4cd54" : "#58d5c9";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34 * pulse, 46 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#f4cd54";
  ctx.beginPath();
  ctx.ellipse(0, 0, 42 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = "#f7f2df";
  for (let i = 0; i < 6; i++) {
    const a = levelTime * 6 + i * Math.PI / 3;
    const x = Math.cos(a) * 42;
    const y = Math.sin(a) * 46;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.restore();
}

function drawRiseSpeedLines() {
  const lift = clamp((-player.vy - 160) / 420, 0, 1);
  if (lift <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.28 + lift * 0.42;
  ctx.strokeStyle = "#f7f2df";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = -22 + i * 11 + Math.sin(levelTime * 18 + i) * 2;
    const y = 28 + i % 2 * 8;
    ctx.beginPath();
    ctx.moveTo(x, y + 24 * lift);
    ctx.lineTo(x - player.facing * 4, y + 4);
    ctx.stroke();
  }
  ctx.strokeStyle = "#58d5c9";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const x = -14 + i * 14;
    ctx.beginPath();
    ctx.moveTo(x, 36 + 18 * lift);
    ctx.lineTo(x, 18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const p of popups) {
    const t = p.life / p.max;
    const scale = 1 + (1 - t) * 0.25;
    const cartoon = p.text.includes("!");
    ctx.globalAlpha = Math.max(0, t);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (cartoon) ctx.rotate(Math.sin((1 - t) * Math.PI * 3) * 0.08);
    ctx.font = `900 ${Math.round(p.size * scale)}px Segoe UI, sans-serif`;
    ctx.lineWidth = cartoon ? 8 : 5;
    ctx.strokeStyle = "rgba(7, 10, 18, 0.9)";
    ctx.strokeText(p.text, 0, 0);
    if (cartoon) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f4cd54";
      ctx.strokeText(p.text, 0, 0);
    }
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawDebugOverlay() {
  const activeBombs = bombs.filter((b) => !b.taken).length;
  const lines = [
    `FPS ${Math.round(fps)}`,
    `STATE ${state}`,
    `ROUND ${level + 1} ${screens[level % screens.length].name}`,
    `PLAYER x${Math.round(player.x)} y${Math.round(player.y)} vx${Math.round(player.vx)} vy${Math.round(player.vy)}`,
    `BOMBS ${activeBombs}/${bombs.length}  ENEMIES ${enemies.length}  POWER ${powerups.length}`,
    `FEVER ${Math.round(feverMeter)} TIME ${feverTime.toFixed(1)}`,
    `AUDIO ${audioCtx ? audioCtx.state : "off"}`
  ];
  ctx.save();
  glassPanel(18, 82, 390, 136, 10, "#f4cd54");
  ctx.font = "700 14px Consolas, monospace";
  ctx.textBaseline = "top";
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? "#f4cd54" : "#d6e7ef";
    ctx.fillText(line, 30, 94 + i * 18);
  });
  ctx.restore();
}

function drawLevelClear() {
  const t = 1 - clearTime / 2.4;
  ctx.save();
  ctx.globalAlpha = 0.18 + Math.sin(levelTime * 18) * 0.08;
  ctx.fillStyle = "#f4cd54";
  ctx.fillRect(0, 64, W, H - 102);
  ctx.globalAlpha = 1;

  for (let i = 0; i < 18; i++) {
    const x = (i * 71 + t * 420) % W;
    const y = 110 + ((i * 53) % 470);
    ctx.fillStyle = i % 2 ? "#58d5c9" : "#ff7b5b";
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 8, y);
    ctx.closePath();
    ctx.fill();
  }

  glassPanel(W / 2 - 230, H / 2 - 94, 460, 166, 16, "#f4cd54");
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  const clearTitle = ctx.createLinearGradient(0, H / 2 - 80, 0, H / 2 - 28);
  clearTitle.addColorStop(0, "#fff6c8");
  clearTitle.addColorStop(0.55, "#f4cd54");
  clearTitle.addColorStop(1, "#c98f2a");
  ctx.fillStyle = clearTitle;
  ctx.font = "900 54px Segoe UI, sans-serif";
  ctx.fillText("ROUND CLEAR", W / 2, H / 2 - 34);
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#f7f2df";
  ctx.font = "800 24px Segoe UI, sans-serif";
  ctx.fillText(`BONUS ${clearBonus}`, W / 2, H / 2 + 14);
  ctx.fillStyle = "#58d5c9";
  ctx.font = "700 18px Segoe UI, sans-serif";
  ctx.fillText(`NEXT ROUND ${level + 2}`, W / 2, H / 2 + 48);
  ctx.restore();
}

function drawDeathOverlay() {
  const t = clamp(deathTime / 1.35, 0, 1);
  ctx.save();
  ctx.globalAlpha = 0.28 * t;
  ctx.fillStyle = "#ff595e";
  ctx.fillRect(0, 64, W, H - 102);
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 12;
  ctx.fillStyle = pendingGameOver ? "#ff7b5b" : "#f4cd54";
  ctx.font = "900 48px Segoe UI, sans-serif";
  ctx.fillText(pendingGameOver ? "GAME OVER" : "LIFE LOST", W / 2, H / 2 - 22);
  ctx.fillStyle = "#f7f2df";
  ctx.font = "800 20px Segoe UI, sans-serif";
  ctx.fillText(pendingGameOver ? "Recording score..." : `${lives} ${lives === 1 ? "life" : "lives"} remaining`, W / 2, H / 2 + 28);

  ctx.strokeStyle = "rgba(247, 242, 223, 0.65)";
  ctx.lineWidth = 3;
  const radius = 80 + (1 - t) * 180;
  ctx.beginPath();
  ctx.arc(player.x + player.w / 2, player.y + player.h / 2, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLevelIntro(screen) {
  const t = clamp(1 - introTime / 1.75, 0, 1);
  const slide = (1 - Math.min(1, t * 2.4)) * 90;
  ctx.save();
  ctx.globalAlpha = 0.58;
  ctx.fillStyle = "#070a12";
  ctx.fillRect(0, 64, W, H - 102);
  ctx.globalAlpha = 1;
  glassPanel(W / 2 - 300, H / 2 - 124, 600, 216, 18, screen.accent);

  ctx.textAlign = "center";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 10;
  ctx.fillStyle = screen.accent;
  ctx.font = "900 30px Segoe UI, sans-serif";
  ctx.fillText(`ROUND ${level + 1}`, W / 2, H / 2 - 78 - slide * 0.2);

  const introTitle = ctx.createLinearGradient(0, H / 2 - 62, 0, H / 2 - 4);
  introTitle.addColorStop(0, "#ffffff");
  introTitle.addColorStop(1, "#c3d2dd");
  ctx.save();
  ctx.globalAlpha = clamp(t * 2.4, 0, 1);
  ctx.fillStyle = introTitle;
  ctx.font = "900 64px Segoe UI, sans-serif";
  ctx.fillText(screen.name.toUpperCase(), W / 2, H / 2 - 12 + slide * 0.2);
  ctx.restore();

  ctx.fillStyle = "#58d5c9";
  ctx.font = "800 20px Segoe UI, sans-serif";
  ctx.fillText("GET READY", W / 2, H / 2 + 46);

  ctx.strokeStyle = screen.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, H / 2 + 72);
  ctx.lineTo(W / 2 + 220, H / 2 + 72);
  ctx.stroke();

  for (let i = 0; i < 10; i++) {
    const a = t * Math.PI * 2 + i * Math.PI / 5;
    const x = W / 2 + Math.cos(a) * (260 + Math.sin(levelTime * 5 + i) * 8);
    const y = H / 2 - 8 + Math.sin(a) * 96;
    ctx.fillStyle = i % 2 ? screen.accent : "#f4cd54";
    ctx.fillRect(x - 4, y - 4, 8, 8);
  }
  ctx.restore();
}

function overlay(title, subtitle) {
  const dim = ctx.createRadialGradient(W / 2, H * 0.34, 80, W / 2, H / 2, H);
  dim.addColorStop(0, "rgba(14, 20, 34, 0.55)");
  dim.addColorStop(1, "rgba(4, 6, 12, 0.82)");
  ctx.fillStyle = dim;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(244, 205, 84, 0.45)";
  ctx.shadowBlur = 26;
  const titleFill = ctx.createLinearGradient(0, 96, 0, 162);
  titleFill.addColorStop(0, "#fff8d4");
  titleFill.addColorStop(0.55, "#f4cd54");
  titleFill.addColorStop(1, "#bd831f");
  ctx.fillStyle = titleFill;
  ctx.font = "900 70px Segoe UI, sans-serif";
  ctx.fillText(title, W / 2, 156);
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#f7f2df";
  ctx.font = "700 26px Segoe UI, sans-serif";
  ctx.fillText(subtitle, W / 2, 206);
  ctx.restore();
  drawHighScoreTable(W / 2 - 235, 246, 470, title === "Game Over");
  ctx.textAlign = "left";
}

function drawHighScoreTable(x, y, w, showCurrent) {
  ctx.save();
  glassPanel(x, y, w, 318, 16, "#f4cd54");

  ctx.textAlign = "center";
  ctx.fillStyle = "#f4cd54";
  ctx.font = "900 26px Segoe UI, sans-serif";
  ctx.fillText("HIGH SCORES", x + w / 2, y + 32);

  ctx.textAlign = "left";
  ctx.font = "800 17px Consolas, monospace";
  ctx.fillStyle = "#58d5c9";
  ctx.fillText("RANK  NAME     SCORE    ROUND", x + 34, y + 66);

  const rows = highScores.length ? highScores : loadHighScores();
  for (let i = 0; i < 10; i++) {
    const row = rows[i];
    const yy = y + 94 + i * 24;
    const isYou = row && row.name === "YOU" && showCurrent && row.score === Math.floor(score);
    ctx.fillStyle = isYou ? "#f4cd54" : "#f7f2df";
    const rank = `${i + 1}`.padStart(2, "0");
    const name = row ? row.name.padEnd(3, " ") : "---";
    const scoreText = row ? `${row.score}`.padStart(7, " ") : "      0";
    const roundText = row ? `${row.round}`.padStart(2, " ") : " 0";
    ctx.fillText(`${rank}    ${name}   ${scoreText}     ${roundText}`, x + 42, yy);
  }

  if (showCurrent) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff7b5b";
    ctx.font = "800 17px Segoe UI, sans-serif";
    ctx.fillText(`YOUR SCORE ${Math.floor(score)}`, x + w / 2, y + 292);
  }
  ctx.restore();
}

function burst(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 50 + Math.random() * 170;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: 3 + Math.random() * 4, color, life: 0.45 + Math.random() * 0.35, max: 0.8 });
  }
}

function hitCircle(rect, cx, cy, r) {
  const px = clamp(cx, rect.x, rect.x + rect.w);
  const py = clamp(cy, rect.y, rect.y + rect.h);
  return Math.hypot(cx - px, cy - py) <= r;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

resetLevel();
requestAnimationFrame(loop);
