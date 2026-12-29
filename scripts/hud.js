class HUD {
  constructor() {
    this.powerEl = document.getElementById("powerValue");
    this.scoreEl = document.getElementById("scoreValue");
    this.energyEl = document.getElementById("energyValue");
    this.tempEl = document.getElementById("tempValue");
  }

  update(powerMw, score, tempC, energyCollected = 0) {
    this.powerEl.textContent = `${Math.round(powerMw)} mW`;
    this.scoreEl.textContent = score.toLocaleString();
    this.energyEl.textContent = `${energyCollected}`;
    this.tempEl.textContent = `${Math.round(tempC)}°C`;
  }
}
