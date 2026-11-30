# Halio badges

清爽海蓝、纯文字、圆润胶囊的 README 徽章。流水线状态和 npm 版本自动更新，白天与夜间自动切换。手动配置、Agent Skill、在线编辑共用一个生成器，输出的 SVG 一致。

Ocean-blue, logo-free README badges. One renderer for humans, agents and the web.

<!-- halio:start -->
<a href="https://github.com/halil-pan#gh-light-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/light/signature.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan#gh-dark-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/dark/signature.svg#gh-dark-mode-only"></a>
<a href="https://www.npmjs.com/package/shiki#gh-light-mode-only"><img alt="npm demo version" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/light/npm.svg#gh-light-mode-only"></a>
<a href="https://www.npmjs.com/package/shiki#gh-dark-mode-only"><img alt="npm demo version" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/dark/npm.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halio-badges/actions/workflows/ci.yml?query=branch%3Amain#gh-light-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/light/build.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halio-badges/actions/workflows/ci.yml?query=branch%3Amain#gh-dark-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/dark/build.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halio-badges/blob/main/LICENSE#gh-light-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/light/license.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halio-badges/blob/main/LICENSE#gh-dark-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halio-badges/main/.badges/dark/license.svg#gh-dark-mode-only"></a>
<!-- halio:end -->

