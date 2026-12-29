class Thermopile {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.x = canvasWidth * 0.5;
    this.y = canvasHeight - 58;
    this.width = 64;
    this.height = 28;
    this.vx = 75;
    this.heat = 0;
  }

  reset(speed = 75) {
    this.x = this.canvasWidth * 0.5;
    this.vx = speed;
    this.heat = 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    if (this.x < 90) {
      this.x = 90;
      this.vx = Math.abs(this.vx);
    } else if (this.x > this.canvasWidth - 90) {
      this.x = this.canvasWidth - 90;
      this.vx = -Math.abs(this.vx);
    }
    this.heat = Math.max(0, Math.min(1, this.heat - dt * 0.22));
  }

  draw(ctx) {
    ctx.fillStyle = "#1b2646";
    ctx.fillRect(0, this.canvasHeight - 36, this.canvasWidth, 36);

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.heat > 0.05) {
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 60);
      glow.addColorStop(0, `rgba(255, 120, 0, ${0.45 * this.heat})`);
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
    ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgb(${Math.round(90 + this.heat * 165)}, ${Math.round(110 + this.heat * 60)}, 70)`;
    for (let fx = -this.width / 2 + 8; fx <= this.width / 2 - 12; fx += 10) {
      ctx.fillRect(fx, -this.height / 2 + 5, 5, this.height - 10);
    }
    ctx.restore();
  }
}
