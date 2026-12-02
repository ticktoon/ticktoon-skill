# ticktoon-assets

Ticktoon Skill 的二进制资产包：字体 / BGM / 音效 / 示例图片。

这个包不直接被代码 import。Ticktoon skill 的 `package.json` 将它声明为依赖，`npm install` 之后由 skill 的 `doctor.mjs --install` 读取 `checksums.json` 校验 SHA-256，并把文件复制到 skill 的 `assets/` 目录原位（编译期按 `<skill根>/assets/...` 路径解析）。

## 为什么独立成包

- skill 本体（SKILL.md、recipes、platform、scripts）只有约 2MB，便于 `npx skills add`、zip 分发与 Agent 技能市场安装
- 二进制资产（约 35MB）只在真正要创作时才需要，且通过 npm 镜像下载比 GitHub 直链更稳

## 更新资产

1. 修改本目录下的文件
2. 重新生成 `checksums.json`（对 `fonts/ bgm/ sfx/ image/` 全量 SHA-256）
3. 同步 `skills/ticktoon/assets/` 下的 `manifest.json` / `catalog.json` / `checksums.json`
4. bump 版本号，`npm publish --registry https://registry.npmjs.org`

