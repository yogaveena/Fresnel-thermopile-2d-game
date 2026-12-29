class EnemyManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.clouds = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.clouds = [];
    this.spawnTimer = 0;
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
