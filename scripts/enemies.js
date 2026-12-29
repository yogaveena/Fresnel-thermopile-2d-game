class EnemyManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.clouds = [];
    this.spawnTimer = 0;
    this.windState = "idle"; // "idle" | "warning" | "active"
    this.windTimer = 0;
    this.windDir = 1;
  }

  reset() {
    this.clouds = [];
    this.spawnTimer = 0;
    this.windState = "idle";
    this.windTimer = 0;
    this.windDir = 1;
  }

  updateWind(dt) {
    this.windTimer += dt;
    if (this.windState === "idle" && this.windTimer >= 5.5) {
      this.windState = "warning";
      this.windTimer = 0;
      this.windDir = Math.random() < 0.5 ? 1 : -1;
    } else if (this.windState === "warning" && this.windTimer >= 1.8) {
      this.windState = "active";
      this.windTimer = 0;
    } else if (this.windState === "active" && this.windTimer >= 2.2) {
      this.windState = "idle";
      this.windTimer = 0;
    }
  }

  getWindForce() {
    return this.windState === "active" ? this.windDir * 110 : 0;
  }

  drawWind(ctx) {
    if (this.windState === "warning") {
      const pulse = 0.5 + 0.5 * Math.sin(this.windTimer * 12);
      ctx.save();
      ctx.fillStyle = `rgba(255, 183, 3, ${0.45 + 0.45 * pulse})`;
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      const arrow = this.windDir > 0 ? ">>>" : "<<<";
      ctx.fillText(`${arrow} WIND GUST INCOMING ${arrow}`, this.canvasWidth * 0.5, 52);
      ctx.restore();
    } else if (this.windState === "active") {
      ctx.save();
      ctx.strokeStyle = "rgba(144, 224, 239, 0.35)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const y = 80 + i * 52;
        const x = ((this.windTimer * 420 * this.windDir + i * 130) % this.canvasWidth + this.canvasWidth) % this.canvasWidth;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 48 * this.windDir, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  spawnCloud() {
    const fromLeft = Math.random() < 0.5;
    const width = 90 + Math.random() * 50;
    this.clouds.push({
      x: fromLeft ? -width : this.canvasWidth + width,
      y: 70 + Math.random() * 110,
      width,
      height: 32,
      vx: (fromLeft ? 1 : -1) * (45 + Math.random() * 35),
    });
  }

  update(dt, spawnInterval) {
    this.spawnTimer += dt;
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer = 0;
      this.spawnCloud();
    }

    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.x += c.vx * dt;
      if (c.x < -c.width - 40 || c.x > this.canvasWidth + c.width + 40) {
        this.clouds.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    ctx.fillStyle = "rgba(147, 164, 207, 0.28)";
    ctx.strokeStyle = "rgba(147, 164, 207, 0.45)";
    ctx.lineWidth = 1.5;
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.roundRect(c.x - c.width / 2, c.y - c.height / 2, c.width, c.height, 16);
      ctx.fill();
      ctx.stroke();
    }
  }
}
