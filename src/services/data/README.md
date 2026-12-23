# 在售产品数据

`referenceProducts.json` 于 2026-11-30 从用户指定的页面读取：
https://testagent.sidlglobal.com/mk/products/on-sale

包含该页全部 35 个产品（34 个上架、1 个下架），以及各产品办理类型页面的 94 个类型、描述、权重、默认价格，和只读价格详情中的 260 个已配置代理等级价格。

- `MK-` 后的数字对应来源产品 ID。
- `sourceCategory` 保留来源类别名称；`category` 用于兼容现有业务分类。
- `defaultPrice` 在办理类型上保存，独立于代理等级价格。
- 来源未配置的代理等级价格用缺少对应 `pricing` 项表示，不能补零。
- 来源创建时间为空，保留为空。未设置封面的产品沿用页面现有占位图。
- 六个价格等级为 `l1`、`l2`、`l3`、`self`、`l4`、`ctrip`。

这是一次数据快照，不会自动同步来源网站。首次导入前的浏览器产品数据备份在 localStorage 的 `meika-products-before-reference-import`；导入完成后，后续本地编辑会正常保留。
