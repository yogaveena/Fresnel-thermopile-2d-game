class EnergySystem {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.rays = [];
    this.sparks = [];
    this.rayTimer = 0;
  }

  reset() {
    this.rays = [];
    this.sparks = [];
    this.rayTimer = 0;
  }

  spawnRay(sunAngle) {
    const x = 60 + Math.random() * (this.canvasWidth - 120);
    const angle = Math.sin(sunAngle) * 0.22 + (Math.random() - 0.5) * 0.08;
    const speed = 230 + Math.random() * 60;
    this.rays.push({
      x,
      y: -10,
      vx: Math.sin(angle) * speed,
      vy: Math.cos(angle) * speed,
      refracted: false,
      hit: false,
      energy: 18 + Math.random() * 10,
    });
  }

  spawnSparks(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 90;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  update(dt, sunAngle, rayInterval) {
    this.rayTimer += dt;
    if (this.rayTimer >= rayInterval) {
      this.rayTimer = 0;
      this.spawnRay(sunAngle);
    }

    for (let i = this.rays.length - 1; i >= 0; i--) {
      const r = this.rays[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.y > this.canvasHeight + 20 || r.x < -30 || r.x > this.canvasWidth + 30) {
        this.rays.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 180 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const r of this.rays) {
      ctx.strokeStyle = r.refracted ? "#ffd166" : "rgba(255, 224, 130, 0.55)";
      ctx.lineWidth = r.refracted ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.035, r.y - r.vy * 0.035);
      ctx.stroke();
    }

    for (const s of this.sparks) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.fillStyle = `rgba(255, 190, 50, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
