(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const startBtn = document.getElementById("startBtn");
  const powerEl = document.getElementById("powerValue");
  const scoreEl = document.getElementById("scoreValue");
  const tempEl = document.getElementById("tempValue");

  const W = canvas.width;
  const H = canvas.height;

  const keys = new Set();

  const state = {
    running: false,
    paused: false,
    score: 0,
    powerMw: 0,
    tempC: 25,
    lastTime: 0,
    rayTimer: 0,
    sunAngle: 0,
    lens: {
      x: W * 0.5,
      y: H * 0.42,
      width: 170,
      height: 16,
      tilt: 0, // radians
      focalLength: 210,
    },
    thermopile: {
      x: W * 0.5,
      y: H - 58,
      width: 64,
      height: 28,
      vx: 75,
      heat: 0,
    },
    rays: [],
    sparks: [],
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function spawnRay() {
    const x = 60 + Math.random() * (W - 120);
    const angle = Math.sin(state.sunAngle) * 0.22 + (Math.random() - 0.5) * 0.08;
    const speed = 230 + Math.random() * 60;
    state.rays.push({
      x,
      y: -10,
      vx: Math.sin(angle) * speed,
      vy: Math.cos(angle) * speed,
      refracted: false,
      hit: false,
      energy: 18 + Math.random() * 10,
    });
  }

  function spawnSparks(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 90;
      state.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  function resetGame() {
    state.score = 0;
    state.powerMw = 0;
    state.tempC = 25;
    state.rays = [];
    state.sparks = [];
    state.lens.x = W * 0.5;
    state.lens.tilt = 0;
    state.thermopile.x = W * 0.5;
    state.thermopile.heat = 0;
    state.paused = false;
  }

  function update(dt) {
    if (!state.running || state.paused) return;

    state.sunAngle += dt * 0.45;

    // Move lens with keyboard
    const moveSpeed = 420;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) {
      state.lens.x -= moveSpeed * dt;
    }
    if (keys.has("ArrowRight") || keys.has("KeyD")) {
      state.lens.x += moveSpeed * dt;
    }
    if (keys.has("ArrowUp") || keys.has("KeyW")) {
      state.lens.tilt -= 1.4 * dt;
    }
    if (keys.has("ArrowDown") || keys.has("KeyS")) {
      state.lens.tilt += 1.4 * dt;
    }

    state.lens.x = clamp(state.lens.x, state.lens.width * 0.5 + 16, W - state.lens.width * 0.5 - 16);
    state.lens.tilt = clamp(state.lens.tilt, -0.55, 0.55);

    // Move thermopile gently along the base
    const tp = state.thermopile;
    tp.x += tp.vx * dt;
    if (tp.x < 90) {
      tp.x = 90;
      tp.vx = Math.abs(tp.vx);
    } else if (tp.x > W - 90) {
      tp.x = W - 90;
      tp.vx = -Math.abs(tp.vx);
    }

    // Spawn incoming solar rays
    state.rayTimer += dt;
    if (state.rayTimer >= 0.085) {
      state.rayTimer = 0;
      spawnRay();
    }

    let framePower = 0;

    // Update rays
    for (let i = state.rays.length - 1; i >= 0; i--) {
      const r = state.rays[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      // Check refraction through Fresnel lens
      if (!r.refracted) {
        const dx = r.x - state.lens.x;
        const dy = r.y - state.lens.y;
        const cos = Math.cos(-state.lens.tilt);
        const sin = Math.sin(-state.lens.tilt);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;

        if (Math.abs(localX) <= state.lens.width * 0.5 && Math.abs(localY) <= 12) {
          r.refracted = true;
          // Aim refracted ray toward the lens focal point
          const focalX = state.lens.x + Math.sin(state.lens.tilt) * state.lens.focalLength;
          const focalY = state.lens.y + Math.cos(state.lens.tilt) * state.lens.focalLength;
          const toFocalX = focalX - r.x;
          const toFocalY = focalY - r.y;
          const len = Math.hypot(toFocalX, toFocalY) || 1;
          const speed = 340;
          r.vx = (toFocalX / len) * speed;
          r.vy = (toFocalY / len) * speed;
        }
      }

      // Check collision with thermopile
      if (
        !r.hit &&
        Math.abs(r.x - tp.x) <= tp.width * 0.5 &&
        r.y >= tp.y - tp.height * 0.5 &&
        r.y <= tp.y + tp.height * 0.5
      ) {
        r.hit = true;
        const bonus = r.refracted ? 2.2 : 1.0;
        const gained = r.energy * bonus;
        framePower += gained;
        state.score += Math.round(gained);
        tp.heat = clamp(tp.heat + 0.08 * bonus, 0, 1);
        spawnSparks(r.x, tp.y - tp.height * 0.5, r.refracted ? 7 : 3);
        state.rays.splice(i, 1);
        continue;
      }

      if (r.y > H + 20 || r.x < -30 || r.x > W + 30) {
        state.rays.splice(i, 1);
      }
    }

    // Update sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 180 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        state.sparks.splice(i, 1);
      }
    }

    // Smooth power & temperature
    state.powerMw = state.powerMw * 0.9 + framePower * 12 * 0.1;
    tp.heat = clamp(tp.heat - dt * 0.22, 0, 1);
    state.tempC = 25 + tp.heat * 115;

    powerEl.textContent = `${Math.round(state.powerMw)} mW`;
    scoreEl.textContent = state.score.toLocaleString();
    tempEl.textContent = `${Math.round(state.tempC)}°C`;
  }

  function draw() {
    // Sky / background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#0b1530");
    bgGrad.addColorStop(1, "#070b17");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle lab grid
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

    // Draw focal guide
    const focalX = state.lens.x + Math.sin(state.lens.tilt) * state.lens.focalLength;
    const focalY = state.lens.y + Math.cos(state.lens.tilt) * state.lens.focalLength;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 183, 3, 0.2)";
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(state.lens.x, state.lens.y);
    ctx.lineTo(focalX, focalY);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 183, 3, 0.35)";
    ctx.beginPath();
    ctx.arc(focalX, focalY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw rays
    for (const r of state.rays) {
      ctx.strokeStyle = r.refracted ? "#ffd166" : "rgba(255, 224, 130, 0.55)";
      ctx.lineWidth = r.refracted ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.035, r.y - r.vy * 0.035);
      ctx.stroke();
    }

    // Draw Fresnel lens
    ctx.save();
    ctx.translate(state.lens.x, state.lens.y);
    ctx.rotate(state.lens.tilt);

    const lw = state.lens.width;
    const lh = state.lens.height;

    ctx.fillStyle = "rgba(100, 210, 255, 0.22)";
    ctx.strokeStyle = "#72efdd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-lw / 2, -lh / 2, lw, lh, 6);
    ctx.fill();
    ctx.stroke();

    // Fresnel concentric ridges
    ctx.strokeStyle = "rgba(114, 239, 221, 0.55)";
    ctx.lineWidth = 1.5;
    for (let rx = -lw / 2 + 14; rx <= lw / 2 - 14; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, -lh / 2 + 3);
      ctx.lineTo(rx, lh / 2 - 3);
      ctx.stroke();
    }
    ctx.restore();

    // Draw Thermopile base & sensor
    const tp = state.thermopile;
    ctx.fillStyle = "#1b2646";
    ctx.fillRect(0, H - 36, W, 36);

    ctx.save();
    ctx.translate(tp.x, tp.y);

    // Glow based on heat
    if (tp.heat > 0.05) {
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 60);
      glow.addColorStop(0, `rgba(255, 120, 0, ${0.45 * tp.heat})`);
      glow.addColorStop(1, "rgba(255, 120, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#2b3a67";
    ctx.strokeStyle = "#8ecae6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-tp.width / 2, -tp.height / 2, tp.width, tp.height, 6);
    ctx.fill();
    ctx.stroke();

    // Thermopile fins
    ctx.fillStyle = `rgb(${Math.round(90 + tp.heat * 165)}, ${Math.round(110 + tp.heat * 60)}, 70)`;
    for (let fx = -tp.width / 2 + 8; fx <= tp.width / 2 - 12; fx += 10) {
      ctx.fillRect(fx, -tp.height / 2 + 5, 5, tp.height - 10);
    }
    ctx.restore();

    // Draw sparks
    for (const s of state.sparks) {
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = `rgba(255, 190, 50, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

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

  // Input handlers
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
    state.lens.x = clamp(
      (e.clientX - rect.left) * scaleX,
      state.lens.width * 0.5 + 16,
      W - state.lens.width * 0.5 - 16
    );
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.running || state.paused) return;
      e.preventDefault();
      state.lens.tilt = clamp(state.lens.tilt + e.deltaY * 0.001, -0.55, 0.55);
    },
    { passive: false }
  );

  startBtn.addEventListener("click", () => {
    resetGame();
    state.running = true;
    overlay.classList.add("hidden");
  });

  // Initial render + start loop
  draw();
  requestAnimationFrame(loop);
})();
