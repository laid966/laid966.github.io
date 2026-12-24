# 赵铖城的产品经理作品集

[主页](https://laid966.github.io/) · [中文简历](https://laid966.github.io/resume.html?lang=zh) · [English résumé](https://laid966.github.io/resume.html?lang=en)

网站由 GitHub Pages 从 main 分支根目录发布。访客可以查看作品与下载简历。中英文正文分别存放在 content.json 的 zh 和 en 中，共用联系方式和照片。**后台只需维护中文版**：保存或导出时，系统会用 LLM 将修改过的中文字段自动翻译成地道英文并同步到 en；未修改的英文字段保持原样。

## 在线编辑

1. 使用 laid966 登录 GitHub。后台支持两种登录令牌，任选其一：
   - **经典令牌（推荐，权限最全）**：打开[一键创建经典令牌](https://github.com/settings/tokens/new?scopes=repo&description=portfolio-admin)，已预选 `repo` 权限，选择有效期后生成并复制令牌；
   - **精细令牌（最小权限）**：打开[创建精细访问令牌](https://github.com/settings/personal-access-tokens/new)，仅选择 laid966.github.io 仓库，授予 Contents 的 Read and write 权限。
   请勿向其他人发送令牌。没有令牌也可以直接点后台的「离线编辑草稿」，导出 content.json 后到 GitHub 网页替换。
2. 在本站的 [管理页](https://laid966.github.io/admin.html) 输入令牌。页面向 GitHub 验证账号并读取 main 的最新内容。令牌只存在于本次打开的管理页面内存中，退出后需重新登录。请在受信任的设备上使用。
3. 只编辑中文版即可（英文版会在保存或导出时自动翻译同步），也可更新照片和联系方式。项目列表前 3 项为精选。填入「简历项目描述」才会进入简历。工作内容每行一条，可用全角竖线 ｜ 分隔加粗的短标题与正文。每段实习新增「角色概览」（始终显示在主页）、「能力标签」和「简历要点」（用于 PDF，留空则沿用工作内容）。自动翻译使用免费 LLM 服务（text.pollinations.ai），以术语表 + 已有英文作参考，只翻译改过的字段；若服务暂时不可用会提示重试，草稿不会丢失。
4. 预览主页和简历，必要时下载 JSON 备份。点击「保存并发布」后，后台将内容提交给 GitHub。公开仓库及其版本历史可被任何人查看，不要填入保密资料。GitHub Pages 完成部署后刷新公开页面。
5. 如果提示版本冲突，请先下载当前备份，再重新登录并合并修改。刷新页面会丢失未发布的编辑。旧版浏览器本地存档不自动发布。

站点用 GitHub 账号 ID 识别站长，由 GitHub 校验写入权限。请保持仓库只有本人有写入权限。撤销令牌可在 GitHub 个人设置中进行。开发接口见 [GitHub Contents 文档](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents)。

## 简历与本地维护

浏览器打印使用当前简历内容，选择 A4、100% 比例、关闭浏览器页眉页脚并另存为 PDF。修改内容后请复查页数，过长的内容会自然分页。直接下载按钮只在当前资料与预制 PDF 版本一致时显示。发布新资料后仍可使用打印导出，旧静态 PDF 在重新生成前仍可通过原文件路径访问。

本地用 `python -m http.server 8166 --bind 127.0.0.1` 预览。若要更新直接下载的文件，请在具备中文字体和 Edge 的电脑上运行以下命令，检查两份文件后将 assets 下的 PDF 与 js/pdf-version.js 一同提交。

```sh
python -m pip install playwright pymupdf
python _tools/build_pdf.py
```

网站使用原生 ES 模块，无前端构建步骤。首页使用本人正装照（可在后台更换），项目封面为概念配图，简历使用真实证件照。
