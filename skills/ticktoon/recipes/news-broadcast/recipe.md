# news-broadcast · 突发新闻

竖屏 `1080×1920@30` 的固定突发新闻卡：蓝色径向底、世界地图、网格与流动线、双行标题、红色来源徽标、逐字正文和可选品牌。**没有旁白和字幕**，声音只有键盘声与紧张 BGM。

## 创建与参数

```bash
tt new <dir> --recipe news-broadcast
# 或先创建 recipe.json，修改后再生成
tt new <dir> --recipe news-broadcast --no-generate
```

`recipe.json` 的 `scenes[0]` 需要显式 `duration`（示例为 10.5 秒），`params` 只有：

| 字段 | 规则 |
|---|---|
| `title` | 必填，最多 32 字符（整串含 `\n`）；`\n` 至多两行；中文每行 ≤10 字、英文每行 ≤16 字符；行首 `*` 表示黄色重点行 |
| `content` | 必填，2–6 个可见行（空行不计），每行建议 ≤13 字；**空一行即分段**，段距约两倍行距；行首 `*` 表示重点 |
| `source` | 必填，来源整串，前缀自己写（`消息来源：xxx` / `SOURCE: xxx`） |
| `brand` | 可选，最多 16 字；默认不显示 |

不要添加 `narration`、`code`、`setup` 或其他视觉字段。

分段写法和标题的字数观感：

```json
"title": "Typhoon Noru\n*comes ashore",
"content": "Gusts hit 210 km/h\nalong the eastern coast\n\n*120,000 lose power\nas two airports shut"
```

- 正文里的空行就是段落间隔：一个空行让段距比行距宽一格（约两倍行距）；连写多个空行只会继续拉长，所以分段只用**一个**空行。
- 标题两行合计的上限是 32 字符，但中文塞满 32 字会被缩字号（版式按每行 10 字设计），所以中文照旧按 ≤10 字/行写。
- 正文行数只数可见行，空行不占 2–6 的配额。

## 生成与审查

```bash
tt generate --dir <dir>
cd <dir>
npm run check
```

这是确定性模板，不需要常规 `sheet` / `shot` 巡检；`npm run check` 通过后，按 SKILL 的工作台规则把 Studio 预览交给用户，由用户在工作台查看并点击导出按钮导出 MP4；只有用户明确要求导出 MP4 时，才执行 `npx ticktoon render --out out/film.mp4`。只有排查具体模板错误时，才按需定点截图。

生成后的 `film.ts`、`scenes/`、字体、地图和 `timeline.json` 由生成器维护；需要改文案时只改 `recipe.json`，然后重新生成。

标题、正文、来源和品牌的视觉重心、字号收缩、打字速度、配色均已固定。`source` 里写什么就印什么，模板不拼前缀、不做语言判断。不要为单行文案手工调整模板；如果现有版式无法容纳内容，应删减文案或改用普通 Ticktoon 项目。
