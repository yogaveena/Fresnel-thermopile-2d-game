class EnergySystem {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.rays = [];
    this.sparks = [];
    this.tokens = [];
    this.embers = [];
    this.rayTimer = 0;
    this.tokenTimer = 0;
    this.emberTimer = 0;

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
    this.embers = [];
    this.rayTimer = 0;
    this.tokenTimer = 0;
    this.emberTimer = 0;
  }

  spawnToken(x, y) {
    this.tokens.push({
      x,
      y: y - 16,
      vx: 0,
      vy: -28,
      radius: 9,
      value: 10,
      life: 14,
    });
  }

  updateTokensOnPlatforms(dt, environment, windForce = 0) {
    const surfaces = [...environment.platforms, ...environment.ledges];
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      const inSafe = environment.isTokenInSafeZone(t);

      // Wind gusts push unguarded tokens across platforms/ledges
      if (!inSafe && windForce !== 0) {
        t.vx += windForce * 1.4 * dt;
      }
      t.vx *= 0.92;
      t.vy += 420 * dt; // Gravity

      t.x += t.vx * dt;
      const prevY = t.y;
      t.y += t.vy * dt;

      // Land on platforms and ledges
      if (t.vy >= 0) {
        for (const s of surfaces) {
          if (t.x >= s.x && t.x <= s.x + s.w && prevY + t.radius <= s.y + 6 && t.y + t.radius >= s.y) {
            t.y = s.y - t.radius;
            t.vy = 0;
            break;
          }
        }
      }

      // Floor fallback
      if (t.y + t.radius > this.canvasHeight - 36) {
        t.y = this.canvasHeight - 36 - t.radius;
        t.vy = 0;
      }

      t.x = Math.max(60, Math.min(this.canvasWidth - 60, t.x));
    }
  }

  spawnEmber(platforms) {
    if (!platforms || platforms.length === 0) return;
    const p = platforms[Math.floor(Math.random() * platforms.length)];
    const x = p.x + 24 + Math.random() * Math.max(20, p.w - 48);
    this.embers.push({
      x,
      y: p.y - 8,
      heat: 1.0,
      radius: 10,
      particleTimer: 0,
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

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.heat = Math.max(0, e.heat - dt * 0.11);
      e.particleTimer += dt;
      if (e.heat > 0.15 && e.particleTimer >= 0.18) {
        e.particleTimer = 0;
        this.sparks.push({
          x: e.x + (Math.random() - 0.5) * 10,
          y: e.y - 4,
          vx: (Math.random() - 0.5) * 18,
          vy: -35 - Math.random() * 25,
          life: 0.45,
          maxLife: 0.45,
        });
      }
      if (e.heat <= 0.02) {
        this.embers.splice(i, 1);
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

    for (const e of this.embers) {
      const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.radius * 2.4);
      glow.addColorStop(0, `rgba(255, 94, 26, ${0.85 * e.heat})`);
      glow.addColorStop(1, "rgba(255, 94, 26, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgb(${Math.round(80 + 175 * e.heat)}, ${Math.round(70 + 100 * e.heat)}, 40)`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();

      const tempC = Math.round(25 + e.heat * 95);
      ctx.fillStyle = e.heat > 0.25 ? "#ffd166" : "#93a4cf";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${tempC}°C`, e.x, e.y - 14);
    }
  }
}
