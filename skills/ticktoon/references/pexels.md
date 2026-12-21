# Pexels 实拍素材

实拍素材优先实时检索 Pexels：

```bash
node "$SKILL_DIR/platform/cli.mjs" assets fetch --project <dir> --provider pexels --orientation landscape
node "$SKILL_DIR/platform/cli.mjs" assets fetch --project <dir> --provider pexels --orientation portrait
```

- `src` 写 `pexels:<英文查询>`，也可以按 `meta.assets.queriesEn` 的顺序查询。
- 自动选片是「够长里最短的那条」，不保证画面配得上文案。挑好某一条后写 `pexels:<英文查询>#<id>`（id 是 Pexels 视频 id，例如 `pexels:cleanroom corridor#9574012`），查询只用于日志与 manifest，实际下载的就是这一条；时长不够窗口会直接报错，不会替你换片。
- 先用 `node "$SKILL_DIR/scripts/auth.mjs"` 检查 `PEXELS_API_KEY`；缺失时由用户自行执行 `node "$SKILL_DIR/scripts/auth.mjs" set PEXELS_API_KEY <key>`，不要把 key 发到对话或写进 `recipe.json`。环境变量 `PEXELS_API_KEY` 优先。
- 凭证只走 `PEXELS_API_KEY` 或 `~/.dh-video/credentials.json`；不要写进 `recipe.json`、生成项目或任务目录。
- 下载临时落在 `<工程>/out/media/pexels-<id>.mp4`，`recipe.json` 的 `params.src` 先回写为该缓存路径；同 ID 文件命中缓存，不重复下载。
- 作者与授权写入 `assets/video/pexels-manifest.json`。无 key、检索失败或下载失败都会直接报错，`recipe.json` 不回写，不会替换成内置素材；本地视频引用不需要 Pexels key。
- 获取后运行 `tt generate --dir <dir>`，生成器会把视频复制到 `assets/video/`、写入 Ticktoon 3.0 资源声明，并把 `recipe.json` 的 `params.src` 改为 `assets/video/...`。之后 `out/media/` 只是可删除的下载缓存，再次生成不需要它。
