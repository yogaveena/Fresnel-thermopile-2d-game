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
