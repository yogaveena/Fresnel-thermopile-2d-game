class EnergySystem {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.rays = [];
    this.sparks = [];
    this.tokens = [];
    this.rayTimer = 0;
    this.tokenTimer = 0;

    this.heatZones = [
      { x: 258, y: 165, radius: 95, strength: 0.95, type: "hot", label: "Beacon Heat" },
      { x: 515, y: 155, radius: 110, strength: 1.0, type: "hot", label: "Primary Lens Heat" },
      { x: 110, y: 310, radius: 85, strength: -0.8, type: "cold", label: "Sea Draft" },
      { x: 830, y: 300, radius: 90, strength: -0.9, type: "cold", label: "Coastal Breeze" },
    ];
  }

  getHeatAt(x, y) {
    let total = 0;
    for (const z of this.heatZones) {
      const dist = Math.hypot(x - z.x, y - z.y);
      if (dist < z.radius) {
        const falloff = 1 - dist / z.radius;
        total += z.strength * falloff;
      }
    }
    return Math.max(-1, Math.min(1, total));
  }

  drawHeatZones(ctx, playerChar) {
    for (const z of this.heatZones) {
      const grad = ctx.createRadialGradient(z.x, z.y, 6, z.x, z.y, z.radius);
      if (z.type === "hot") {
        grad.addColorStop(0, "rgba(255, 77, 0, 0.38)");
        grad.addColorStop(0.55, "rgba(255, 183, 3, 0.18)");
        grad.addColorStop(1, "rgba(255, 183, 3, 0)");
      } else {
        grad.addColorStop(0, "rgba(0, 180, 216, 0.34)");
        grad.addColorStop(0.55, "rgba(144, 224, 239, 0.14)");
        grad.addColorStop(1, "rgba(144, 224, 239, 0)");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();

      // Highlight usable heat sources when character is nearby
      if (z.type === "hot" && playerChar) {
        const dist = Math.hypot(playerChar.x - z.x, playerChar.y - z.y);
        if (dist <= z.radius) {
          ctx.fillStyle = "#ffd166";
          ctx.font = "bold 11px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`USABLE HEAT: ${z.label}`, z.x, z.y - z.radius + 16);
        }
      }
    }
  }

  reset() {
    this.rays = [];
    this.sparks = [];
    this.tokens = [];
    this.rayTimer = 0;
    this.tokenTimer = 0;
  }

  spawnToken(x, y) {
    this.tokens.push({
      x,
      y: y - 16,
      vy: -28,
      radius: 9,
      value: 10,
      life: 10,
    });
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

    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      t.y += t.vy * dt;
      t.vy *= 0.94;
      t.life -= dt;
      if (t.life <= 0) {
        this.tokens.splice(i, 1);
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

    for (const t of this.tokens) {
      const glow = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, t.radius * 2.2);
      glow.addColorStop(0, "rgba(255, 230, 109, 0.95)");
      glow.addColorStop(0.5, "rgba(255, 183, 3, 0.45)");
      glow.addColorStop(1, "rgba(255, 183, 3, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffe66d";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
