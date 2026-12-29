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
    this.hotTemp = 25;
    this.coldTemp = 25;
    this.deltaT = 0;
  }

  reset(speed = 75) {
    this.x = this.canvasWidth * 0.5;
    this.vx = speed;
    this.heat = 0;
    this.hotTemp = 25;
    this.coldTemp = 25;
    this.deltaT = 0;
  }

  getNodes() {
    return {
      hot: { x: this.x - 26, y: this.y },
      cold: { x: this.x + 26, y: this.y },
    };
  }

  update(dt, energySystem) {
    this.x += this.vx * dt;
    if (this.x < 90) {
      this.x = 90;
      this.vx = Math.abs(this.vx);
    } else if (this.x > this.canvasWidth - 90) {
      this.x = this.canvasWidth - 90;
      this.vx = -Math.abs(this.vx);
    }
    this.heat = Math.max(0, Math.min(1, this.heat - dt * 0.22));

    const nodes = this.getNodes();
    const hotEnv = energySystem ? energySystem.getHeatAt(nodes.hot.x, nodes.hot.y) : 0;
    const coldEnv = energySystem ? energySystem.getHeatAt(nodes.cold.x, nodes.cold.y) : 0;

    const targetHot = 25 + this.heat * 115 + Math.max(0, hotEnv) * 45;
    const targetCold = 25 + Math.min(0, coldEnv) * 18;

    this.hotTemp += (targetHot - this.hotTemp) * Math.min(1, dt * 4);
    this.coldTemp += (targetCold - this.coldTemp) * Math.min(1, dt * 4);
    this.deltaT = Math.abs(this.hotTemp - this.coldTemp);

    // Generate energy when a suitable heat gradient (deltaT >= 15°C) is established
    return this.deltaT >= 15 ? (this.deltaT - 15) * 0.45 : 0;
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

    // Two-node thermocouple bridge & terminals
    ctx.strokeStyle = this.deltaT >= 15 ? "#ffd166" : "#6c7a9c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.stroke();

    // Hot node (left)
    ctx.fillStyle = "#ff595e";
    ctx.beginPath();
    ctx.arc(-26, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Cold node (right)
    ctx.fillStyle = "#00b4d8";
    ctx.beginPath();
    ctx.arc(26, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Delta-T readout
    ctx.fillStyle = "#e8eefc";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`ΔT ${Math.round(this.deltaT)}°C`, 0, -this.height / 2 - 6);

    ctx.restore();
  }
}
