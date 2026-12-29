(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const titleOverlay = document.getElementById("titleOverlay");
  const instructionsOverlay = document.getElementById("instructionsOverlay");
  const levelsOverlay = document.getElementById("levelsOverlay");

  const startBtn = document.getElementById("startBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const instructionsBackBtn = document.getElementById("instructionsBackBtn");
  const levelsBtn = document.getElementById("levelsBtn");
  const levelsBackBtn = document.getElementById("levelsBackBtn");
  const soundBtn = document.getElementById("soundBtn");
  const menuBtn = document.getElementById("menuBtn");
  const levelCards = document.querySelectorAll(".level-card");

  const hudLevel = document.getElementById("hudLevel");
  const hudStatus = document.getElementById("hudStatus");
  const selectedLevelLabel = document.getElementById("selectedLevelLabel");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const FLOOR_Y = HEIGHT - 84;

  const GameState = Object.freeze({
    TITLE: "TITLE",
    INSTRUCTIONS: "INSTRUCTIONS",
    LEVELS: "LEVELS",
    PLAYING: "PLAYING",
  });

  const keys = new Set();

  const state = {
    mode: GameState.TITLE,
    soundEnabled: true,
    selectedLevel: 1,
    selectedLevelName: "The Nursery",
    time: 0,
    lastTimestamp: 0,
    player: {
      x: WIDTH * 0.5,
      y: FLOOR_Y,
      vx: 0,
      vy: 0,
      speed: 250,
      radius: 24,
      facing: 1,
    },
    dust: createDustParticles(28),
  };

  let audioCtx = null;

  function playClickSound() {
    if (!state.soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(75, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.09);
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  function showOverlay(target) {
    titleOverlay.classList.toggle("hidden", target !== GameState.TITLE);
    instructionsOverlay.classList.toggle("hidden", target !== GameState.INSTRUCTIONS);
    levelsOverlay.classList.toggle("hidden", target !== GameState.LEVELS);
    menuBtn.classList.toggle("hidden", target !== GameState.PLAYING);
  }

  function createDustParticles(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * FLOOR_Y,
      r: 0.8 + Math.random() * 2.2,
      speedY: -8 - Math.random() * 14,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.28,
    }));
  }

  function startGame() {
    playClickSound();
    state.mode = GameState.PLAYING;
    state.player.x = WIDTH * 0.5;
    state.player.y = FLOOR_Y;
    state.player.vx = 0;
    state.player.vy = 0;
    showOverlay(GameState.PLAYING);
    hudStatus.textContent = "ACTIVE";
  }

  function returnToTitle() {
    playClickSound();
    state.mode = GameState.TITLE;
    showOverlay(GameState.TITLE);
    hudStatus.textContent = "READY";
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    soundBtn.textContent = state.soundEnabled ? "SOUND: ON" : "SOUND: OFF";
    soundBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    if (state.soundEnabled) playClickSound();
  }

  function selectLevel(levelNum, levelName) {
    playClickSound();
    state.selectedLevel = levelNum;
    state.selectedLevelName = levelName;
    hudLevel.textContent = `LVL ${levelNum}: ${levelName.replace(/^The\s+/i, "").toUpperCase()}`;
    selectedLevelLabel.innerHTML = `Selected: Level ${levelNum} &mdash; ${levelName}`;
    levelCards.forEach((card) => {
      card.classList.toggle("active", Number(card.dataset.level) === levelNum);
    });
  }

  function handleKeyDown(event) {
    const code = event.code;
    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space"
    ) {
      event.preventDefault();
    }

    keys.add(code);

    if (state.mode === GameState.TITLE && (code === "Enter" || code === "Space")) {
      startGame();
    } else if (code === "Escape" && state.mode !== GameState.TITLE) {
      returnToTitle();
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code);
  }

  function update(dt) {
    state.time += dt;

    // Update ambient dust particles
    for (const p of state.dust) {
      p.y += p.speedY * dt;
      p.x += Math.sin(state.time * 0.7 + p.drift) * 10 * dt;
      if (p.y < -10) {
        p.y = FLOOR_Y + 8;
        p.x = Math.random() * WIDTH;
      }
      if (p.x < -10) p.x = WIDTH + 10;
      if (p.x > WIDTH + 10) p.x = -10;
    }

    if (state.mode !== GameState.PLAYING) return;

    const p = state.player;
    let moveX = 0;
    let moveY = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;

    if (moveX !== 0 && moveY !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveY *= inv;
    }

    p.vx = moveX * p.speed;
    p.vy = moveY * p.speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (moveX !== 0) {
      p.facing = moveX > 0 ? 1 : -1;
    }

    // Keep player inside single-screen bounds
    const marginX = 48;
    const minY = 120;
    const maxY = FLOOR_Y;
    p.x = Math.max(marginX, Math.min(WIDTH - marginX, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));
  }

  function drawBackground() {
    // Wall backdrop gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wallGrad.addColorStop(0, "#17111a");
    wallGrad.addColorStop(0.65, "#231926");
    wallGrad.addColorStop(1, "#18111b");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, WIDTH, FLOOR_Y);

    // Subtle overhead spotlight cone
    const spotGrad = ctx.createRadialGradient(
      WIDTH * 0.5,
      -40,
      30,
      WIDTH * 0.5,
      HEIGHT * 0.52,
      460
    );
    spotGrad.addColorStop(0, "rgba(241, 231, 220, 0.14)");
    spotGrad.addColorStop(0.5, "rgba(201, 74, 90, 0.05)");
    spotGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = spotGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Floor boards
    const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, HEIGHT);
    floorGrad.addColorStop(0, "#2a1f24");
    floorGrad.addColorStop(1, "#140e12");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);

    // Floor trim line
    ctx.strokeStyle = "rgba(241, 231, 220, 0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(WIDTH, FLOOR_Y);
    ctx.stroke();

    // Perspective plank lines
    ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
    ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) {
      const topX = WIDTH * 0.5 + i * 110;
      const botX = WIDTH * 0.5 + i * 195;
      ctx.beginPath();
      ctx.moveTo(topX, FLOOR_Y);
      ctx.lineTo(botX, HEIGHT);
      ctx.stroke();
    }

    // Subtle porcelain crack motif in center background
    ctx.save();
    ctx.strokeStyle = "rgba(241, 231, 220, 0.045)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(WIDTH * 0.5, 42);
    ctx.lineTo(WIDTH * 0.5 - 18, 130);
    ctx.lineTo(WIDTH * 0.5 + 14, 210);
    ctx.lineTo(WIDTH * 0.5 - 8, 300);
    ctx.stroke();
    ctx.restore();
  }

  function drawDust() {
    for (const p of state.dust) {
      ctx.fillStyle = `rgba(241, 231, 220, ${p.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBrokenDoll() {
    const p = state.player;
    const isMoving = Math.abs(p.vx) > 1 || Math.abs(p.vy) > 1;
    const bob = isMoving ? Math.sin(state.time * 12) * 3 : Math.sin(state.time * 2.5) * 1.5;
    const tilt = isMoving ? (p.vx / p.speed) * 0.08 : Math.sin(state.time * 1.7) * 0.02;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y - 34 + bob);
    ctx.rotate(tilt);

    // Dress / body
    ctx.fillStyle = "#8a2f3e";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-22, 30);
    ctx.lineTo(22, 30);
    ctx.closePath();
    ctx.fill();

    // Dress collar
    ctx.fillStyle = "#e6dcd0";
    ctx.beginPath();
    ctx.ellipse(0, -8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Porcelain head
    ctx.fillStyle = "#f1e7dc";
    ctx.beginPath();
    ctx.arc(0, -28, 18, 0, Math.PI * 2);
    ctx.fill();

    // Crack on head
    ctx.strokeStyle = "#3a232b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -45);
    ctx.lineTo(2, -37);
    ctx.lineTo(7, -31);
    ctx.lineTo(3, -24);
    ctx.stroke();

    // Eyes (button eye + hollow eye)
    const eyeOffsetX = p.facing * 2;
    ctx.fillStyle = "#1b141c";
    ctx.beginPath();
    ctx.arc(-6 + eyeOffsetX, -29, 3.2, 0, Math.PI * 2);
    ctx.arc(6 + eyeOffsetX, -29, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle glint in left eye
    ctx.fillStyle = "#f1e7dc";
    ctx.beginPath();
    ctx.arc(-7 + eyeOffsetX, -30, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Stitched mouth
    ctx.strokeStyle = "#3a232b";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5 + eyeOffsetX, -20);
    ctx.lineTo(5 + eyeOffsetX, -20);
    ctx.stroke();

    ctx.restore();
  }

  function drawVignette() {
    const vig = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.25,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.62
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(8, 5, 10, 0.58)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawBackground();
    drawBrokenDoll();
    drawDust();
    drawVignette();
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(loop);
  }

  startBtn.addEventListener("click", startGame);
  instructionsBtn.addEventListener("click", () => {
    playClickSound();
    state.mode = GameState.INSTRUCTIONS;
    showOverlay(GameState.INSTRUCTIONS);
  });
  instructionsBackBtn.addEventListener("click", returnToTitle);
  levelsBtn.addEventListener("click", () => {
    playClickSound();
    state.mode = GameState.LEVELS;
    showOverlay(GameState.LEVELS);
  });
  levelsBackBtn.addEventListener("click", returnToTitle);
  soundBtn.addEventListener("click", toggleSound);
  menuBtn.addEventListener("click", returnToTitle);
  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectLevel(Number(card.dataset.level), card.dataset.name);
    });
  });

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);

  requestAnimationFrame(loop);
})();
