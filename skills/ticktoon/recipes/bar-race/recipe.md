# bar-race · 竞速排行榜

竖屏 `1080×1920@30` 的单幕数据动画：2–18 个实体从起始值增长到结束值，横条、数值、排名、年份和倒影同步变化。无旁白、无字幕，BGM 为紧张脉冲弦乐。

## 参数

`recipe.json` 的 `scenes[0].duration` 通常为 8–16 秒，`params` 包含：

| 字段 | 规则 |
|---|---|
| `title` | 必填，最多 28 字，单行；过长时自动缩字号 |
| `source` | 必填，最多 42 字；真实项目写真实来源，虚构数据必须标明“示例”或“虚构” |
| `startYear` / `endYear` | 必填数字，`endYear > startYear` |
| `items` | 必填，2–18 项 |
| `items[].label` | 必填，最多 8 字；建议 2–6 字，避免同名 |
| `items[].start` / `end` | 必填、非负有限数字，单位统一为亿元；建议 `end >= start` |
| `brand` | 可选，最多 16 字 |

不要传 `color`、`icon`、`image`、`values` 或逐年数据。颜色按 items 原始顺序分配，名次变化不换色。

## 生成与审查

```bash
tt new <dir> --recipe bar-race
tt generate --dir <dir>
cd <dir>
npm run check
```

这是确定性模板，不需要常规 `sheet` / `shot` 巡检；`npm run check` 通过后，按 SKILL 的工作台规则把 Studio 预览交给用户，由用户在工作台查看并点击导出按钮导出 MP4；只有用户明确要求导出 MP4 时，才执行 `npx ticktoon render --out out/film.mp4`。只有排查具体模板错误时，才按需定点截图。

模板只在起点和终点之间插值，不应把结果表述为真实逐年排名。需要真实逐年数据或自定义视觉时，改用普通 Ticktoon 项目。
