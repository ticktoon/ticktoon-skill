# Pexels 实拍素材流水线

本文说明 `footage` recipe 的 Pexels 检索、下载、缓存和回写。新闻、排行榜等其他 recipe 不使用这条素材链。

## 查询写法

在 `recipe.json` 的 `scenes[].params.src` 中写入：

```json
{
  "src": "pexels:city traffic night aerial",
  "start": 0,
  "title": "城市在夜色里\n保持流动",
  "kicker": "01 / CITY AFTER DARK",
  "credit": "auto"
}
```

也可按带 `src` 的场景顺序使用 `meta.assets.queriesEn`。素材窗口时长优先取 `params.dur`，其次 `scene.duration`，最后取 `meta.assets.segmentDuration`（默认 6 秒）。

## 获取命令

```bash
node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir <工程目录> --provider pexels --orientation landscape
node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir <工程目录> --provider pexels --orientation portrait
```

无 key、检索失败、时长不足或下载失败都会非零退出，不使用内置素材替代。

## 凭证

环境变量 `PEXELS_API_KEY` 优先，其次 `~/.dh-video/credentials.json`。检查或配置：

```bash
node "$SKILL_DIR/scripts/auth.mjs"
node "$SKILL_DIR/scripts/auth.mjs" set PEXELS_API_KEY <key>
```

不要把密钥写入 `recipe.json`、生成项目、日志或对话。

## 缓存与回写

- 视频缓存到 `<工程>/out/media/pexels-<id>.mp4`。
- `params.src` 回写为相对项目根目录的 `out/media/pexels-<id>.mp4`，供下一次 `tt generate` 读取。
- 已完成本地化的场景再次执行 `assets fetch` 不会重新搜索；若恢复 `pexels:` 查询，同 ID 文件只命中缓存。
- `<工程>/out/media/pexels-manifest.json` 保存 ID、查询、作者、原页、授权、下载地址等信息。
- `credit: "auto"` 会把 Pexels 作者回填到 `params.credit`。
- 获取后执行：

```bash
node "$SKILL_DIR/platform/cli.mjs" generate --dir <工程目录>
```

生成器会把视频复制到 `assets/video/`，写入 Ticktoon 3.0 的 video resource，并在模板中通过 `api.video(name, sourceTime)` 读取。
