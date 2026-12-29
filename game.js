(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const titleOverlay = document.getElementById("titleOverlay");
  const instructionsOverlay = document.getElementById("instructionsOverlay");
  const levelsOverlay = document.getElementById("levelsOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const gameOverSummary = document.getElementById("gameOverSummary");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  const levelCompleteTitle = document.getElementById("levelCompleteTitle");
  const levelCompleteSummary = document.getElementById("levelCompleteSummary");

  const startBtn = document.getElementById("startBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const instructionsBackBtn = document.getElementById("instructionsBackBtn");
  const levelsBtn = document.getElementById("levelsBtn");
  const levelsBackBtn = document.getElementById("levelsBackBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const continueBtn = document.getElementById("continueBtn");
  const winRestartBtn = document.getElementById("winRestartBtn");
  const levelCompleteMenuBtn = document.getElementById("levelCompleteMenuBtn");
  const retryBtn = document.getElementById("retryBtn");
  const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
  const soundBtn = document.getElementById("soundBtn");
  const menuBtn = document.getElementById("menuBtn");
  const levelCards = document.querySelectorAll(".level-card");

  const hudLevel = document.getElementById("hudLevel");
  const hudParts = document.getElementById("hudParts");
  const hudScore = document.getElementById("hudScore");
  const hudTime = document.getElementById("hudTime");
  const hudStatus = document.getElementById("hudStatus");
  const selectedLevelLabel = document.getElementById("selectedLevelLabel");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const WALL = 40;
  const INTERACT_RADIUS = 56;

  const GameState = Object.freeze({
    TITLE: "TITLE",
    INSTRUCTIONS: "INSTRUCTIONS",
    LEVELS: "LEVELS",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
  });

  const keys = new Set();

  // Solid top-down obstacles per level
  const level1Obstacles = [
    { x: 90, y: 40, w: 170, h: 46, type: "shelf", label: "shelf" },
    { x: 700, y: 40, w: 170, h: 46, type: "shelf", label: "dresser" },
    { x: 185, y: 195, w: 135, h: 68, type: "table", angle: -0.06 },
    { x: 635, y: 180, w: 145, h: 90, type: "crib" },
    { x: 155, y: 375, w: 62, h: 56, type: "chair" },
    { x: 420, y: 350, w: 120, h: 54, type: "cabinet" },
    { x: 720, y: 370, w: 140, h: 48, type: "shelf" },
  ];

  function createLevel2Obstacles() {
    return [
      // Attic rafters / central pillars forming narrow horror pathways
      { x: 250, y: 110, w: 56, h: 145, type: "shelf" },
      { x: 654, y: 110, w: 56, h: 145, type: "shelf" },
      { x: 250, y: 340, w: 56, h: 120, type: "cabinet" },
      { x: 654, y: 340, w: 56, h: 120, type: "cabinet" },
      // Movable / shifting obstacles on clear tracks (wide gaps guaranteed)
      {
        x: 415, y: 165, w: 130, h: 42, type: "table",
        movable: true, axis: "x", base: 415, amp: 90, speed: 1.35, phase: 0,
      },
      {
        x: 415, y: 325, w: 130, h: 42, type: "crib",
        movable: true, axis: "x", base: 415, amp: 90, speed: 1.35, phase: Math.PI,
      },
      {
        x: 115, y: 245, w: 46, h: 86, type: "chair",
        movable: true, axis: "y", base: 245, amp: 68, speed: 1.45, phase: 0.6,
      },
      {
        x: 799, y: 245, w: 46, h: 86, type: "chair",
        movable: true, axis: "y", base: 245, amp: 68, speed: 1.45, phase: 3.7,
      },
    ];
  }

  let obstacles = level1Obstacles;

  function loadLevelObstacles(level) {
    obstacles = level === 2 ? createLevel2Obstacles() : level1Obstacles;
  }

  function updateMovableObstacles() {
    for (const obs of obstacles) {
      if (!obs.movable) continue;
      const offset = Math.sin(state.time * obs.speed + obs.phase) * obs.amp;
      if (obs.axis === "x") obs.x = obs.base + offset;
      else obs.y = obs.base + offset;
    }
  }

  // Non-blocking decorative scattered objects (keep pathways clear)
  const debris = [
    { x: 360, y: 145, type: "paper", rot: 0.3 },
    { x: 560, y: 135, type: "paper", rot: -0.45 },
    { x: 120, y: 280, type: "shards", rot: 0.2 },
    { x: 495, y: 255, type: "cloth", rot: 0.1 },
    { x: 310, y: 420, type: "paper", rot: -0.2 },
    { x: 630, y: 430, type: "shards", rot: 0.7 },
    { x: 830, y: 265, type: "book", rot: 0.4 },
    { x: 245, y: 128, type: "book", rot: -0.35 },
    { x: 525, y: 455, type: "book", rot: 0.15 },
  ];

  function createDollParts(level = 1) {
    if (level === 2) {
      return [
        { id: "head", label: "Porcelain Head", x: 125, y: 110, collected: false },
        { id: "left_arm", label: "Left Arm", x: 835, y: 110, collected: false },
        { id: "right_arm", label: "Right Arm", x: 125, y: 455, collected: false },
        { id: "left_leg", label: "Left Leg", x: 835, y: 455, collected: false },
        { id: "right_leg", label: "Right Leg", x: 480, y: 96, collected: false },
        { id: "torso", label: "Torso", x: 480, y: 450, collected: false },
        { id: "button_eye", label: "Button Eye", x: 365, y: 265, collected: false },
      ];
    }
    return [
      { id: "head", label: "Porcelain Head", x: 130, y: 135, collected: false },
      { id: "left_arm", label: "Left Arm", x: 825, y: 130, collected: false },
      { id: "right_arm", label: "Right Arm", x: 115, y: 315, collected: false },
      { id: "left_leg", label: "Left Leg", x: 355, y: 455, collected: false },
      { id: "right_leg", label: "Right Leg", x: 645, y: 315, collected: false },
      { id: "torso", label: "Torso", x: 480, y: 125, collected: false },
      { id: "button_eye", label: "Button Eye", x: 815, y: 455, collected: false },
    ];
  }

  function updatePartsHud() {
    if (!hudParts) return;
    const count = state.dollParts.filter((part) => part.collected).length;
    hudParts.textContent = `PARTS: ${count}/${state.dollParts.length}`;
  }

  function updateScoreHud() {
    if (!hudScore) return;
    hudScore.textContent = `SCORE: ${state.score}`;
  }

  function formatTime(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateTimeHud() {
    if (!hudTime) return;
    hudTime.textContent = `TIME: ${formatTime(state.timeRemaining)}`;
  }

  function updateAllHud() {
    updatePartsHud();
    updateScoreHud();
    updateTimeHud();
  }

  // Patrol waypoints positioned along clear open pathways
  const patrolPoints = [
    { x: 130, y: 140 },
    { x: 480, y: 130 },
    { x: 820, y: 140 },
    { x: 560, y: 270 },
    { x: 130, y: 315 },
    { x: 350, y: 455 },
    { x: 640, y: 455 },
    { x: 820, y: 315 },
  ];

  function createEnemy(level = 1) {
    const isL1 = level === 1;
    const isL2 = level === 2;
    return {
      x: 820,
      y: 140,
      vx: 0,
      vy: 0,
      radius: 17,
      patrolSpeed: isL1 ? 68 : isL2 ? 92 : 112,
      chaseSpeed: isL1 ? 105 : isL2 ? 136 : 162,
      detectRadius: isL1 ? 145 : isL2 ? 175 : 205,
      loseRadius: isL1 ? 200 : isL2 ? 240 : 275,
      mode: "PATROL",
      pattern: "SWEEP",
      patternTimer: 4.0,
      targetIndex: 3,
      switchTimer: isL1 ? 3.5 : 2.4,
      hitCooldown: 0,
      wobble: 0,
    };
  }

  const state = {
    mode: GameState.TITLE,
    soundEnabled: true,
    selectedLevel: 1,
    selectedLevelName: "The Nursery",
    levelCompleted: false,
    score: 0,
    timeRemaining: 90,
    time: 0,
    lastTimestamp: 0,
    player: {
      x: WIDTH * 0.5,
      y: HEIGHT * 0.54,
      vx: 0,
      vy: 0,
      speed: 230,
      radius: 16,
      dir: "down",
      walkCycle: 0,
      isMoving: false,
    },
    enemy: createEnemy(),
    dollParts: createDollParts(),
    nearbyPart: null,
    collectMessage: "",
    collectMessageTimer: 0,
    dust: createDustParticles(30),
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
    pauseOverlay.classList.toggle("hidden", target !== GameState.PAUSED);
    levelCompleteOverlay.classList.toggle("hidden", target !== GameState.LEVEL_COMPLETE);
    gameOverOverlay.classList.toggle("hidden", target !== GameState.GAME_OVER);
    pauseBtn.classList.toggle("hidden", target !== GameState.PLAYING);
    menuBtn.classList.toggle("hidden", target !== GameState.PLAYING);
  }

  function togglePause() {
    if (state.mode === GameState.PLAYING) {
      playClickSound();
      state.mode = GameState.PAUSED;
      hudStatus.textContent = "PAUSED";
      showOverlay(GameState.PAUSED);
    } else if (state.mode === GameState.PAUSED) {
      playClickSound();
      state.mode = GameState.PLAYING;
      hudStatus.textContent = state.enemy.mode === "CHASE" ? "DANGER!" : "ACTIVE";
      showOverlay(GameState.PLAYING);
    }
  }

  function triggerLevelComplete() {
    if (state.levelCompleted) return;
    state.levelCompleted = true;
    state.mode = GameState.LEVEL_COMPLETE;
    state.player.vx = 0;
    state.player.vy = 0;
    state.nearbyPart = null;

    const bonus = Math.ceil(state.timeRemaining) * 5;
    state.score += bonus;
    updateAllHud();

    const isLast = state.selectedLevel >= 3;
    levelCompleteTitle.textContent = isLast
      ? "ALL LEVELS COMPLETED!"
      : `LEVEL ${state.selectedLevel} COMPLETED`;
    levelCompleteSummary.textContent = `Score: ${state.score} (+${bonus} time bonus)`;
    continueBtn.textContent = isLast ? "PLAY AGAIN" : `CONTINUE TO LEVEL ${state.selectedLevel + 1}`;
    hudStatus.textContent = "COMPLETE";
    showOverlay(GameState.LEVEL_COMPLETE);
  }

  function continueToNextLevel() {
    if (state.selectedLevel < 3) {
      const next = state.selectedLevel + 1;
      const names = { 1: "The Nursery", 2: "The Attic", 3: "The Basement" };
      selectLevel(next, names[next]);
    } else {
      selectLevel(1, "The Nursery");
    }
    startGame();
  }

  function triggerGameOver(reason) {
    state.mode = GameState.GAME_OVER;
    state.player.vx = 0;
    state.player.vy = 0;
    state.nearbyPart = null;
    const count = state.dollParts.filter((item) => item.collected).length;
    const msg = reason || "The shadow caught you!";
    gameOverSummary.textContent = `${msg} Parts: ${count}/${state.dollParts.length} | Score: ${state.score}.`;
    hudStatus.textContent = "CAUGHT";
    showOverlay(GameState.GAME_OVER);
    playClickSound();
  }

  function createDustParticles(count) {
    return Array.from({ length: count }, () => ({
      x: WALL + Math.random() * (WIDTH - WALL * 2),
      y: WALL + Math.random() * (HEIGHT - WALL * 2),
      r: 0.7 + Math.random() * 1.8,
      speedY: -5 - Math.random() * 10,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.1 + Math.random() * 0.22,
    }));
  }

  function startGame() {
    playClickSound();
    keys.clear();
    state.mode = GameState.PLAYING;
    state.time = 0;
    state.lastTimestamp = 0;
    state.player.x = WIDTH * 0.5;
    state.player.y = HEIGHT * 0.54;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dir = "down";
    state.player.walkCycle = 0;
    state.player.isMoving = false;
    loadLevelObstacles(state.selectedLevel);
    state.enemy = createEnemy(state.selectedLevel);
    state.dollParts = createDollParts(state.selectedLevel);
    state.levelCompleted = false;
    state.score = 0;
    state.timeRemaining = state.selectedLevel === 1 ? 90 : state.selectedLevel === 2 ? 75 : 60;
    state.nearbyPart = null;
    state.collectMessage = "";
    state.collectMessageTimer = 0;
    updateAllHud();
    showOverlay(GameState.PLAYING);
    hudStatus.textContent = "ACTIVE";
  }

  function returnToTitle() {
    playClickSound();
    keys.clear();
    state.mode = GameState.TITLE;
    state.player.vx = 0;
    state.player.vy = 0;
    state.nearbyPart = null;
    state.collectMessage = "";
    state.collectMessageTimer = 0;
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

  function collectNearbyPart() {
    if (state.mode !== GameState.PLAYING) return;
    const part = state.nearbyPart;
    if (!part || part.collected) return;

    // Re-verify exact distance so items can never be collected from far away
    const dist = Math.hypot(state.player.x - part.x, state.player.y - part.y);
    if (dist > INTERACT_RADIUS) {
      state.nearbyPart = null;
      return;
    }

    part.collected = true;
    state.nearbyPart = null;
    state.score += 100;
    playClickSound();

    const collectedCount = state.dollParts.filter((item) => item.collected).length;
    if (collectedCount === state.dollParts.length) {
      triggerLevelComplete();
    } else {
      state.collectMessage = `Collected: ${part.label} (+100)`;
      state.collectMessageTimer = 2.4;
      updateAllHud();
    }
  }

  function handleKeyDown(event) {
    const code = event.code;
    const isMoveKey =
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "KeyW" ||
      code === "KeyA" ||
      code === "KeyS" ||
      code === "KeyD";

    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space" ||
      (isMoveKey && state.mode === GameState.PLAYING && !event.ctrlKey && !event.metaKey && !event.altKey)
    ) {
      event.preventDefault();
    }

    keys.add(code);

    if (state.mode === GameState.TITLE && (code === "Enter" || code === "Space")) {
      startGame();
    } else if (
      (state.mode === GameState.PLAYING || state.mode === GameState.PAUSED) &&
      code === "KeyP" &&
      !event.repeat
    ) {
      event.preventDefault();
      togglePause();
    } else if (code === "Escape" && state.mode !== GameState.TITLE) {
      returnToTitle();
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code);
  }

  function handleWindowBlur() {
    keys.clear();
  }

  function clampPlayerToRoom(p) {
    p.x = Math.max(WALL + p.radius, Math.min(WIDTH - WALL - p.radius, p.x));
    p.y = Math.max(WALL + p.radius, Math.min(HEIGHT - WALL - p.radius, p.y));
  }

  function resolveCircleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < circle.radius * circle.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = circle.radius - dist;
        circle.x += (dx / dist) * push;
        circle.y += (dy / dist) * push;
      } else {
        // Circle center is inside rect: push out along nearest edge
        const left = Math.abs(circle.x - rect.x);
        const right = Math.abs(rect.x + rect.w - circle.x);
        const top = Math.abs(circle.y - rect.y);
        const bottom = Math.abs(rect.y + rect.h - circle.y);
        const minEdge = Math.min(left, right, top, bottom);
        if (minEdge === left) circle.x = rect.x - circle.radius;
        else if (minEdge === right) circle.x = rect.x + rect.w + circle.radius;
        else if (minEdge === top) circle.y = rect.y - circle.radius;
        else circle.y = rect.y + rect.h + circle.radius;
      }
    }
  }

  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    // Liang-Barsky line segment vs AABB intersection
    const dx = x2 - x1;
    const dy = y2 - y1;
    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dx, x1 - rect.x],
      [dx, rect.x + rect.w - x1],
      [-dy, y1 - rect.y],
      [dy, rect.y + rect.h - y1],
    ];
    for (const [p, q] of checks) {
      if (p === 0) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    for (const obs of obstacles) {
      if (segmentIntersectsRect(x1, y1, x2, y2, obs)) return false;
    }
    return true;
  }

  function updateEnemy(dt) {
    const e = state.enemy;
    const p = state.player;
    e.wobble += dt * 4.2;
    if (e.hitCooldown > 0) e.hitCooldown = Math.max(0, e.hitCooldown - dt);

    const dxP = p.x - e.x;
    const dyP = p.y - e.y;
    const distP = Math.hypot(dxP, dyP);
    const canSeePlayer = hasLineOfSight(e.x, e.y, p.x, p.y);

    // Detect player only when nearby AND with clear line of sight (no detection through walls/furniture)
    if (e.mode === "PATROL" && distP < e.detectRadius && canSeePlayer) {
      e.mode = "CHASE";
      hudStatus.textContent = "DANGER!";
    } else if (e.mode === "CHASE" && (distP > e.loseRadius || !canSeePlayer)) {
      e.mode = "PATROL";
      const count = state.dollParts.filter((item) => item.collected).length;
      hudStatus.textContent = count === state.dollParts.length ? "COMPLETE" : "ACTIVE";
    }

    let targetX = e.x;
    let targetY = e.y;
    let speed = e.patrolSpeed;

    if (e.mode === "CHASE") {
      targetX = p.x;
      targetY = p.y;
      speed = e.chaseSpeed;
      // On Level 2+, cycle subtle movement patterns for unpredictable chases
      if (state.selectedLevel >= 2) {
        e.patternTimer -= dt;
        if (e.patternTimer <= 0) {
          const patterns = ["SWEEP", "STALK", "DASH"];
          e.pattern = patterns[(patterns.indexOf(e.pattern) + 1) % patterns.length];
          e.patternTimer = e.pattern === "DASH" ? 1.8 : 3.2;
        }
        if (e.pattern === "DASH") speed *= 1.18; // still slower than player (230)
      }
    } else {
      const wp = patrolPoints[e.targetIndex];
      targetX = wp.x;
      targetY = wp.y;
      e.switchTimer -= dt;
      if (Math.hypot(wp.x - e.x, wp.y - e.y) < 28 || e.switchTimer <= 0) {
        // Pick an unpredictable next waypoint
        let next = Math.floor(Math.random() * patrolPoints.length);
        if (next === e.targetIndex) next = (next + 1) % patrolPoints.length;
        e.targetIndex = next;
        e.switchTimer = (state.selectedLevel >= 2 ? 2.2 : 3.2) + Math.random() * 2.0;
      }
    }

    const dx = targetX - e.x;
    const dy = targetY - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    let desiredVx = (dx / dist) * speed;
    let desiredVy = (dy / dist) * speed;

    // Add gentle perpendicular weave during SWEEP pattern on Level 2+
    if (state.selectedLevel >= 2 && e.pattern === "SWEEP") {
      const sway = Math.sin(e.wobble * 1.4) * 32;
      desiredVx += (-dy / dist) * sway;
      desiredVy += (dx / dist) * sway;
    }

    // Smooth eerie steering
    const blend = 1 - Math.exp(-5.5 * dt);
    e.vx += (desiredVx - e.vx) * blend;
    e.vy += (desiredVy - e.vy) * blend;

    e.x += e.vx * dt;
    for (const obs of obstacles) resolveCircleRect(e, obs);
    e.y += e.vy * dt;
    for (const obs of obstacles) resolveCircleRect(e, obs);
    clampPlayerToRoom(e);

    // Reliable catch check with line-of-sight guard so walls/furniture never cause false hits
    if (distP < e.radius + p.radius - 2 && canSeePlayer) {
      triggerGameOver();
    }
  }

  function update(dt) {
    state.time += dt;

    // Update ambient dust particles
    for (const p of state.dust) {
      p.y += p.speedY * dt;
      p.x += Math.sin(state.time * 0.7 + p.drift) * 8 * dt;
      if (p.y < WALL) {
        p.y = HEIGHT - WALL;
        p.x = WALL + Math.random() * (WIDTH - WALL * 2);
      }
      if (p.x < WALL) p.x = WIDTH - WALL;
      if (p.x > WIDTH - WALL) p.x = WALL;
    }

    if (state.mode !== GameState.PLAYING) return;

    updateMovableObstacles();

    // Update countdown timer immediately
    const prevSec = Math.ceil(state.timeRemaining);
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (Math.ceil(state.timeRemaining) !== prevSec) {
      updateTimeHud();
    }
    if (state.timeRemaining <= 0) {
      triggerGameOver("Time ran out before you finished the doll.");
      return;
    }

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

    const targetVx = moveX * p.speed;
    const targetVy = moveY * p.speed;
    const accel = moveX !== 0 || moveY !== 0 ? 18 : 14;
    const blend = 1 - Math.exp(-accel * dt);
    p.vx += (targetVx - p.vx) * blend;
    p.vy += (targetVy - p.vy) * blend;

    if (Math.abs(p.vx) < 1 && moveX === 0) p.vx = 0;
    if (Math.abs(p.vy) < 1 && moveY === 0) p.vy = 0;

    p.isMoving = moveX !== 0 || moveY !== 0 || Math.hypot(p.vx, p.vy) > 12;

    if (p.isMoving) {
      p.walkCycle += dt * 11;
      if (Math.abs(moveX) > Math.abs(moveY)) {
        p.dir = moveX > 0 ? "right" : "left";
      } else {
        p.dir = moveY > 0 ? "down" : "up";
      }
    } else {
      // Smoothly return walk cycle toward neutral rest
      p.walkCycle *= 0.85;
    }

    // Move along X then resolve, then Y then resolve so player slides cleanly
    p.x += p.vx * dt;
    for (const obs of obstacles) resolveCircleRect(p, obs);
    clampPlayerToRoom(p);

    p.y += p.vy * dt;
    for (const obs of obstacles) resolveCircleRect(p, obs);
    clampPlayerToRoom(p);

    // Extra relaxation pass so player never gets wedged in tight corners
    for (const obs of obstacles) resolveCircleRect(p, obs);
    clampPlayerToRoom(p);

    // Update collection message timer
    if (state.collectMessageTimer > 0) {
      state.collectMessageTimer = Math.max(0, state.collectMessageTimer - dt);
    }

    // Automatically collect any uncollected doll part when player walks close
    for (const part of state.dollParts) {
      if (part.collected) continue;
      const dist = Math.hypot(p.x - part.x, p.y - part.y);
      if (dist <= p.radius + 20) {
        state.nearbyPart = part;
        collectNearbyPart();
        break;
      }
    }

    updateEnemy(dt);
  }

  function drawBackground() {
    // 1. Dark weathered wood floor
    ctx.fillStyle = "#1d171c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const plankH = 36;
    for (let y = WALL; y < HEIGHT - WALL; y += plankH) {
      const row = Math.floor(y / plankH);
      ctx.fillStyle = row % 2 === 0 ? "#241c21" : "#20191e";
      ctx.fillRect(WALL, y, WIDTH - WALL * 2, plankH - 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(WALL, y + plankH - 2, WIDTH - WALL * 2, 2);

      // Vertical plank seams
      ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
      ctx.lineWidth = 1.5;
      const offset = (row % 2) * 85;
      for (let x = WALL + offset; x < WIDTH - WALL; x += 170) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + plankH);
        ctx.stroke();
      }
    }

    // Subtle faded rug in center to anchor the clear main pathway
    ctx.save();
    ctx.fillStyle = "rgba(92, 34, 46, 0.28)";
    ctx.strokeStyle = "rgba(241, 231, 220, 0.08)";
    ctx.lineWidth = 2;
    ctx.fillRect(365, 200, 230, 125);
    ctx.strokeRect(373, 208, 214, 109);
    ctx.restore();

    // 2. Soft overhead light pool so pathways remain clearly visible
    const spotGrad = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.5,
      40,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      460
    );
    spotGrad.addColorStop(0, "rgba(241, 231, 220, 0.14)");
    spotGrad.addColorStop(0.55, "rgba(201, 74, 90, 0.04)");
    spotGrad.addColorStop(1, "rgba(0, 0, 0, 0.45)");
    ctx.fillStyle = spotGrad;
    ctx.fillRect(WALL, WALL, WIDTH - WALL * 2, HEIGHT - WALL * 2);

    // 3. Outer abandoned room walls
    ctx.fillStyle = "#120d13";
    ctx.fillRect(0, 0, WIDTH, WALL);
    ctx.fillRect(0, HEIGHT - WALL, WIDTH, WALL);
    ctx.fillRect(0, 0, WALL, HEIGHT);
    ctx.fillRect(WIDTH - WALL, 0, WALL, HEIGHT);

    // Inner wall border trim
    ctx.strokeStyle = "#4c3b46";
    ctx.lineWidth = 4;
    ctx.strokeRect(WALL, WALL, WIDTH - WALL * 2, HEIGHT - WALL * 2);

    // 4. Doors
    // Top wall: locked exit door
    ctx.fillStyle = "#3a2520";
    ctx.fillRect(WIDTH * 0.5 - 48, 8, 96, WALL - 8);
    ctx.strokeStyle = "#6c4a40";
    ctx.lineWidth = 2;
    ctx.strokeRect(WIDTH * 0.5 - 48, 8, 96, WALL - 8);
    ctx.fillStyle = "#c94a5a";
    ctx.beginPath();
    ctx.arc(WIDTH * 0.5 + 32, WALL - 12, 4, 0, Math.PI * 2);
    ctx.fill();

    // Left wall: ajar wooden doorway
    ctx.fillStyle = "#2b1c1a";
    ctx.fillRect(8, HEIGHT * 0.5 - 42, WALL - 8, 84);
    ctx.strokeStyle = "#5c3f37";
    ctx.strokeRect(8, HEIGHT * 0.5 - 42, WALL - 8, 84);

    // 5. Scattered non-blocking debris
    for (const d of debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      if (d.type === "paper") {
        ctx.fillStyle = "rgba(225, 212, 195, 0.35)";
        ctx.fillRect(-10, -7, 20, 14);
        ctx.fillStyle = "rgba(40, 30, 35, 0.3)";
        ctx.fillRect(-7, -3, 14, 2);
        ctx.fillRect(-7, 1, 10, 2);
      } else if (d.type === "book") {
        ctx.fillStyle = "#4e2a34";
        ctx.fillRect(-11, -8, 22, 16);
        ctx.fillStyle = "#d9c8b4";
        ctx.fillRect(-9, -6, 18, 12);
        ctx.fillStyle = "#4e2a34";
        ctx.fillRect(-11, -8, 4, 16);
      } else if (d.type === "shards") {
        ctx.fillStyle = "rgba(190, 220, 235, 0.32)";
        ctx.beginPath();
        ctx.moveTo(-8, 2);
        ctx.lineTo(0, -6);
        ctx.lineTo(5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(7, -3);
        ctx.lineTo(13, 2);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
      } else if (d.type === "cloth") {
        ctx.fillStyle = "rgba(130, 72, 82, 0.32)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 10, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Solid furniture & shelves
    for (const obs of obstacles) {
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(obs.x + 5, obs.y + 6, obs.w, obs.h);

      if (obs.type === "shelf") {
        ctx.fillStyle = "#3a2926";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#664d47";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        // Shelf slats
        ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
        ctx.beginPath();
        ctx.moveTo(obs.x + 8, obs.y + obs.h * 0.5);
        ctx.lineTo(obs.x + obs.w - 8, obs.y + obs.h * 0.5);
        ctx.stroke();
      } else if (obs.type === "table") {
        ctx.fillStyle = "#493129";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#7a5648";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        // Crack line across table
        ctx.strokeStyle = "#1d1310";
        ctx.beginPath();
        ctx.moveTo(obs.x + 28, obs.y);
        ctx.lineTo(obs.x + 48, obs.y + 32);
        ctx.lineTo(obs.x + 36, obs.y + obs.h);
        ctx.stroke();
      } else if (obs.type === "crib") {
        ctx.fillStyle = "#2b2226";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#6e5a5c";
        ctx.lineWidth = 3;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        // Crib bars
        ctx.strokeStyle = "#544548";
        ctx.lineWidth = 2;
        for (let bx = obs.x + 18; bx < obs.x + obs.w - 10; bx += 18) {
          ctx.beginPath();
          ctx.moveTo(bx, obs.y + 4);
          ctx.lineTo(bx, obs.y + obs.h - 4);
          ctx.stroke();
        }
      } else if (obs.type === "chair") {
        ctx.fillStyle = "#432e27";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#735449";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = "#281b18";
        ctx.fillRect(obs.x + 6, obs.y + 6, obs.w - 12, 12);
      } else if (obs.type === "cabinet") {
        ctx.fillStyle = "#35262b";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = "#5e464e";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.w * 0.5, obs.y);
        ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h);
        ctx.stroke();
      }
    }

    // 7. Distinct, creepy collectable doll parts (visually clear against the dark room)
    for (const part of state.dollParts) {
      if (part.collected) continue;
      const pulse = 0.78 + Math.sin(state.time * 3.6 + part.x * 0.04) * 0.22;
      const bob = Math.sin(state.time * 2.8 + part.y * 0.03) * 1.8;

      // Bright pulsing highlight aura so doll parts stand out clearly
      const glow = ctx.createRadialGradient(part.x, part.y, 2, part.x, part.y, 38);
      glow.addColorStop(0, `rgba(255, 242, 185, ${(0.72 * pulse).toFixed(2)})`);
      glow.addColorStop(0.5, `rgba(235, 90, 110, ${(0.42 * pulse).toFixed(2)})`);
      glow.addColorStop(1, "rgba(201, 74, 90, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(part.x, part.y, 38, 0, Math.PI * 2);
      ctx.fill();

      // Rotating crisp highlight ring
      ctx.save();
      ctx.translate(part.x, part.y);
      ctx.rotate(state.time * 1.2);
      ctx.strokeStyle = `rgba(255, 232, 160, ${(0.65 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 20 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.translate(part.x, part.y + bob);
      ctx.strokeStyle = "#c94a5a";
      ctx.lineWidth = 1.4;

      if (part.id === "head") {
        // Cracked porcelain doll head with hollow eye sockets
        ctx.fillStyle = "#f1e7dc";
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1a1014";
        ctx.beginPath();
        ctx.arc(-3.5, -1, 2.2, 0, Math.PI * 2);
        ctx.arc(3.5, -1, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#3a232b";
        ctx.beginPath();
        ctx.moveTo(4, -8);
        ctx.lineTo(1, -2);
        ctx.lineTo(4, 5);
        ctx.stroke();
      } else if (part.id === "left_arm" || part.id === "right_arm") {
        // Severed porcelain arm with crimson joint
        ctx.rotate(part.id === "left_arm" ? -0.45 : 0.45);
        ctx.fillStyle = "#eadfd4";
        ctx.beginPath();
        ctx.roundRect(-12, -3.5, 22, 7, 3);
        ctx.fill();
        ctx.stroke();
        // Fingers stub
        ctx.fillStyle = "#d8c8b8";
        ctx.beginPath();
        ctx.arc(10, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        // Raw socket end
        ctx.fillStyle = "#6e1f2c";
        ctx.beginPath();
        ctx.arc(-11, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (part.id === "left_leg" || part.id === "right_leg") {
        // Broken porcelain leg with boot
        ctx.rotate(part.id === "left_leg" ? 0.35 : -0.35);
        ctx.fillStyle = "#eadfd4";
        ctx.beginPath();
        ctx.roundRect(-12, -4, 20, 8, 3);
        ctx.fill();
        ctx.stroke();
        // Dark doll shoe
        ctx.fillStyle = "#2b1b21";
        ctx.beginPath();
        ctx.ellipse(9, 1, 5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Raw socket
        ctx.fillStyle = "#6e1f2c";
        ctx.beginPath();
        ctx.arc(-11, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (part.id === "torso") {
        // Torn crimson dress torso with exposed stitch seam
        ctx.fillStyle = "#8a2f3e";
        ctx.beginPath();
        ctx.moveTo(-7, -10);
        ctx.lineTo(7, -10);
        ctx.lineTo(11, 10);
        ctx.lineTo(-11, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Center seam / crack
        ctx.strokeStyle = "#f1e7dc";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.stroke();
      } else if (part.id === "button_eye") {
        // Glossy creepy stitched button eye
        ctx.fillStyle = "#191218";
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#c94a5a";
        ctx.beginPath();
        ctx.arc(-2.5, -2.5, 1.5, 0, Math.PI * 2);
        ctx.arc(2.5, -2.5, 1.5, 0, Math.PI * 2);
        ctx.arc(-2.5, 2.5, 1.5, 0, Math.PI * 2);
        ctx.arc(2.5, 2.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Label & [E] Collect prompt when player is nearby
      const dist = Math.hypot(state.player.x - part.x, state.player.y - part.y);
      if (state.nearbyPart === part && state.mode === GameState.PLAYING) {
        ctx.fillStyle = "rgba(18, 12, 20, 0.85)";
        ctx.strokeStyle = "#c94a5a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(part.x - 42, part.y - 40, 84, 20, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f1e7dc";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[E] Collect", part.x, part.y - 26);

        ctx.fillStyle = "rgba(241, 231, 220, 0.92)";
        ctx.font = "600 10px Segoe UI, sans-serif";
        ctx.fillText(part.label, part.x, part.y + 24);
      } else if (dist < 130) {
        ctx.fillStyle = "rgba(241, 231, 220, 0.88)";
        ctx.font = "600 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(part.label, part.x, part.y + 24);
      }
    }

    // On-screen interaction bar when near a collectable (if no toast is showing)
    if (state.mode === GameState.PLAYING && state.nearbyPart && state.collectMessageTimer <= 0) {
      const boxW = 300;
      const boxH = 32;
      const boxX = (WIDTH - boxW) * 0.5;
      const boxY = HEIGHT - 76;
      ctx.save();
      ctx.fillStyle = "rgba(18, 12, 20, 0.88)";
      ctx.strokeStyle = "rgba(241, 231, 220, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f1e7dc";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Press E to collect ${state.nearbyPart.label}`, WIDTH * 0.5, boxY + 20);
      ctx.restore();
    }

    // Collection toast message banner
    if (state.collectMessageTimer > 0 && state.collectMessage) {
      const alpha = Math.min(1, state.collectMessageTimer * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      const boxW = 320;
      const boxH = 34;
      const boxX = (WIDTH - boxW) * 0.5;
      const boxY = HEIGHT - 76;
      ctx.fillStyle = "rgba(18, 12, 20, 0.92)";
      ctx.strokeStyle = "#c94a5a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f1e7dc";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.collectMessage, WIDTH * 0.5, boxY + 21);
      ctx.restore();
    }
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
    const step = p.isMoving ? Math.sin(p.walkCycle) : 0;
    const bob = p.isMoving ? Math.abs(Math.sin(p.walkCycle)) * 2.2 : Math.sin(state.time * 2.4) * 0.6;
    const footSwing = step * 5.5;
    const armSwing = -step * 4.5;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y - bob);

    // Animated stepping feet
    ctx.fillStyle = "#2b1b21";
    if (p.dir === "left" || p.dir === "right") {
      ctx.beginPath();
      ctx.ellipse(footSwing, 7, 5.5, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(-footSwing, 7, 5.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-6, 7 + footSwing * 0.5, 4, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(6, 7 - footSwing * 0.5, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swinging porcelain arms
    ctx.fillStyle = "#eadfd4";
    if (p.dir === "left" || p.dir === "right") {
      ctx.beginPath();
      ctx.ellipse(armSwing, -2, 3.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-13, -3 + armSwing * 0.4, 3.5, 6.5, 0.15, 0, Math.PI * 2);
      ctx.ellipse(13, -3 - armSwing * 0.4, 3.5, 6.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dress / torso
    ctx.fillStyle = "#8a2f3e";
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-13, 6);
    ctx.lineTo(13, 6);
    ctx.closePath();
    ctx.fill();

    // Collar detail
    ctx.fillStyle = "#e6dcd0";
    ctx.beginPath();
    ctx.ellipse(0, -9, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Porcelain head
    ctx.fillStyle = "#f1e7dc";
    ctx.beginPath();
    ctx.arc(0, -18, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Hair & face by 4 directions
    if (p.dir === "up") {
      // Back of head (full hair)
      ctx.fillStyle = "#2b1c22";
      ctx.beginPath();
      ctx.arc(0, -18, 10.8, 0, Math.PI * 2);
      ctx.fill();
      // Subtle hair bow
      ctx.fillStyle = "#c94a5a";
      ctx.beginPath();
      ctx.arc(-4, -10, 3, 0, Math.PI * 2);
      ctx.arc(4, -10, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hair fringe
      ctx.fillStyle = "#2b1c22";
      ctx.beginPath();
      ctx.arc(0, -21, 10.2, Math.PI, Math.PI * 2);
      ctx.fill();

      // Crack on porcelain face
      ctx.strokeStyle = "#3a232b";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(4, -26);
      ctx.lineTo(1, -20);
      ctx.lineTo(4, -15);
      ctx.stroke();

      // Button eyes positioned by direction
      const eyeX = p.dir === "left" ? -3.5 : p.dir === "right" ? 3.5 : 0;
      ctx.fillStyle = "#1b141c";
      if (p.dir === "down") {
        ctx.beginPath();
        ctx.arc(-3.5, -17.5, 2, 0, Math.PI * 2);
        ctx.arc(3.5, -17.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(eyeX, -17.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stitched mouth
      ctx.strokeStyle = "#3a232b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(eyeX - 2.5, -12.5);
      ctx.lineTo(eyeX + 2.5, -12.5);
      ctx.stroke();
    }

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

  function drawEnemy() {
    const e = state.enemy;
    const isChasing = e.mode === "CHASE";
    const pulse = 0.7 + Math.sin(e.wobble * 1.6) * 0.3;

    // Subtle detection aura when chasing
    if (isChasing) {
      const aura = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, 68);
      aura.addColorStop(0, "rgba(201, 74, 90, 0.35)");
      aura.addColorStop(1, "rgba(201, 74, 90, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 68, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 10, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(e.wobble) * 2.5);

    // Tattered shadow cloak
    ctx.fillStyle = isChasing ? "#2a0e18" : "#160d18";
    ctx.strokeStyle = isChasing ? "#c94a5a" : "#5e3d4f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-17, 10);
    ctx.lineTo(-8, 5);
    ctx.lineTo(0, 12);
    ctx.lineTo(8, 5);
    ctx.lineTo(17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pale cracked mask head
    ctx.fillStyle = "#dfd4c8";
    ctx.beginPath();
    ctx.ellipse(0, -14, 9.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing eyes (dim amber when patrolling, bright crimson when chasing)
    ctx.fillStyle = isChasing
      ? `rgba(255, 65, 85, ${(0.8 + pulse * 0.2).toFixed(2)})`
      : `rgba(220, 160, 100, ${(0.65 + pulse * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-3.5, -15, isChasing ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.arc(3.5, -15, isChasing ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Hollow jagged mouth
    ctx.strokeStyle = "#1b0d12";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(-1.5, -7);
    ctx.lineTo(1.5, -9);
    ctx.lineTo(4, -7);
    ctx.stroke();

    ctx.restore();
  }

  function drawLevel1Tips() {
    if (state.mode !== GameState.PLAYING || state.selectedLevel !== 1) return;
    const collected = state.dollParts.filter((item) => item.collected).length;
    if (collected === state.dollParts.length) return;

    const tip =
      collected === 0
        ? "TIP: Move with WASD / Arrows  •  Walk over glowing parts to collect  •  Avoid the shadow"
        : `TIP: Great! Find the remaining ${state.dollParts.length - collected} doll parts before time runs out.`;

    ctx.save();
    ctx.fillStyle = "rgba(18, 12, 20, 0.72)";
    ctx.beginPath();
    ctx.roundRect(WIDTH * 0.5 - 300, 48, 600, 26, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(241, 231, 220, 0.88)";
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(tip, WIDTH * 0.5, 65);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawBackground();
    drawBrokenDoll();
    drawEnemy();
    drawDust();
    drawVignette();
    drawLevel1Tips();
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
  pauseBtn.addEventListener("click", togglePause);
  resumeBtn.addEventListener("click", togglePause);
  pauseMenuBtn.addEventListener("click", returnToTitle);
  continueBtn.addEventListener("click", continueToNextLevel);
  winRestartBtn.addEventListener("click", startGame);
  levelCompleteMenuBtn.addEventListener("click", returnToTitle);
  retryBtn.addEventListener("click", startGame);
  gameOverMenuBtn.addEventListener("click", returnToTitle);
  soundBtn.addEventListener("click", toggleSound);
  menuBtn.addEventListener("click", returnToTitle);
  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectLevel(Number(card.dataset.level), card.dataset.name);
    });
  });

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);

  requestAnimationFrame(loop);
})();