**[打开在线编辑器](https://halil-pan.github.io/halio-badges/)** · [配置示例](examples/basic.config.json) · [Agent Skill](skills/halio-badges/SKILL.md)

> 上面的 `build` 来自本仓库 CI；`npm demo` 展示 **shiki** 的真实 npm 版本，仅作功能示例。Halio 本身尚未发布到 npm。

## 你会得到什么

- 纯文字署名，保留已经确定的潮线样式。
- 两套 SVG：白天海蓝 `#0369A1`，夜间浅海蓝 `#38BDF8`。
- GitHub Actions 最新运行状态、npm dist-tag 版本、许可证及自定义静态徽章。
- 一份 JSON 配置、完整更新工作流、可独立运行的生成器。
- 不依赖第三方徽章渲染服务；图片保存在使用者自己的仓库。

## 手动使用

需要 **Node.js 22+**。运行生成器和在线页都没有第三方 npm 依赖。

```sh
git clone https://github.com/halil-pan/halio-badges.git
cd halio-badges

node bin/halio.mjs init \
  --project /absolute/path/to/your-project \
  --repo your-name/your-project \
  --workflow ci.yml \
  --workflow-name CI \
  --branch main \
  --npm your-package \
  --name HL \
  --message "open source"
```

`--workflow` 是 `.github/workflows` 下的文件名；`--workflow-name` 是该文件里的顶层 `name`。这两个值共同决定读取和刷新哪一条流水线。没有 npm 包时省略 `--npm`。

也可以先复制 [配置模板](examples/basic.config.json)，修改后运行：

```sh
node bin/halio.mjs init --project /absolute/path/to/your-project --config /absolute/path/to/halio.config.json
```

生成器会先检查冲突，保留已有文件。目标项目会得到：

```text
.halio/
  config.json                   # 手动和 Agent 都编辑这一份配置
  runtime/                      # 自包含生成器，后续更新不需要本工具仓库
.badges/
  light/*.svg
  dark/*.svg
  README.md                     # 可复制的 README 代码
.github/workflows/
  halio-badges.yml               # 自动刷新
HALIO-BADGES.md                  # 接入说明和 README 代码
```

把 `HALIO-BADGES.md` 中的徽章代码粘贴到项目 README，提交这些文件到配置中的分支，然后在 Actions 里手动运行一次 **Halio badges**。更新工作流需要出现在仓库的**默认分支**，所选分支也应包含配置和运行文件；通常直接使用默认分支即可。

之后编辑 `.halio/config.json`，运行：

```sh
node .halio/runtime/bin/halio.mjs validate --config .halio/config.json
node .halio/runtime/bin/halio.mjs generate --config .halio/config.json
```

这会同步 SVG 和受管理的 `halio-badges.yml`，包括流水线名称、分支等触发设置。配置变更需要一起提交。自定义文字、链接、额外徽章和配色见 [完整配置说明](skills/halio-badges/references/configuration.md)。

## 自动更新怎样工作

所选流水线被请求、开始运行或完成时，更新工作流会读取该分支的**最新一次运行**并重新生成 SVG。每 6 小时还会检查 npm 版本，也支持手动刷新。静态页浏览时可以直接读取公开 API 预览。

流水线失败显示 `failing` 并使用红色；取消、跳过等结果使用明确文字和警告色；无记录、网络错误、API 限流和权限不足显示 `unavailable` 或 `not found`。npm 未发布显示 `not published`。不会用写死的成功状态替代失败。

更新只提交生成目录中的变化，使用 `[skip ci]` 避免循环触发。npm 定时检查与 GitHub 图片缓存可能造成延迟，并非 npm 发布后立即更新。保护分支若禁止机器人提交，需要使用项目批准的更新方式；不需要放宽分支保护。

公开仓库一般无需额外 token。命令行可通过环境变量 `GITHUB_TOKEN` 或 `GH_TOKEN` 读取私有仓库或提高 API 配额，工作流使用 GitHub 自带的 `GITHUB_TOKEN`。网页不收集 token，配置和图片不保存 token。

## 明暗模式

默认输出使用 GitHub 的 `#gh-light-mode-only` / `#gh-dark-mode-only` 图片标记，跟随 **GitHub 当前主题**显示对应 SVG。

在其他支持 HTML 的 Markdown 平台，可将 `markdownStyle` 改为 `picture`，使用 `<picture>` 和 `prefers-color-scheme` 跟随浏览器或系统偏好。不同 Markdown 平台的支持情况不同。两种模式引用的是同一组 SVG。

## Agent Skill

Skill 是可独立复制安装的标准目录：[`skills/halio-badges`](skills/halio-badges)。从本仓库安装到 Codex：

```sh
node scripts/install-skill.mjs
```

它会安装到 `$CODEX_HOME/skills/halio-badges`，未设置 `CODEX_HOME` 时使用 `~/.codex/skills/halio-badges`。已有同名 Skill 时保留原目录并停止。新开 Codex 对话后可使用：

```text
使用 $halio-badges 为当前项目添加徽章。
署名用 HL / open source，显示 CI 状态和 npm 最新版本。
```

Agent 会读取当前项目的仓库地址、包名和工作流；有多个流水线、包尚未发布或署名不明确时，再补问缺少的信息。它调用与手动操作、网页相同的生成器；安装 Skill 不会自动获得推送或发布权限。

其他支持 `SKILL.md` 的 Agent 可将该目录整体复制到对应技能目录。技能内附运行文件，不要求同时安装本项目或连接特定 MCP。

## 在线编辑

打开 **[Halio 编辑器](https://halil-pan.github.io/halio-badges/)**，可以：

- 修改署名、GitHub 仓库、工作流、npm 包、许可证和配色。
- 并排比较白天和夜间，刷新真实数据。
- 导入或直接编辑 JSON，复制 README 代码。
- 下载完整模板 ZIP，包含同一份配置、SVG、运行文件与更新工作流。

网页中的编辑留在浏览器里；下载模板后仍需提交到自己的仓库，自动更新才会运行。下载与命令行 `init` 的生成逻辑相同。

## 开发

```sh
npm run build       # 同步 Skill 中的运行文件、更新工作流，构建静态页
npm test            # 渲染、数据状态、CLI/Skill/网页一致性与文件保护
npm run check       # 检查可分发文件是否与源码一致
npm run preview     # http://127.0.0.1:4173
```

测试中的 ZIP 互操作校验使用 Python 3 标准库。用户使用生成器不需要 Python。

```text
src/                # 唯一的配置校验、SVG 渲染、数据读取、模板导出逻辑
bin/                # 命令行入口
web/                # 静态编辑器
scripts/            # 构建、预览与 Skill 安装
skills/halio-badges/ # 可独立安装的 Agent Skill，运行副本由构建同步
examples/           # 手动配置示例
test/               # 行为与一致性验证
.github/workflows/  # CI、徽章更新、Pages 发布
```

Pages 由仓库的 **GitHub Pages** 工作流部署。首次启用需在仓库 Settings → Pages 中选择 GitHub Actions；本仓库已经配置。

实现依据：[GitHub workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)、[GitHub Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[GitHub 明暗图片](https://github.blog/developer-skills/github/how-to-make-your-images-in-markdown-on-github-adjust-for-dark-mode-and-light-mode/)。

## License

[MIT](LICENSE) © 2026 Hailiang Pan
