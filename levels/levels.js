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
    name: "Cloudy Noon",
    rayInterval: 0.07,
    thermopileSpeed: 105,
    enemySpawnInterval: 3.0,
    doorCount: 2,
    embersEnabled: true,
    fogEnabled: true,
    windEnabled: true,
    targetScore: 2500,
  },
];
