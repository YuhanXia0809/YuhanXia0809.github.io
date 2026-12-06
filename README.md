# 个人主页（GitHub Pages）

这是一个纯静态网站，没有任何构建步骤，不需要安装 Node、Ruby 或其他工具。所有内容都写在 `index.html` 里。

## 文件说明

- `index.html`：主页，所有文字、论文、新闻、简历条目都在这里。
- `404.html`：访问不存在的页面时显示的提示页。
- `assets/css/style.css`：样式（颜色、字体、排版）。
- `assets/js/main.js`：交互（深色模式、论文筛选、复制 BibTeX、人名高亮）。
- `assets/img/`：放照片的文件夹。
- `favicon.svg`：浏览器标签页上的小图标。
- `.nojekyll`：告诉 GitHub Pages 不要用 Jekyll 处理，请保留，内容为空。
- `.gitignore`：列出不上传的文件。旧的 `CV.pdf`（含有私人电话号码）和存放原始图片的 `图片/` 文件夹已被排除，不会被上传。

## 本地预览

双击 `index.html`，用浏览器打开即可。改完保存，刷新页面就能看到效果。

## 添加新内容

在 `index.html` 里搜索 `COPY-BLOCK`，每个模板上方都有说明：

- 新闻：复制新闻模板，放在列表最上面，最多保留 6 条。
- 论文：复制论文模板，放进对应年份的分组里（新的一年需要复制整个年份分组）。`data-type` 只能是 `conference`、`journal`、`workshop`、`preprint` 之一；BibTeX 里的 `&` 要写成 `&amp;`。没有的链接整行删掉，不要留空链接。
- 简历条目（教育、经历）：复制简历条目模板，最新的放最前面。
- 教学与报告：照模板里的那一行格式复制即可。
- 每年要手动改两处：页脚的 “Last updated” 日期；每年 10 月把简介里的 “second-year” 改成对应的年级。

## 更换照片

照片已经启用，文件是 `assets/img/profile.jpg`。要更换，用另一张正方形 JPEG（至少 480x480，不含位置信息）替换这个文件即可，`index.html` 不用改。

## 添加简历 PDF

1. 先确认 PDF 里没有电话号码等隐私信息。
2. 新建文件夹 `assets/cv/`，把文件命名为 `Yuhan_Xia_CV.pdf` 放进去。
3. 在 `index.html` 里搜索 `CV link`，把下一行的注释标记去掉。

## 人名高亮是怎么工作的

页面里同一个人的名字和代词（比如 I、my、作者列表里的名字）都用 `<span class="m" data-e="代号">` 标出，鼠标悬停或点击其中一个，整条指代链会被高亮。只有在正文里出现两次或以上的人才需要标注，具体规则见 `index.html` 中 `COREFERENCE RULES` 的注释；拿不准时宁可不标。

## 更新网站

网站已经发布在 `https://yuhanxia0809.github.io/`，对应仓库 `YuhanXia0809/YuhanXia0809.github.io` 的 `main` 分支。改完文件后，在这个文件夹里运行：

```
git add -A
git commit -m "说明这次改了什么"
git push
```

一两分钟后线上就会更新。看到的还是旧版时，按 Ctrl+F5 强制刷新。
