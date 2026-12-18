# Pexels 实拍素材

实拍素材优先实时检索 Pexels：

```bash
node "$SKILL_DIR/platform/cli.mjs" assets fetch --project <dir> --provider pexels --orientation landscape
node "$SKILL_DIR/platform/cli.mjs" assets fetch --project <dir> --provider pexels --orientation portrait
```

- `src` 写 `pexels:<英文查询>`，也可以按 `meta.assets.queriesEn` 的顺序查询。
- 先用 `node "$SKILL_DIR/scripts/auth.mjs"` 检查 `PEXELS_API_KEY`；缺失时由用户自行执行 `node "$SKILL_DIR/scripts/auth.mjs" set PEXELS_API_KEY <key>`，不要把 key 发到对话或写进 `recipe.json`。环境变量 `PEXELS_API_KEY` 优先。
- 凭证只走 `PEXELS_API_KEY` 或 `~/.dh-video/credentials.json`；不要写进 `recipe.json`、生成项目或任务目录。
- 下载落在 `<工程>/out/media/pexels-<id>.mp4`，`recipe.json` 的 `params.src` 回写为相对项目根目录的 `out/media/pexels-<id>.mp4`；同 ID 文件命中缓存，不重复下载。
- 作者与授权写入 `pexels-manifest.json`。无 key、检索失败或下载失败都会直接报错，`recipe.json` 不回写，不会替换成内置素材；本地视频引用不需要 Pexels key。
- 获取后运行 `tt generate --dir <dir>`，生成器会把视频复制到 `assets/video/` 并写入 Ticktoon 3.0 资源声明。
