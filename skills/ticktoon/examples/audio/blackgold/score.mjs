// 黑金：极简电子，为"画面 = f(t)"这支片子写的。
// 骨架 = 低频脉冲（可数）+ 单音色琶音（数据感）+ 长弦垫（空间）。鼓组不铺满，留白给画面。
// 情绪靠段落强度（1 陈述 / 2 推进 / 3 高潮），不靠堆乐器。
export default {
  name: '黑金极简：D 小调，低频脉冲可数，长弦垫撑空间，琶音当数据流',
  key: 'D minor',
  bpm: 120,
  human: 0.12,
  space: { size: 0.82, damp: 0.42, mix: 0.3 },
  chords: {
    1: ['Dm', 'Dm', 'Bb', 'Bb'],
    2: ['Dm', 'Bb', 'F', 'C'],
    3: ['Dm', 'Bb', 'F', 'Am'],
  },
  motif: 'D5:1 F5:.5 A5:.5 C6:1 A5:.5 G5:.5 | F5:1 E5:.5 D5:.5 A4:2',
  parts: [
    // 底：一条几乎不动的低音弦垫
    { name: 'sub bed', synth: 'strings', play: 'chord', pattern: 'x---------------', octave: 2, cut: 420, gain: 0.2, from: 0 },
    // 中层：暖弦
    { name: 'string pad', synth: 'strings', play: 'chord', pattern: 'x-------', octave: 3, cut: 1150, gain: 0.13, from: 1 },
    // 高层的空气
    { name: 'air pad', synth: 'pad', play: 'chord', pattern: 'x-------', octave: 5, cut: 3400, gain: 0.045, from: 2 },
    // 脉冲：每小节两记，能数出拍
    { name: 'pulse', synth: 'kick', pattern: 'x.......x.......', gain: 0.42, tune: 46, from: 1 },
    // 反拍的细碎
    { name: 'offbeat hat', synth: 'hat', pattern: '..x...x...x...x.', gain: 0.1, from: 2 },
    // 16 分的一层薄薄的高频
    { name: 'dust', synth: 'shaker', pattern: 'x.x.x.x.x.x.x.x.', gain: 0.05, from: 3 },
    // 低音线
    { name: 'bassline', synth: 'sub', play: 'bass', pattern: 'x.......x.......', octave: 1, gain: 0.17, from: 2 },
    // 数据流琶音
    { name: 'arp', synth: 'pluck', play: 'arp', pattern: { 1: 'x.x.x.x.', 2: 'x.x.xx.x', 3: 'x.xxx.xx' }, octave: 5, bright: 0.72, gain: 0.085, from: 1 },
    // 主题动机：只在最强段唱
    { name: 'motif', synth: 'bell', play: 'motif', gain: 0.1, from: 3 },
    // 落点：段落开头的弦乐重音
    { name: 'stab', synth: 'stab', play: 'chord', pattern: { 3: 'x...............' }, octave: 4, gain: 0.16, from: 3 },
  ],
};
