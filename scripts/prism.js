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

  draw(ctx, timeSec) {
    for (const p of this.prisms) {
      // Glowing light ray when activated
      if (p.active) {
        const rayLen = 360;
        const endX = p.x + Math.cos(p.angle) * rayLen;
        const endY = p.y + Math.sin(p.angle) * rayLen;

        ctx.save();
        const rayGrad = ctx.createLinearGradient(p.x, p.y, endX, endY);
        rayGrad.addColorStop(0, "rgba(255, 230, 128, 0.85)");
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
