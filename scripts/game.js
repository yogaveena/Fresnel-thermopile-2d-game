(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startBtn = document.getElementById("startBtn");

  const W = canvas.width;
  const H = canvas.height;
  const keys = new Set();

  const player = new Player(W, H);
  const thermopile = new Thermopile(W, H);
  const energy = new EnergySystem(W, H);
  const enemies = new EnemyManager(W, H);
  const hud = new HUD();

  const state = {
    running: false,
    paused: false,
    score: 0,
    powerMw: 0,
    tempC: 25,
    sunAngle: 0,
    lastTime: 0,
    levelIndex: 0,
  };

  function currentLevel() {
    return window.GameLevels[state.levelIndex] || window.GameLevels[0];
  }

  function resetGame() {
    state.score = 0;
    state.powerMw = 0;
    state.tempC = 25;
    state.sunAngle = 0;
    state.levelIndex = 0;
    state.paused = false;

    const lvl = currentLevel();
    player.reset();
    thermopile.reset(lvl.thermopileSpeed);
    energy.reset();
    enemies.reset();
    hud.update(0, 0, 25);
  }

  function update(dt) {
    if (!state.running || state.paused) return;

    const lvl = currentLevel();
    state.sunAngle += dt * 0.45;

    player.update(dt, keys);
    thermopile.update(dt);
    energy.update(dt, state.sunAngle, lvl.rayInterval);
    enemies.update(dt, lvl.enemySpawnInterval);

    const { framePower, scoreDelta } = Collision.resolve(energy, player, thermopile, enemies);
    state.score += scoreDelta;
    state.powerMw = state.powerMw * 0.9 + framePower * 12 * 0.1;
    state.tempC = 25 + thermopile.heat * 115;

    if (state.score >= lvl.targetScore && state.levelIndex < window.GameLevels.length - 1) {
      state.levelIndex += 1;
      const nextLvl = currentLevel();
      thermopile.vx = Math.sign(thermopile.vx) * nextLvl.thermopileSpeed;
    }

    hud.update(state.powerMw, state.score, state.tempC);
  }

  function draw() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#0b1530");
    bgGrad.addColorStop(1, "#070b17");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    enemies.draw(ctx);
    energy.draw(ctx);
    player.draw(ctx);
    thermopile.draw(ctx);

    if (state.paused) {
      ctx.fillStyle = "rgba(7, 11, 23, 0.55)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffb703";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", W / 2, H / 2);
    }
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space" && state.running) {
      e.preventDefault();
      state.paused = !state.paused;
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener("mousemove", (e) => {
    if (!state.running || state.paused) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    player.x = Math.max(
      player.width * 0.5 + 16,
      Math.min(W - player.width * 0.5 - 16, (e.clientX - rect.left) * scaleX)
    );
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.running || state.paused) return;
      e.preventDefault();
      player.tilt = Math.max(-0.55, Math.min(0.55, player.tilt + e.deltaY * 0.001));
    },
    { passive: false }
  );

  startBtn.addEventListener("click", () => {
    resetGame();
    state.running = true;
    overlay.classList.add("hidden");
  });

  draw();
  requestAnimationFrame(loop);
})();
