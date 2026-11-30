// Karang Api — one place for every tunable number: world, meters, prices.
// Nothing here reads the clock or the network; it is pure data.
export const CONFIG = {
  world: { w: 96, h: 64, tile: 16, seed: 1 },
  day: { length: 180, dawnEnd: 10, duskStart: 120, nightStart: 140 },
  player: { speed: 92, radius: 10, attackRange: 34, attackDamage: 12, attackCooldown: 0.45 },
  meters: {
    hungerPerDay: 65,
    energyPerGather: 4,
    energyPerCraft: 6,
    energyPerAttack: 3,
    hpDrainStarvingPerSec: 1.2,
    hpRegenPerSec: 1.5,
    vitaminDrainPerDay: 40,
  },
  fire: { fuelPerWood: 15, burnPerSec: 1, safeRadiusLit: 90, safeRadiusUnlit: 0 },
  inventory: { slots: 12, hotbar: 4 },
  win: { nightsToSurvive: 3, contractsToWin: 12 },
  colors: {
    sand: '#d9b380', grass: '#5d8a4a', forest: '#3d6b34', rock: '#6e6258',
    water: '#2e6f8e', deepWater: '#1d4e68', lava: '#e85d26', player: '#ffb347',
    enemy: '#8a5cf6', enemyBig: '#c22e5a', fire: '#ff9a2e', hud: '#1c1410',
  },
};
export default CONFIG;
