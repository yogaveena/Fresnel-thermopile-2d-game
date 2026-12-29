class Player {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.x = canvasWidth * 0.5;
    this.y = canvasHeight * 0.42;
    this.width = 170;
    this.height = 16;
    this.tilt = 0;
    this.focalLength = 210;
    this.moveSpeed = 420;
  }

  reset() {
    this.x = this.canvasWidth * 0.5;
    this.tilt = 0;
  }

  update(dt, keys) {
    if (keys.has("ArrowLeft") || keys.has("KeyA")) this.x -= this.moveSpeed * dt;
    if (keys.has("ArrowRight") || keys.has("KeyD")) this.x += this.moveSpeed * dt;
    if (keys.has("ArrowUp") || keys.has("KeyW")) this.tilt -= 1.4 * dt;
    if (keys.has("ArrowDown") || keys.has("KeyS")) this.tilt += 1.4 * dt;

    this.x = Math.max(this.width * 0.5 + 16, Math.min(this.canvasWidth - this.width * 0.5 - 16, this.x));
    this.tilt = Math.max(-0.55, Math.min(0.55, this.tilt));
  }

  getFocalPoint() {
    return {
      x: this.x + Math.sin(this.tilt) * this.focalLength,
      y: this.y + Math.cos(this.tilt) * this.focalLength,
    };
  }

  draw(ctx) {
    const focal = this.getFocalPoint();
    ctx.save();
    ctx.strokeStyle = "rgba(255, 183, 3, 0.2)";
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(focal.x, focal.y);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 183, 3, 0.35)";
    ctx.beginPath();
    ctx.arc(focal.x, focal.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    ctx.fillStyle = "rgba(100, 210, 255, 0.22)";
    ctx.strokeStyle = "#72efdd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(114, 239, 221, 0.55)";
    ctx.lineWidth = 1.5;
    for (let rx = -this.width / 2 + 14; rx <= this.width / 2 - 14; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, -this.height / 2 + 3);
      ctx.lineTo(rx, this.height / 2 - 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}
