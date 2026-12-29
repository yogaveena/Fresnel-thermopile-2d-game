(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const menuBgCanvas = document.getElementById("menuBgCanvas");
  const menuCtx = menuBgCanvas.getContext("2d");
  const overlay = document.getElementById("overlay");

  const mainMenuPanel = document.getElementById("mainMenuPanel");
  const levelPanel = document.getElementById("levelPanel");
  const instructionsPanel = document.getElementById("instructionsPanel");
  const levelList = document.getElementById("levelList");

  const playBtn = document.getElementById("playBtn");
  const levelSelectBtn = document.getElementById("levelSelectBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const exitBtn = document.getElementById("exitBtn");
  const levelBackBtn = document.getElementById("levelBackBtn");
  const instructionsBackBtn = document.getElementById("instructionsBackBtn");
  const tutorialBanner = document.getElementById("tutorialBanner");
  const tutorialText = document.getElementById("tutorialText");
  const tutorialSkipBtn = document.getElementById("tutorialSkipBtn");

  const W = canvas.width;
  const H = canvas.height;
  const keys = new Set();

  const environment = new LighthouseEnvironment(W, H);
  const beaconPrisms = new BeaconPrismManager();
  const player = new Player(W, H);
  const character = new Character(W, H);
  const thermopile = new Thermopile(W, H);
  const energy = new EnergySystem(W, H);
  const enemies = new EnemyManager(W, H);
  const hud = new HUD();

  const state = {
    running: false,
    paused: false,
    score: 0,
    powerMw: 0,
    energyCollected: 0,
    tempC: 25,
    sunAngle: 0,
    lastTime: 0,
    levelIndex: 0,
    tutorialStep: 0,
    tutorialDone: false,
  };

  const tutorialSteps = [
    "1/5 Movement: Use A / D or Arrow Keys to move, and W / Up Arrow to jump.",
    "2/5 Prism Rotation: Click any crystal prism to activate and rotate its light beam.",
    "3/5 Heat Gradients: Amber zones are hot and cyan zones are cold—use them to power the thermopile.",
    "4/5 Energy Harvesting: Collect glowing energy tokens and cooling embers before they fade!",
    "5/5 Door Activation: Walk up to the locked auxiliary door to transfer energy and open it.",
  ];

  function updateTutorialUI() {
    if (state.tutorialDone || state.levelIndex !== 0) {
      tutorialBanner.classList.add("hidden");
      return;
    }
    tutorialBanner.classList.remove("hidden");
    tutorialText.textContent = tutorialSteps[state.tutorialStep];
  }

  function advanceTutorial(stepIndex) {
    if (state.tutorialDone || state.tutorialStep !== stepIndex) return;
    state.tutorialStep += 1;
    if (state.tutorialStep >= tutorialSteps.length) {
      state.tutorialDone = true;
    }
    updateTutorialUI();
  }

  function currentLevel() {
    return window.GameLevels[state.levelIndex] || window.GameLevels[0];
  }

  function resetGame() {
    state.score = 0;
    state.powerMw = 0;
    state.energyCollected = 0;
    state.tempC = 25;
    state.sunAngle = 0;
    state.levelIndex = 0;
    state.paused = false;
    state.tutorialStep = 0;
    state.tutorialDone = false;
    updateTutorialUI();

    const lvl = currentLevel();
    environment.resetDoors(lvl.doorCount ?? 2);
    beaconPrisms.reset();
    player.reset();
    character.reset();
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
    character.update(dt, keys, environment);
    const gradientPower = thermopile.update(dt, energy);
    energy.update(dt, state.sunAngle, lvl.rayInterval);
    if (lvl.enemySpawnInterval > 0) {
      enemies.update(dt, lvl.enemySpawnInterval);
    }
    if (lvl.fogEnabled) {
      beaconPrisms.updateBands(dt, W);
    }
    let windForce = 0;
    if (lvl.windEnabled) {
      enemies.updateWind(dt);
      windForce = enemies.getWindForce();
      if (windForce !== 0) {
        for (const r of energy.rays) {
          r.vx += windForce * 0.4 * dt;
        }
      }
    }
    energy.updateTokensOnPlatforms(dt, environment, windForce);

    const { framePower, scoreDelta } = Collision.resolve(energy, player, thermopile, enemies);

    // Spawn glowing energy tokens from active thermopile nodes
    if (thermopile.deltaT >= 15) {
      energy.tokenTimer += dt;
      if (energy.tokenTimer >= 1.4) {
        energy.tokenTimer = 0;
        const nodes = thermopile.getNodes();
        energy.spawnToken(nodes.hot.x, nodes.hot.y);
      }
    }

    const harvested = Collision.collectTokens(energy, character);
    const emberEnergy = Collision.collectEmbers(energy, character);

    energy.emberTimer += dt;
    if (energy.emberTimer >= (lvl.emberInterval ?? 3.2)) {
      energy.emberTimer = 0;
      energy.spawnEmber(environment.platforms);
    }

    state.energyCollected += harvested + emberEnergy;
    const energyUsed = environment.transferEnergyToDoor(character, state.energyCollected);
    state.energyCollected -= energyUsed;
    environment.updateDoors(dt);
    state.score += scoreDelta + (harvested + emberEnergy) * 2 + energyUsed * 5 + Math.round(gradientPower * dt * 2);
    state.powerMw = state.powerMw * 0.9 + (framePower + gradientPower) * 12 * 0.1;
    state.tempC = thermopile.hotTemp;

    if (state.score >= lvl.targetScore && state.levelIndex < window.GameLevels.length - 1) {
      state.levelIndex += 1;
      const nextLvl = currentLevel();
      thermopile.vx = Math.sign(thermopile.vx) * nextLvl.thermopileSpeed;
    }

    hud.update(state.powerMw, state.score, state.tempC, state.energyCollected);

    // Interactive tutorial progression
    if (!state.tutorialDone && state.levelIndex === 0) {
      if (state.tutorialStep === 0 && (Math.abs(character.vx) > 5 || !character.grounded)) {
        advanceTutorial(0);
      } else if (state.tutorialStep === 2 && Math.abs(energy.getHeatAt(character.x, character.y)) > 0.15) {
        advanceTutorial(2);
      } else if (state.tutorialStep === 3 && state.energyCollected > 0) {
        advanceTutorial(3);
      } else if (state.tutorialStep === 4 && environment.getActiveDoors().some((d) => d.unlocked)) {
        advanceTutorial(4);
      }
    }
  }

  function draw() {
    environment.draw(ctx, state.lastTime / 1000);
    environment.drawSafeZones(ctx);
    environment.drawSeaFog(ctx, state.lastTime / 1000);
    energy.drawHeatZones(ctx, character);
    beaconPrisms.draw(ctx, state.lastTime / 1000, currentLevel().fogEnabled);

    enemies.draw(ctx);
    if (currentLevel().windEnabled) {
      enemies.drawWind(ctx);
    }
    energy.draw(ctx);
    player.draw(ctx);
    character.draw(ctx);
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

  function showPanel(panel) {
    mainMenuPanel.classList.add("hidden");
    levelPanel.classList.add("hidden");
    instructionsPanel.classList.add("hidden");
    panel.classList.remove("hidden");
  }

  function startLevel(index = 0) {
    resetGame();
    state.levelIndex = index;
    const lvl = currentLevel();
    thermopile.reset(lvl.thermopileSpeed);
    state.running = true;
    overlay.classList.add("hidden");
  }

  function buildLevelList() {
    levelList.innerHTML = "";
    window.GameLevels.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-card";
      btn.innerHTML = `<span><strong>Level ${lvl.id}:</strong> ${lvl.name}</span><span>Target: ${lvl.targetScore}</span>`;
      btn.addEventListener("click", () => startLevel(idx));
      levelList.appendChild(btn);
    });
  }

  function drawMenuBackground(timeSec) {
    if (overlay.classList.contains("hidden")) return;

    // Twilight coastal sky
    const sky = menuCtx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b1938");
    sky.addColorStop(0.55, "#1b3b6f");
    sky.addColorStop(1, "#f4a261");
    menuCtx.fillStyle = sky;
    menuCtx.fillRect(0, 0, W, H);

    // Stars
    menuCtx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197) % W);
      const sy = ((i * 89) % (H * 0.45));
      menuCtx.fillRect(sx, sy, 2, 2);
    }

    // Coastal cliff & lighthouse on the right
    menuCtx.fillStyle = "#121c33";
    menuCtx.beginPath();
    menuCtx.moveTo(W * 0.68, H);
    menuCtx.lineTo(W * 0.75, H * 0.62);
    menuCtx.lineTo(W, H * 0.66);
    menuCtx.lineTo(W, H);
    menuCtx.closePath();
    menuCtx.fill();

    const lx = W * 0.82;
    const ly = H * 0.63;

    // Rotating lighthouse beam
    const beamAngle = Math.sin(timeSec * 0.7) * 0.35 - 2.65;
    menuCtx.save();
    menuCtx.translate(lx, ly - 118);
    menuCtx.rotate(beamAngle);
    const beamGrad = menuCtx.createLinearGradient(0, 0, 480, 0);
    beamGrad.addColorStop(0, "rgba(255, 224, 130, 0.45)");
    beamGrad.addColorStop(1, "rgba(255, 224, 130, 0)");
    menuCtx.fillStyle = beamGrad;
    menuCtx.beginPath();
    menuCtx.moveTo(0, -6);
    menuCtx.lineTo(480, -75);
    menuCtx.lineTo(480, 75);
    menuCtx.lineTo(0, 6);
    menuCtx.closePath();
    menuCtx.fill();
    menuCtx.restore();

    // Lighthouse tower
    menuCtx.fillStyle = "#e6eefc";
    menuCtx.beginPath();
    menuCtx.moveTo(lx - 18, ly);
    menuCtx.lineTo(lx - 11, ly - 110);
    menuCtx.lineTo(lx + 11, ly - 110);
    menuCtx.lineTo(lx + 18, ly);
    menuCtx.closePath();
    menuCtx.fill();

    // Red stripe
    menuCtx.fillStyle = "#e63946";
    menuCtx.fillRect(lx - 14, ly - 68, 28, 22);

    // Lantern room
    menuCtx.fillStyle = "#ffd166";
    menuCtx.fillRect(lx - 9, ly - 124, 18, 14);
    menuCtx.fillStyle = "#1d3557";
    menuCtx.beginPath();
    menuCtx.moveTo(lx - 13, ly - 124);
    menuCtx.lineTo(lx, ly - 136);
    menuCtx.lineTo(lx + 13, ly - 124);
    menuCtx.closePath();
    menuCtx.fill();

    // Animated ocean waves
    const waveLayers = [
      { y: H * 0.72, amp: 8, freq: 0.014, speed: 1.1, color: "rgba(20, 68, 118, 0.85)" },
      { y: H * 0.79, amp: 10, freq: 0.018, speed: 1.6, color: "rgba(14, 52, 96, 0.9)" },
      { y: H * 0.87, amp: 12, freq: 0.022, speed: 2.1, color: "rgba(8, 34, 68, 0.95)" },
    ];

    for (const wave of waveLayers) {
      menuCtx.fillStyle = wave.color;
      menuCtx.beginPath();
      menuCtx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) {
        const y = wave.y + Math.sin(x * wave.freq + timeSec * wave.speed) * wave.amp;
        menuCtx.lineTo(x, y);
      }
      menuCtx.lineTo(W, H);
      menuCtx.closePath();
      menuCtx.fill();
    }
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    draw();
    drawMenuBackground(timestamp / 1000);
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

  canvas.addEventListener("click", (e) => {
    if (!state.running || state.paused) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    if (beaconPrisms.handleClick(mx, my)) {
      advanceTutorial(1);
    }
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

  tutorialSkipBtn.addEventListener("click", () => {
    state.tutorialDone = true;
    updateTutorialUI();
  });

  playBtn.addEventListener("click", () => startLevel(0));
  levelSelectBtn.addEventListener("click", () => {
    buildLevelList();
    showPanel(levelPanel);
  });
  instructionsBtn.addEventListener("click", () => showPanel(instructionsPanel));
  levelBackBtn.addEventListener("click", () => showPanel(mainMenuPanel));
  instructionsBackBtn.addEventListener("click", () => showPanel(mainMenuPanel));
  exitBtn.addEventListener("click", () => {
    state.running = false;
    window.close();
    mainMenuPanel.querySelector(".subtitle").textContent = "Session ended. You may close this browser tab.";
  });

  draw();
  requestAnimationFrame(loop);
})();
