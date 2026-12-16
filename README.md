# dsh-sidebar-editor · 侧栏编辑器

[**简体中文**](README.md) · [English](README.en.md)

[![version](https://img.shields.io/badge/version-0.5.1-blue)](CHANGELOG.md)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![dsh](https://img.shields.io/badge/DSH-%E2%89%A50.2.0--rc.2-8b5cf6)](https://github.com/KunKun24/dsh-sidebar-editor)
[![downloads](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/KunKun24/dsh-plugin-stats/main/badges/dsh-sidebar-editor.json)](https://github.com/KunKun24/dsh-plugin-stats)

左侧栏放不下那么多入口？在「更多」菜单里加一项，把不想看见的按钮一个个关掉。

![侧栏编辑器演示](assets/demo-0.3.0.gif)

> DeepSeek Harness（DSH）插件，需要 DSH 0.2.0-rc.2 及以上。

## 它做什么

DSH 的左侧栏条目越装越多，官方只有「固定」一种整理方式：固定就留在侧栏，不固定就全部堆进「更多」。这个插件补上第三种选择——**让某个入口从侧栏消失，但仍然留在「更多」里**，需要时点一下还能打开。

入口就在你熟悉的那个菜单里：点「更多」，最下面多出一行 **编辑侧边栏…**。

## 功能

- **分组 + 拖动排序**：每行可归入「常用 / 插件 / 系统 / Agent」分组，面板按分组分段显示；按住某一行上下拖动就能调整顺序，刷新后保持
- **一键收起侧栏**：点「编辑侧边栏…」弹出居中弹窗，逐个切换想保留的入口，关掉立刻从左侧栏消失
- **隐藏 ≠ 删除**：被关掉的条目列在「更多」菜单底部的「已隐藏」分区，点一下照样打开对应面板
- **刷新还在**：开关状态存在浏览器 `localStorage`，重开页面、切换工作区都保持原样
- **随时恢复**：弹窗底部「全部显示」一键还原，也可以单个重新打开
- **内容多了能滚**：弹窗最大高度 78vh，条目超出时内部滚动，手机上也不会顶到屏幕外
- **不碰官方数据**：只加一条 CSS 规则和菜单项，不修改任何插件的注册、不改侧栏配置
- **搜索过滤**：条目多了也能一秒钟找到目标；**配置导入 / 导出**：隐藏列表导出为 JSON，换设备即还原
- **更新提示**：打开弹窗时比对 GitHub 最新 Release，有新版本显示 `vX.Y.Z 可用`（失败静默，不打扰使用）
- **失败自动降级**：菜单结构变化时注入会静默跳过，隐藏功能照常工作，不会白屏或报错

## 安装

### 方式一：Release 包（推荐）

```bash
dsh plugin --profile web add https://github.com/KunKun24/dsh-sidebar-editor/releases/download/v0.2.1/dsh-sidebar-editor-0.2.1.tgz
```

### 方式二：本地源码

```bash
dsh plugin --profile web add link:/path/to/dsh-sidebar-editor
```

装完刷新页面，点左侧栏「更多」，菜单底部会多出「编辑侧边栏…」。

## 使用

1. 点左侧栏底部的「更多」
2. 点「编辑侧边栏…」
3. 在弹窗里关掉不想要的入口——它们立刻从左侧栏消失，并出现在「更多」的「已隐藏」里
4. 想找回来：单个重新打开，或点「全部显示」

## 配置

没有配置文件，也没有需要手改的参数。所有开关都在弹窗里，状态存在浏览器的 `localStorage`：

| 键 | 内容 |
| --- | --- |
| `dsh-sidebar-editor:hidden` | 被隐藏入口的名字数组（JSON） |

换浏览器或换设备时状态不跟随；想清空就点弹窗里的「全部显示」。

## 限制与兼容

- 靠浏览器端识别侧栏条目（读按钮的 `aria-label`，其中固定按钮的文字形如「固定到侧边栏<名字>」）。DSH 改版换掉这套结构时，隐藏会失效但不影响其它功能
- 只隐藏可视行，不改插件本身的注册；插件卸载后残留的开关项会在弹窗里自动消失
- 「更多」菜单由 DSH 内置插件渲染，没有给第三方的扩展点，所以「编辑侧边栏…」是从浏览器端注入的；菜单改版时注入会跳过
- 实测 DSH 0.2.0-rc.2 → 0.3.0 可用（0.3.0 起直接按 `panelEntry > panelRow` 行结构读取条目，旧结构保留兜底）

## 数据与隐私

- 不联网、不发请求、不调用模型
- 只读写本机浏览器的 `localStorage`，不上传任何内容
- 宿主侧没有任何逻辑，不注册路由

## 版本与作者

- 版本 `0.1.0`，变更见 [CHANGELOG.md](CHANGELOG.md)
- 作者：困困 · GitHub [@KunKun24](https://github.com/KunKun24) · Telegram [@sad1881](https://t.me/sad1881)
- 许可：[MIT](LICENSE)
- 本插件使用 AIGC 辅助开发，已完成人工审阅与真机验证
