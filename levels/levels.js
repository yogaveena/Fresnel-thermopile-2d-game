window.GameLevels = [
  {
    id: 1,
    name: "Lighthouse Intro",
    rayInterval: 0.09,
    thermopileSpeed: 60,
    enemySpawnInterval: 0, // No fog/clouds or strong wind gusts in Level 1
    doorCount: 1,
    embersEnabled: true,
    fogEnabled: false,
    windEnabled: false,
    targetScore: 1000,
  },
  {
    id: 2,
    name: "Arcade Challenge",
    rayInterval: 0.068,
    thermopileSpeed: 115,
    enemySpawnInterval: 2.8,
    emberInterval: 1.8,
    doorCount: 2,
    embersEnabled: true,
    fogEnabled: true,
    windEnabled: true,
    targetScore: 3000,
  },
];
