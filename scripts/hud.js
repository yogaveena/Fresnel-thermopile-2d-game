class HUD {
  constructor() {
    this.powerEl = document.getElementById("powerValue");
    this.scoreEl = document.getElementById("scoreValue");
    this.tempEl = document.getElementById("tempValue");
  }

  update(powerMw, score, tempC) {
    this.powerEl.textContent = `${Math.round(powerMw)} mW`;
    this.scoreEl.textContent = score.toLocaleString();
    this.tempEl.textContent = `${Math.round(tempC)}°C`;
  }
}
