// 黑金的音效：金属、玻璃、电流、气流的短音。不用纸张与木头——那不是这支片子的材质。
// 与 blackgold-score 同调：D 小调（D F G A C）。
export default {
  name: '黑金：玻璃、金属与电流，落点是低频，转场是气流',
  space: { size: 0.55, mix: 0.2 },
  ambience: { use: 'roomtone', bright: 300, gain: 0.045 },
  vary: 0.06,
  sounds: {
    wood: { use: 'click', freq: 2200, noise: 0.35 },
    gong: { layers: [{ use: 'boom', gain: 0.55 }, { use: 'glint', note: 'D5', dur: 2.2, count: 5, gain: 0.45 }] },
    drum: { layers: [{ use: 'thud', freq: 72, felt: 800, decay: 9 }, { use: 'thud', freq: 64, felt: 800, decay: 9, delay: 0.17, gain: 0.75 }] },
    step: { use: 'click', freq: 900, noise: 0.6, gain: 0.4 },
    thud: { layers: [{ use: 'thud', freq: 88, felt: 1100, decay: 15 }, { use: 'click', freq: 2600, gain: 0.3 }] },
    stamp: { layers: [{ use: 'thud', freq: 74, decay: 12, felt: 900 }, { use: 'click', freq: 3200, noise: 0.5, gain: 0.5 }] },
    whoosh: { use: 'swish', color: 'air', from: 260, to: 2600 },
    impact: { layers: [{ use: 'thud', freq: 54, felt: 700, decay: 8 }, { use: 'boom', gain: 0.5 }, { use: 'glint', note: 'D4', dur: 1.4, count: 3, gain: 0.25 }] },
    pop: { use: 'blip', notes: ['D6', 'F6', 'A6', 'C7'] },
    tick: { use: 'click', freq: 3600, noise: 0.25, gain: 0.5 },
    click: { use: 'click', freq: 2800, noise: 0.5 },
    type: { use: 'key', bright: 3000 },
    riser: { use: 'swell', of: 'whir', dur: 1.2 },
    boom: { layers: [{ use: 'thud', freq: 48, decay: 6 }, { use: 'glint', note: 'D3', dur: 2, count: 3, gain: 0.35 }] },
    crackle: { use: 'crackle', gain: 0.5 },
    whir: { use: 'whir', gain: 0.45 },
    glint: { use: 'glint', note: 'A5', dur: 1.6, count: 4, gain: 0.4 },
  },
  hit: 'impact',
  rise: 'riser',
  logo: [
    { use: 'boom', gain: 0.7 },
    { use: 'glint', note: 'D5', dur: 2.4, count: 5, gain: 0.5, delay: 0.06 },
    { use: 'click', freq: 3400, gain: 0.35, delay: 0.02 },
  ],
};
