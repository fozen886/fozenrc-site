# fozenrc.com 官网 · 源码仓库

> 正式域名：**www.fozenrc.com**（`data/settings.json` 的 `siteUrl` 已填好，构建时自动生成 `sitemap.xml`、`robots.txt` 和每页 canonical / og 标签）

纯静态站点：**内容存数据、构建生成页面**。改文案/加产品不需要碰 HTML。

| 目录 | 作用 |
|------|------|
| `data/products/*.json` | **553 个产品**，每个一个文件：名称、类目、排序、封面、图集、Markdown 详情 |
| `data/settings.json` | 公司名称、电话、邮箱、地址、正式网址、两个 Formspree 表单接口 |
| `src/` | 页面骨架与图片（`src/assets/img/` 共 5536 张 + `forms.js` 表单提交 + `plist.js` 类目/分页） |
| `templates/detail.html` | 产品详情页模板 |
| `build.js` | 构建脚本：读取 `data/` 生成 `dist/`（560 个页面：7 固定页 + 553 产品页） |
| `dist/` | 构建产物，部署的就是它（不要手改） |
| `.pages.yml` | Pages CMS 后台的界面配置 |

## 本地构建与预览

```bash
npm install        # 首次需要
node build.js      # 生成 dist/
python3 -m http.server 8899 -d dist   # 打开 http://localhost:8899
```

## 部署（Cloudflare Pages）

1. 把本目录推到 GitHub 仓库（公开或私有都行）
2. Cloudflare 后台 → **Workers & Pages → Create → Pages → Connect to Git** → 选仓库
3. 构建设置：
   - Framework preset：`None`
   - Build command：`npm install && node build.js`
   - Build output directory：`dist`
   - 环境变量（可选）：`NODE_VERSION` = `20`
4. 保存部署，得到 `xxx.pages.dev`；以后每次 push 自动重新构建
5. **Custom domains** 里加 `www.你的域名.com` 和 `你的域名.com`

## 后台改内容（Pages CMS）

1. 打开 https://app.pagescms.org ，用 GitHub 登录，选中本仓库
2. 左侧两个栏目：
   - **产品 Products**：列表里点开改 / 右上角 **Add entry** 新增（填名称、排序、封面、大图、详情）→ **Save**
   - **站点设置**：改电话、邮箱、地址、正式网址、两个表单接口地址
3. 保存后自动提交到 GitHub，Cloudflare 约 1 分钟自动构建上线

### 加一个产品的注意点

- 文件名 = 网址。新增时会用产品名称自动生成文件名（如 `new-lipo-bag.json` → `new-lipo-bag.html`），尽量用英文名称
- **封面图**建议用 `xxx_s.jpg` 这类小图（列表/首页用），**详情大图**用 `xxx_b.jpg`（详情页用）
- **排序 `order`** 数字越小越靠前，新页面名称就会排到对应位置
- **类目 `category`** 是下拉选择，决定它在产品列表页左侧哪个分类下出现；填错类目会跑到「RC Accessories」
- 新增产品排在最后（order 越大越靠后）；想让它进首页轮播，把 order 改成 1–12 之间
- 详情页的 **描述** 是 Markdown 富文本：标题、加粗、列表、插图都能直接排
- 上传的图片都进 `src/assets/img/`，文件名建议英文+数字，避免空格

## 手动改代码时

- 只改 `src/` 和 `data/`，不要改 `dist/`
- 页头页脚里有 `{{phone}}` `{{email}}` `{{address}}` 变量，构建时会替换成 `data/settings.json` 的值
- 首页产品轮播、产品列表页、12 个详情页都由 `data/products/` 自动生成

## 表单收件（Formspree）

- 询价表单 → 用 `formQuote`；联系表单 + 页脚订阅 → 用 `formContact`
- 在 https://formspree.io 建表单拿到 `https://formspree.io/f/xxxx` 地址，粘到后台「站点设置」即可
- 两个字段留空 = 演示模式（只弹提示不发邮件），不会报错
- 提交逻辑在 `src/assets/forms.js`，构建时自动注入到每个页面（`window.SITE_FORMS`）

## 产品列表页（类目筛选 + 分页）

- 左侧类目菜单可点击筛选，首项 **All Products** 显示全部；空类目显示提示文案
- 底部每页显示 9 个产品，页码、上一页/下一页、`go to` 输入框都可用
- 当前类目与页码会写进网址（如 `products.html#cat=RC%20Tool&page=1`），可直接分享或刷新恢复
- 553 个产品的卡片完整写在 HTML 里，搜索引擎能抓到全部链接；分页/筛选由 `src/assets/plist.js` 在浏览器端完成
- 目前 553 个产品分成 62 页；产品增加会自动多页，不需要手工改分页；新增类目会自动追加到侧栏末尾
- 首页轮播固定取排序最前的 12 个产品；图片优先用本地 `src/assets/img/`，未本地化的大图走原站 CDN 地址
