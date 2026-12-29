class LighthouseEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.platforms = [
      { x: 90, y: 420, w: 180, h: 14 },
      { x: 320, y: 345, w: 220, h: 14 },
      { x: 590, y: 270, w: 210, h: 14 },
      { x: 140, y: 210, w: 190, h: 14 },
    ];

    this.ledges = [
      { x: 40, y: 486, w: 880, h: 18 },
      { x: 740, y: 410, w: 140, h: 12 },
    ];

    this.doors = [
      { x: 115, y: 432, w: 36, h: 54, label: "A", requiredEnergy: 20, suppliedEnergy: 0, unlocked: false, openProgress: 0 },
      { x: 785, y: 356, w: 36, h: 54, label: "B", requiredEnergy: 35, suppliedEnergy: 0, unlocked: false, openProgress: 0 },
    ];

    this.fogLayers = [
      { x: 0, y: 350, w: 420, h: 90, speed: 18, alpha: 0.1 },
      { x: 380, y: 410, w: 500, h: 110, speed: 26, alpha: 0.12 },
      { x: 720, y: 280, w: 360, h: 80, speed: 14, alpha: 0.08 },
    ];

    this.safeZones = [
      { x: 120, y: 462, w: 72, h: 24, label: "SAFE" },
      { x: 748, y: 386, w: 72, h: 24, label: "SAFE" },
    ];
  }

  isTokenInSafeZone(token) {
    return this.safeZones.some(
      (z) => token.x >= z.x && token.x <= z.x + z.w && token.y >= z.y - 10 && token.y <= z.y + z.h
    );
  }

  drawSafeZones(ctx) {
    for (const z of this.safeZones) {
      ctx.save();
      ctx.fillStyle = "rgba(128, 237, 153, 0.14)";
      ctx.strokeStyle = "#80ed99";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.fillStyle = "#80ed99";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(z.label, z.x + z.w * 0.5, z.y + 15);
      ctx.restore();
    }
  }

  drawSeaFog(ctx, timeSec) {
    for (const f of this.fogLayers) {
      const offsetX = ((f.x + timeSec * f.speed) % (this.width + f.w)) - f.w;
      const grad = ctx.createRadialGradient(
        offsetX + f.w * 0.5,
        f.y + f.h * 0.5,
        10,
        offsetX + f.w * 0.5,
        f.y + f.h * 0.5,
        f.w * 0.55
      );
      grad.addColorStop(0, `rgba(202, 240, 248, ${f.alpha})`);
      grad.addColorStop(1, "rgba(202, 240, 248, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(offsetX + f.w * 0.5, f.y + f.h * 0.5, f.w * 0.55, f.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  resetDoors(doorCount = 2) {
    this.activeDoorCount = doorCount;
    for (const d of this.doors) {
      d.suppliedEnergy = 0;
      d.unlocked = false;
      d.openProgress = 0;
    }
  }

  getActiveDoors() {
    return this.doors.slice(0, this.activeDoorCount ?? this.doors.length);
  }

  transferEnergyToDoor(character, availableEnergy) {
    if (availableEnergy <= 0) return 0;
    for (const d of this.getActiveDoors()) {
      if (d.unlocked) continue;
      const dist = Math.hypot(character.x - (d.x + d.w * 0.5), character.y - (d.y + d.h * 0.5));
      if (dist <= 48) {
        const needed = d.requiredEnergy - d.suppliedEnergy;
        const transfer = Math.min(availableEnergy, needed);
        d.suppliedEnergy += transfer;
        if (d.suppliedEnergy >= d.requiredEnergy) {
          d.unlocked = true;
        }
        return transfer;
      }
    }
    return 0;
  }

  updateDoors(dt) {
    for (const d of this.getActiveDoors()) {
      if (d.unlocked && d.openProgress < 1) {
        d.openProgress = Math.min(1, d.openProgress + dt * 1.8);
      }
    }
  }

  draw(ctx, timeSec) {
    const W = this.width;
    const H = this.height;

    // 1. Ocean view backdrop (visible through coastal side & arched windows)
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, "#0b1938");
    sky.addColorStop(0.55, "#193c6e");
    sky.addColorStop(1, "#e79b5a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle oracle-style sun/moon halo
    const halo = ctx.createRadialGradient(W * 0.76, H * 0.32, 12, W * 0.76, H * 0.32, 140);
    halo.addColorStop(0, "rgba(255, 224, 130, 0.55)");
    halo.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(W * 0.76, H * 0.32, 140, 0, Math.PI * 2);
    ctx.fill();

    // Animated ocean waves
    const waves = [
      { y: H * 0.64, amp: 6, freq: 0.015, speed: 1.0, color: "rgba(18, 66, 114, 0.85)" },
      { y: H * 0.71, amp: 8, freq: 0.02, speed: 1.5, color: "rgba(12, 48, 88, 0.92)" },
    ];
    for (const w of waves) {
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) {
        ctx.lineTo(x, w.y + Math.sin(x * w.freq + timeSec * w.speed) * w.amp);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Lighthouse interior stone walls (left & right framing)
    ctx.fillStyle = "#162038";
    ctx.fillRect(0, 0, 52, H);
    ctx.fillRect(W - 52, 0, 52, H);

    // Stone block trim
    ctx.strokeStyle = "rgba(142, 202, 230, 0.14)";
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 32) {
      ctx.strokeRect(4, y, 44, 30);
      ctx.strokeRect(W - 48, y, 44, 30);
    }

    // 3. Arched interior windows framing the ocean view
    const windows = [
      { x: 210, y: 120, w: 96, h: 130 },
      { x: 460, y: 105, w: 110, h: 145 },
    ];
    for (const win of windows) {
      ctx.save();
      ctx.strokeStyle = "#d4a373";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(win.x, win.y + win.h);
      ctx.lineTo(win.x, win.y + win.w * 0.5);
      ctx.arc(win.x + win.w * 0.5, win.y + win.w * 0.5, win.w * 0.5, Math.PI, 0);
      ctx.lineTo(win.x + win.w, win.y + win.h);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Detailed lighthouse lens assembly (Fresnel glass, beacon, metal frame, heat elements)
    this.drawLensAssembly(ctx, 258, 165, 28, timeSec);
    this.drawLensAssembly(ctx, 515, 155, 34, timeSec);

    // 5. Platforms & ledges
    for (const p of this.platforms) {
      ctx.fillStyle = "#2b3a67";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.strokeStyle = "#0b1020";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }

    for (const l of this.ledges) {
      ctx.fillStyle = "#1f2a48";
      ctx.fillRect(l.x, l.y, l.w, l.h);
      ctx.fillStyle = "#8ecae6";
      ctx.fillRect(l.x, l.y, l.w, 3);
    }

    // 6. Auxiliary doors with energy lock & opening animation
    for (const d of this.getActiveDoors()) {
      // Dark interior doorway behind door
      ctx.fillStyle = "#060a14";
      ctx.beginPath();
      ctx.roundRect(d.x, d.y, d.w, d.h, [14, 14, 0, 0]);
      ctx.fill();

      // Sliding/opening door panel
      const slideOffset = d.openProgress * (d.h - 6);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(d.x, d.y, d.w, d.h, [14, 14, 0, 0]);
      ctx.clip();

      ctx.fillStyle = d.unlocked ? "#2a9d8f" : "#5c3a21";
      ctx.fillRect(d.x, d.y - slideOffset, d.w, d.h);

      // Brass handle
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(d.x + d.w - 8, d.y + d.h * 0.55 - slideOffset, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Door frame
      ctx.strokeStyle = d.unlocked ? "#80ed99" : "#ffb703";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(d.x, d.y, d.w, d.h, [14, 14, 0, 0]);
      ctx.stroke();

      // Energy lock progress bar & visual feedback
      const pct = Math.min(1, d.suppliedEnergy / d.requiredEnergy);
      ctx.fillStyle = "rgba(11, 16, 32, 0.85)";
      ctx.fillRect(d.x - 4, d.y - 16, d.w + 8, 8);
      ctx.fillStyle = d.unlocked ? "#80ed99" : "#ffb703";
      ctx.fillRect(d.x - 3, d.y - 15, (d.w + 6) * pct, 6);

      ctx.fillStyle = d.unlocked ? "#80ed99" : "#e8eefc";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        d.unlocked ? "OPEN" : `${d.suppliedEnergy}/${d.requiredEnergy}`,
        d.x + d.w * 0.5,
        d.y - 20
      );
    }
  }

  drawLensAssembly(ctx, x, y, r, timeSec) {
    ctx.save();
    ctx.translate(x, y);

    // Metallic support struts
    ctx.strokeStyle = "#6c7a9c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r - 8, r + 14);
    ctx.lineTo(-r * 0.6, 0);
    ctx.moveTo(r + 8, r + 14);
    ctx.lineTo(r * 0.6, 0);
    ctx.stroke();

    // Heat-producing elements (glowing coils at base)
    const heatPulse = 0.65 + 0.35 * Math.sin(timeSec * 3.2);
    ctx.fillStyle = `rgba(255, 94, 26, ${0.75 * heatPulse})`;
    ctx.fillRect(-r * 0.55, r + 4, r * 1.1, 6);
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-r * 0.55, r + 4, r * 1.1, 6);

    // Glowing beacon light aura
    const beacon = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.5);
    beacon.addColorStop(0, `rgba(255, 224, 130, ${0.55 * heatPulse})`);
    beacon.addColorStop(1, "rgba(255, 183, 3, 0)");
    ctx.fillStyle = beacon;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Fresnel glass body
    const glass = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 3, 0, 0, r);
    glass.addColorStop(0, "rgba(210, 250, 255, 0.72)");
    glass.addColorStop(1, "rgba(56, 163, 199, 0.2)");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Fresnel glass rings
    ctx.strokeStyle = "rgba(202, 240, 248, 0.55)";
    ctx.lineWidth = 1.2;
    for (let ring = r * 0.35; ring < r; ring += r * 0.28) {
      ctx.beginPath();
      ctx.arc(0, 0, ring, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer metallic brass bezel + rivets
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffd166";
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
