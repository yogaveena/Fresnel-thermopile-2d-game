class Prism {
  static refractRay(ray, lens) {
    const dx = ray.x - lens.x;
    const dy = ray.y - lens.y;
    const cos = Math.cos(-lens.tilt);
    const sin = Math.sin(-lens.tilt);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    if (Math.abs(localX) <= lens.width * 0.5 && Math.abs(localY) <= 12) {
      ray.refracted = true;
      const focal = lens.getFocalPoint();
      const toFocalX = focal.x - ray.x;
      const toFocalY = focal.y - ray.y;
      const len = Math.hypot(toFocalX, toFocalY) || 1;
      const speed = 340;
      ray.vx = (toFocalX / len) * speed;
      ray.vy = (toFocalY / len) * speed;
      return true;
    }
    return false;
  }
}

class BeaconPrismManager {
  constructor() {
    this.prisms = [
      { x: 180, y: 396, angle: -Math.PI / 4, active: false, selected: false, radius: 18 },
      { x: 430, y: 321, angle: -Math.PI / 6, active: false, selected: false, radius: 18 },
      { x: 695, y: 246, angle: Math.PI / 4, active: false, selected: false, radius: 18 },
      { x: 235, y: 186, angle: Math.PI / 6, active: false, selected: false, radius: 18 },
    ];

    this.refractionBands = [
      { x: 260, y: 120, w: 48, h: 340, vx: 38, deflection: 0.28 },
      { x: 580, y: 90, w: 56, h: 360, vx: -32, deflection: -0.25 },
    ];
  }

  updateBands(dt, canvasWidth) {
    for (const b of this.refractionBands) {
      b.x += b.vx * dt;
      if (b.x < 70) {
        b.x = 70;
        b.vx = Math.abs(b.vx);
      } else if (b.x + b.w > canvasWidth - 70) {
        b.x = canvasWidth - 70 - b.w;
        b.vx = -Math.abs(b.vx);
      }
    }
  }

  drawBands(ctx) {
    for (const b of this.refractionBands) {
      const grad = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
      grad.addColorStop(0, "rgba(144, 224, 239, 0)");
      grad.addColorStop(0.5, "rgba(144, 224, 239, 0.22)");
      grad.addColorStop(1, "rgba(144, 224, 239, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  }

  reset() {
    for (const p of this.prisms) {
      p.active = false;
      p.selected = false;
    }
  }

  handleClick(mouseX, mouseY) {
    let hitAny = false;
    for (const p of this.prisms) {
      const dist = Math.hypot(mouseX - p.x, mouseY - p.y);
      if (dist <= p.radius + 10) {
        p.selected = true;
        p.active = true;
        p.angle += Math.PI / 6; // Rotate 30 degrees per click
        hitAny = true;
      } else {
        p.selected = false;
      }
    }
    return hitAny;
  }

  draw(ctx, timeSec, fogEnabled = false) {
    if (fogEnabled) {
      this.drawBands(ctx);
    }

    for (const p of this.prisms) {
      // Glowing light ray when activated
      if (p.active) {
        const rayLen = 360;
        let endX = p.x + Math.cos(p.angle) * rayLen;
        let endY = p.y + Math.sin(p.angle) * rayLen;
        let rayAlpha = 0.85;

        // Apply sea fog refraction band deflection & visibility reduction
        if (fogEnabled) {
          for (const b of this.refractionBands) {
            const midX = (p.x + endX) * 0.5;
            const midY = (p.y + endY) * 0.5;
            if (midX >= b.x && midX <= b.x + b.w && midY >= b.y && midY <= b.y + b.h) {
              const refractedAngle = p.angle + b.deflection;
              endX = p.x + Math.cos(refractedAngle) * rayLen;
              endY = p.y + Math.sin(refractedAngle) * rayLen;
              rayAlpha = 0.52;
              break;
            }
          }
        }

        ctx.save();
        const rayGrad = ctx.createLinearGradient(p.x, p.y, endX, endY);
        rayGrad.addColorStop(0, `rgba(255, 230, 128, ${rayAlpha})`);
        rayGrad.addColorStop(1, "rgba(255, 183, 3, 0)");

        ctx.strokeStyle = rayGrad;
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.restore();
      }

      // Prism crystal body
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      if (p.selected) {
        ctx.strokeStyle = "#ffb703";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 6 + Math.sin(timeSec * 5) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = p.active ? "rgba(144, 244, 255, 0.78)" : "rgba(114, 239, 221, 0.38)";
      ctx.strokeStyle = p.active ? "#ffd166" : "#8ecae6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.radius, 0);
      ctx.lineTo(-p.radius * 0.7, -p.radius * 0.8);
      ctx.lineTo(-p.radius * 0.7, p.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }
}
