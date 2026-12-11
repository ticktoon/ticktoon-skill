# 公共 kit 开发与维护

本文面向 kit 维护者。Agent 使用现成词条与参数即可，不需要了解注册、扩展和内部实现。

## TT.mark 扩展词条

照 `mark.js` 内现有词条的模式：生成中心线点列 → 交给 `TT.pen.stroke`（或填充后调 `TT.pen.addBox`）→ 返回 `{ box, length }`。在 `entries` 里加 `desc` 和 `when`。禁止在词条里内嵌题材（“画一条鱼”不是词条，`arrow` + `circle` 组合才是）。

手绘形变统一用 `smoothWobble` / `loopPoints` 的低频正弦，不要给单个词条另造一套抖动参数；短元素先用 `shortAttenuation` 衰减幅度。

## TT.progress 扩展

后续进度形式继续放在 `TT.progress` 命名空间下，不新建平级命名空间。
