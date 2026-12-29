class Collision {
  static resolve(energySystem, player, thermopile, enemyManager) {
    let framePower = 0;
    let scoreDelta = 0;

    for (let i = energySystem.rays.length - 1; i >= 0; i--) {
      const r = energySystem.rays[i];

      // Blocked by clouds
      let blocked = false;
      for (const c of enemyManager.clouds) {
        if (
          Math.abs(r.x - c.x) <= c.width * 0.5 &&
          Math.abs(r.y - c.y) <= c.height * 0.5
        ) {
          energySystem.rays.splice(i, 1);
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      // Refract through Fresnel lens
      if (!r.refracted) {
        Prism.refractRay(r, player);
      }

      // Hit thermopile
      if (
        !r.hit &&
        Math.abs(r.x - thermopile.x) <= thermopile.width * 0.5 &&
        r.y >= thermopile.y - thermopile.height * 0.5 &&
        r.y <= thermopile.y + thermopile.height * 0.5
      ) {
        r.hit = true;
        const bonus = r.refracted ? 2.2 : 1.0;
        const gained = r.energy * bonus;
        framePower += gained;
        scoreDelta += Math.round(gained);
        thermopile.heat = Math.min(1, thermopile.heat + 0.08 * bonus);
        energySystem.spawnSparks(r.x, thermopile.y - thermopile.height * 0.5, r.refracted ? 7 : 3);
        energySystem.rays.splice(i, 1);
      }
    }

    return { framePower, scoreDelta };
  }
}
