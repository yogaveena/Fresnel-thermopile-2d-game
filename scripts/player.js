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

class Character {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.width = 24;
    this.height = 38;
    this.reset();
  }

  reset() {
    this.x = 180;
    this.y = 448;
    this.vx = 0;
    this.vy = 0;
    this.speed = 230;
    this.jumpForce = -520;
    this.gravity = 1350;
    this.grounded = false;
    this.facing = 1; // 1 right, -1 left
    this.animTime = 0;
  }

  update(dt, keys, environment) {
    let moveDir = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveDir -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveDir += 1;

    this.vx = moveDir * this.speed;
    if (moveDir !== 0) {
      this.facing = moveDir;
      this.animTime += dt * 10;
    } else {
      this.animTime += dt * 2.5;
    }

    if ((keys.has("ArrowUp") || keys.has("KeyW")) && this.grounded) {
      this.jump();
    }

    this.vy += this.gravity * dt;
    this.x += this.vx * dt;

    // Screen / lighthouse wall boundaries
    const minX = 52 + this.width * 0.5;
    const maxX = this.canvasWidth - 52 - this.width * 0.5;
    this.x = Math.max(minX, Math.min(maxX, this.x));

    const prevBottom = this.y + this.height * 0.5;
    this.y += this.vy * dt;

    this.resolvePlatformCollisions(environment, prevBottom);
  }

  jump() {
    this.vy = this.jumpForce;
    this.grounded = false;
  }

  land(surfaceY) {
    this.y = surfaceY - this.height * 0.5;
    this.vy = 0;
    this.grounded = true;
  }

  resolvePlatformCollisions(environment, prevBottom) {
    const newBottom = this.y + this.height * 0.5;
    this.grounded = false;

    if (this.vy >= 0) {
      const surfaces = [...environment.platforms, ...environment.ledges];
      for (const s of surfaces) {
        const withinX =
          this.x + this.width * 0.35 >= s.x &&
          this.x - this.width * 0.35 <= s.x + s.w;
        if (withinX && prevBottom <= s.y + 6 && newBottom >= s.y) {
          this.land(s.y);
          return;
        }
      }
    }

    // Floor fallback
    const floorY = this.canvasHeight - 36;
    if (newBottom >= floorY) {
      this.land(floorY);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    const isMoving = Math.abs(this.vx) > 5;
    const legSwing = this.grounded ? (isMoving ? Math.sin(this.animTime) * 6 : 0) : 5;
    const bob = this.grounded ? (isMoving ? Math.abs(Math.cos(this.animTime)) * -2 : Math.sin(this.animTime) * 1) : 0;

    // Legs
    ctx.strokeStyle = "#8ecae6";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(-4 - legSwing, 18);
    ctx.moveTo(4, 8);
    ctx.lineTo(4 + legSwing, 18);
    ctx.stroke();

    // Coat / torso
    ctx.fillStyle = "#ffb703";
    ctx.beginPath();
    ctx.roundRect(-8, -8 + bob, 16, 18, 4);
    ctx.fill();

    // Head
    ctx.fillStyle = "#ffe5d9";
    ctx.beginPath();
    ctx.arc(0, -14 + bob, 7, 0, Math.PI * 2);
    ctx.fill();

    // Keeper cap
    ctx.fillStyle = "#1d3557";
    ctx.fillRect(-7, -21 + bob, 15, 4);
    ctx.fillRect(-5, -24 + bob, 10, 4);

    ctx.restore();
  }
}
