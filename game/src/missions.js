// Campaign: five hand-made maps. Terrain letters are defined in terrain.js.
export const MISSIONS = [
  {
    id: 1, name: 'Ashes on the Ford', objective: 'Rout the raiders at the river ford',
    rewardGold: 120, parTurns: 6,
    map: [
      '..F....~~..F',
      '.F..H..~~.F.',
      '....F..=..H.',
      '.H.....=..F.',
      '..F.K..~~...',
      '....F..~~.R.',
      '.F....H~~...',
      '...F...~~.F.',
    ],
    heroes: [[1, 3], [0, 2], [1, 5], [0, 4], [0, 6]],
    enemies: [
      ['husk', 'Raider', 9, 3], ['husk', 'Raider', 10, 5], ['thorn', 'Thorn', 11, 2],
      ['hound', 'Ash Hound', 9, 6], ['acolyte', 'Acolyte', 11, 4],
    ],
  },
  {
    id: 2, name: 'The Pinewood Ambush', objective: 'Survive the ambush — rout every foe',
    rewardGold: 160, parTurns: 7,
    map: [
      'F.F..F..F.F.',
      '.F.F....F..F',
      '..F..##..F..',
      'F....##...F.',
      '.H.F....F.H.',
      'F...F..F...F',
      '.F...KK...F.',
      '..F..F..F...',
    ],
    heroes: [[5, 6], [4, 7], [7, 6], [5, 7], [6, 7]],
    enemies: [
      ['hound', 'Ash Hound', 1, 1], ['hound', 'Ash Hound', 10, 1], ['thorn', 'Thorn', 0, 3],
      ['thorn', 'Thorn', 11, 3], ['husk', 'Brute', 5, 1], ['acolyte', 'Acolyte', 6, 0],
      ['husk', 'Brute', 6, 2],
    ],
  },
  {
    id: 3, name: 'Ruins of the Ember Court', objective: 'Take the ruins — rout the court guard',
    rewardGold: 210, parTurns: 8,
    map: [
      '..F.RRRR.F..',
      '.H..R..R..H.',
      '....RVV R...'.replace(' ', '.'),
      '.F..R..R..F.',
      '....RRRR....',
      '.H.F....F.H.',
      '...F.KK.F...',
      '.F........F.',
    ],
    heroes: [[5, 7], [4, 6], [7, 7], [6, 6], [3, 7]],
    enemies: [
      ['husk', 'Court Guard', 5, 4], ['husk', 'Court Guard', 6, 4], ['thorn', 'Thorn', 4, 1],
      ['thorn', 'Thorn', 7, 1], ['acolyte', 'Acolyte', 5, 0], ['hound', 'Ash Hound', 2, 3],
      ['hound', 'Ash Hound', 9, 3], ['acolyte', 'Acolyte', 6, 0],
    ],
  },
  {
    id: 4, name: 'Two Bridges at Dusk', objective: 'Cross either bridge and rout the garrison',
    rewardGold: 260, parTurns: 8,
    map: [
      '..F..~~..F..',
      '.H...~~...H.',
      '.....=..R...',
      '.F...~~..F..',
      '....F~~.....',
      '.R...=...F..',
      '.....~~..H..',
      '..F.K~~.....',
    ],
    heroes: [[1, 3], [0, 2], [1, 5], [0, 4], [0, 6]],
    enemies: [
      ['husk', 'Garrison', 7, 2], ['husk', 'Garrison', 7, 5], ['thorn', 'Thorn', 9, 1],
      ['thorn', 'Thorn', 9, 6], ['acolyte', 'Acolyte', 10, 3], ['hound', 'Ash Hound', 8, 4],
      ['husk', 'Garrison', 10, 5], ['acolyte', 'Acolyte', 11, 2],
    ],
  },
  {
    id: 5, name: 'The Warlord’s Banner', objective: 'Defeat Warlord Vex and break his banner',
    rewardGold: 400, parTurns: 9,
    map: [
      '.F..RKKR..F.',
      'H...R..R...H',
      '..F.V..V.F..',
      '....F..F....',
      '.H..F..F..H.',
      'F....##....F',
      '.F...KK...F.',
      '...F....F...',
    ],
    heroes: [[5, 7], [4, 6], [7, 7], [6, 6], [3, 7]],
    enemies: [
      ['warlord', 'Warlord Vex', 5, 1], ['husk', 'Banner Guard', 4, 2], ['husk', 'Banner Guard', 7, 2],
      ['thorn', 'Thorn', 2, 1], ['thorn', 'Thorn', 9, 1], ['acolyte', 'Acolyte', 6, 0],
      ['hound', 'Ash Hound', 1, 4], ['hound', 'Ash Hound', 10, 4],
    ],
  },
];
export function missionById(id) { return MISSIONS.find((m) => m.id === id) || MISSIONS[0]; }
export function campaignProgressLabel(cleared) { return `${cleared} / ${MISSIONS.length} missions cleared`; }
