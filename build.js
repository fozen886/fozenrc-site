/**
 * 站点构建脚本
 * 用法：node build.js   （或 npm run build）
 *
 * 数据来源：
 *   data/products/*.json   每个产品一个文件（标题、排序、封面、图集、Markdown 详情）
 *   data/settings.json     公司名称、电话、邮箱、地址、正式域名
 * 输出：
 *   dist/                  可直接部署的静态站点（Cloudflare Pages 输出目录）
 */
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const DATA = path.join(ROOT, 'data');
const TPL = path.join(ROOT, 'templates');

const settings = JSON.parse(fs.readFileSync(path.join(DATA, 'settings.json'), 'utf8'));

const esc = (s) =>
  String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const siteUrl = String(settings.siteUrl || '').replace(/\/+$/, '');

/* ---------------- SEO：面向海外搜索引擎的标题 / 描述 / 关键词 ---------------- */
const SEO_KEYWORDS =
  'RC upgrade parts, lipo bag, fireproof bag, lipo battery safe bag, SCX24 upgrade parts, TRX4-M upgrade parts, RC LED light bar, RC connector XT60 XT90, RC tool kit, silicone wire, OEM ODM RC parts, China RC parts manufacturer';
const SEO_PAGES = {
  'index.html': {
    title: 'RC Upgrade Parts, Lipo Fireproof Bag & RC Accessories Manufacturer | Fozen',
    desc: 'Dongguan Fozen Electronics manufactures RC upgrade parts (SCX24, TRX4-M, MN, MJX, SCX30), lipo fireproof bags, RC LED light systems, connectors & tools. Wholesale and OEM/ODM from China.',
  },
  'products.html': {
    title: 'RC Parts & Accessories Wholesale | 500+ RC Upgrade Parts, Lipo Bags & Tools - Fozen',
    desc: 'Browse 500+ RC parts from Dongguan Fozen Electronics: lipo fireproof bags, SCX24 / TRX4-M / MN / MJX / SCX30 upgrade parts, RC LED lights, connectors, chargers and tools. Factory-direct wholesale & OEM/ODM.',
  },
  'about.html': {
    title: 'About Us | Dongguan Fozen Electronics - RC Parts Manufacturer',
    desc: 'Dongguan Fozen Electronics is a China RC parts manufacturer with 10 CNC machines and 5 connector production lines, producing lipo fireproof bags, RC upgrade parts, tools and OEM/ODM accessories.',
  },
  'oem.html': {
    title: 'OEM / ODM RC Parts Manufacturing | Dongguan Fozen Electronics',
    desc: 'Custom OEM/ODM manufacturing for RC upgrade parts, lipo fireproof bags, connectors and RC accessories. 10 CNC machines, 5 connector lines, factory-direct from Dongguan, China.',
  },
  'quote.html': {
    title: 'Request a Quote | RC Parts Wholesale & OEM/ODM - Fozen',
    desc: 'Get a factory-direct quote for RC upgrade parts, lipo fireproof bags, RC LED lights, connectors and tools. Send your inquiry to Dongguan Fozen Electronics; we reply within 24 hours.',
  },
  'contact.html': {
    title: 'Contact Us | Dongguan Fozen Electronics - RC Parts Supplier',
    desc: 'Contact Dongguan Fozen Electronics for RC parts wholesale, OEM/ODM and customization: lipo fireproof bags, SCX24 / TRX4-M upgrade parts, RC LED lights, connectors and tools.',
  },
  'news.html': {
    title: 'News & RC Guides | Dongguan Fozen Electronics',
    desc: 'Product updates, RC upgrade guides and wholesale news from Dongguan Fozen Electronics - lipo fireproof bags, SCX24 / TRX4-M upgrade parts, RC LED lights and more.',
  },
};

/* 类目与分页设置：类目顺序与原站一致，新增未知类目会自动追加到侧栏末尾 */
const CATEGORIES = [
  'Lipo Bag / Fireproof Bag',
  'RC LED Light System',
  'RC Upgrade Part',
  'RC Tool',
  'RC Accessories',
  'RC Connector',
  'RC Charger Adapter',
  'RC wheel & tire',
  'silicone wire',
  'SCX24',
  'TRX4-M Upgrade Part',
  'MN Upgrade parts',
  'MJX Upgrade parts',
  'SCX30',
];
const PAGE_SIZE = 9;

/* ---------------- 写页面（注入 SEO 标题/描述/关键词，填了 siteUrl 时补 canonical / og 标签） ---------------- */
function writePage(file, html, seo) {
  const meta = seo || SEO_PAGES[file];
  if (meta) {
    if (meta.title) html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`);
    if (meta.desc) html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(meta.desc)}">`);
  }
  html = html.replace('</head>', `<meta name="keywords" content="${esc(SEO_KEYWORDS)}">\n</head>`);
  if (siteUrl) {
    const url = siteUrl + '/' + (file === 'index.html' ? '' : file);
    const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    const tags = [
      `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:title" content="${title}">`,
      desc ? `<meta property="og:description" content="${desc}">` : '',
    ]
      .filter(Boolean)
      .join('\n');
    html = html.replace('</head>', tags + '\n</head>');
  }
  // 搜索框改成真正的 GET 表单：提交后带关键词跳到 products.html
  html = html.replace(
    /<div class="searchbox">([\s\S]*?)<\/div>/,
    '<form class="searchbox" action="products.html" method="get">$1</form>'
  );
  html = html.replace(
    /(<form class="searchbox"[^>]*>[\s\S]*?<input)([^>]*)(>)/,
    '$1$2 name="q"$3'
  );
  html = html.replace(
    /(<form class="searchbox"[^>]*>[\s\S]*?<button)([^>]*)(>)/,
    '$1$2 type="submit"$3'
  );
  // 注入表单接口配置 + 表单脚本（所有页面统一带上）
  const formsCfg =
    `<script>window.SITE_FORMS=${JSON.stringify({
      quote: String(settings.formQuote || '').trim(),
      contact: String(settings.formContact || '').trim(),
    })};window.SITE_EMAIL=${JSON.stringify(String(settings.email || ''))};</script>\n` +
    `<script src="assets/forms.js" defer></script>\n`;
  html = html.replace('</body>', formsCfg + '</body>');
  fs.writeFileSync(path.join(DIST, file), html);
}

/* ---------------- 读取产品 ---------------- */
function readProducts() {
  const dir = path.join(DATA, 'products');
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const p = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      p.slug = f.replace(/\.json$/, '');
      return p;
    })
    .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999) || String(a.title).localeCompare(String(b.title)));
}

/* ---------------- 工具 ---------------- */
// 图片字段可能是 "xxx.jpg"、"/assets/img/xxx.jpg"、"/src/assets/img/xxx.jpg"
function imgPath(v) {
  v = String(v || '').trim();
  if (!v) return '';
  if (/^(https?:)?\/\//.test(v) || v.indexOf('data:') === 0) return v;
  return 'assets/img/' + v.split('?')[0].split('/').pop();
}

// 站点级占位符替换（电话 / 邮箱 / 地址）
function applyTokens(html) {
  const addressHtml = esc(settings.address || '').replace(/Dongguan City,\s*/i, 'Dongguan City,<br>');
  return html
    .replace(/\{\{phone\}\}/g, esc(settings.phone))
    .replace(/\{\{email\}\}/g, esc(settings.email))
    .replace(/\{\{address\}\}/g, addressHtml)
    .replace(/\{\{siteName\}\}/g, esc(settings.siteName));
}

// Markdown -> HTML
function mdToHtml(md) {
  let html = marked.parse(String(md || ''), { gfm: true, breaks: false });
  // Pages CMS 上传的图片存成 /assets/img/xxx.jpg，这里统一成相对路径
  html = html.replace(/(src|href)="\/?(?:src\/)?assets\/img\//g, '$1="assets/img/');
  return html;
}

/* ---------------- 构建 ---------------- */
const products = readProducts();

// 1. 清空并重建 dist
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 2. 复制静态资源
fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });

// 3. 普通页面（首页 / 关于 / OEM / 报价 / 联系 / 新闻）
const staticPages = ['index.html', 'about.html', 'oem.html', 'quote.html', 'contact.html', 'news.html'];
for (const name of staticPages) {
  let html = fs.readFileSync(path.join(SRC, name), 'utf8');
  html = applyTokens(html);
  if (name === 'index.html') {
    // 首页轮播只放前 12 个（原站首页数量），其余产品进入产品列表页
    const rows = products.slice(0, 12).map((p) => [p.title || '', imgPath(p.cover).replace('assets/img/', ''), p.slug + '.html']);
    html = html.replace(
      /\/\*PRODUCTS_START\*\/[\s\S]*?\/\*PRODUCTS_END\*\//,
      '/*PRODUCTS_START*/\nconst products=' + JSON.stringify(rows) + ';\n/*PRODUCTS_END*/'
    );
  }
  writePage(name, html);
}

// 4. 产品列表页：侧栏类目可筛选，底部分页可翻页（列表 HTML 全量输出，便于搜索引擎抓取）
let plist = fs.readFileSync(path.join(SRC, 'products.html'), 'utf8');
plist = applyTokens(plist);
const cards = products
  .map(
    (p) =>
      `<a class="plist-card" data-cat="${esc(p.category || 'RC Accessories')}" href="${p.slug}.html"><div class="pic"><img src="${imgPath(
        p.cover
      )}" alt="${esc(p.title)}" loading="lazy"></div><h3>${esc(p.title)}</h3></a>`
  )
  .join('');
const extraCats = products
  .map((p) => p.category)
  .filter((c) => c && CATEGORIES.indexOf(c) === -1)
  .filter((c, i, a) => a.indexOf(c) === i)
  .sort();
const sidebarCats = ['all'].concat(CATEGORIES).concat(extraCats);
const sidebarHtml = sidebarCats
  .map(
    (c) =>
      `<a href="products.html#cat=${encodeURIComponent(c)}&page=1" data-cat="${esc(
        c
      )}" class="${c === 'all' ? 'active' : ''}">${c === 'all' ? 'All Products' : esc(c)}</a>`
  )
  .join('');
const pages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
const pagerHtml =
  `<a href="#" data-nav="prev" aria-label="Previous">&lt;</a>` +
  `<span id="pageNumbers"></span>` +
  `<a href="#" data-nav="next" aria-label="Next">&gt;</a>` +
  `<span style="border:0;background:none">&nbsp;go to&nbsp;</span>` +
  `<input type="number" data-go min="1" max="${pages}" value="1" aria-label="Page number">` +
  `<button type="button" data-go>Go</button>`;
plist = plist.replace('<!--CATEGORIES-->', sidebarHtml);
plist = plist.replace('<!--PAGINATION-->', pagerHtml);
plist = plist.replace('class="plist-items"', `class="plist-items" data-page-size="${PAGE_SIZE}"`);
plist = plist.replace('<!--PRODUCTS_GRID-->', cards);
writePage('products.html', plist);

// 5. 产品详情页
const detailTpl = fs.readFileSync(path.join(TPL, 'detail.html'), 'utf8');
const detailJs = `<script>
(function(){
  var thumbs=document.querySelectorAll('#thumbs img');
  var main=document.getElementById('mainImg');
  thumbs.forEach(function(t){t.addEventListener('click',function(){main.src=t.getAttribute('data-src');thumbs.forEach(function(x){x.classList.remove('active')});t.classList.add('active');});});
  var s=document.getElementById('shareBtn');
  if(s){s.addEventListener('click',function(){if(navigator.share){navigator.share({title:document.title,url:location.href});}else{alert('Link copied: '+location.href);}});}
})();
</script>`;

for (const p of products) {
  const cover = imgPath(p.cover);
  let gallery = (p.gallery || []).map(imgPath).filter(Boolean);
  if (!gallery.length && cover) gallery = [cover];
  const main = gallery[0] || cover || '';
  const thumbs = gallery
    .map((g, i) => `<img src="${g}" data-src="${g}" class="${i === 0 ? 'active' : ''}" alt="">`)
    .join('');
  const shortTitle = p.title.length > 40 ? p.title.slice(0, 40) + '...' : p.title;

  const mainHtml = `
<section class="pagebanner" style="background-image:url(assets/img/20201219105250d707d4.png)"><h1>Product Showroom</h1></section>
<div class="container breadcrumb"><a href="index.html">Home</a><span>/</span><a href="products.html">Product</a><span>/</span>${esc(
    shortTitle
  )}</div>

<section class="detail">
  <div class="container">
    <div class="detail-top">
      <div class="detail-pics">
        <div class="main"><img id="mainImg" src="${main}" alt="${esc(p.title)}"></div>
        <div class="thumbs" id="thumbs">${thumbs}</div>
      </div>
      <div class="detail-info">
        <h1>${esc(p.title)}</h1>
        <div class="detail-actions">
          <a href="quote.html" class="btn-dark"><i class="fa fa-envelope-o"></i> enquiry</a>
          <button class="btn-line" id="shareBtn"><i class="fa fa-share-alt"></i> share</button>
        </div>
      </div>
    </div>
    <div class="detail-body">
      <div style="border-bottom:1px solid #eee;padding-bottom:12px;margin-bottom:24px"><strong style="font-size:16px;color:#333">Product Detail</strong></div>
      <div class="rich-detail">${mdToHtml(p.description)}</div>
    </div>
  </div>
</section>
${detailJs}`;

  let html = applyTokens(detailTpl);
  html = html
    .replace(/\{\{PAGE_TITLE\}\}/g, esc((p.title || 'Product') + ' - ' + (settings.siteName || '')))
    .replace('{{MAIN}}', mainHtml);
  // 每个产品页独立描述：截断过长产品名，控制在搜索引擎友好长度
  const catName = String(p.category || 'RC Accessories').trim();
  const rawTitle = String(p.title || 'RC Part').trim();
  // 若标题已补上类目词，则不再重复拼接，并按词边界截断，避免截出半个词
  const appendedCat = /\s-\s(RC Upgrade Parts|RC Tool|RC Accessories|RC Charger Adapter|RC Wheels & Tires)$/i.test(rawTitle);
  const limit = appendedCat ? 150 : 110;
  let shortName = rawTitle;
  if (shortName.length > limit) {
    shortName = shortName.slice(0, limit);
    if (appendedCat) shortName = shortName.replace(/\s+\S*$/, '');
  }
  const detailDesc =
    shortName +
    (appendedCat ? '' : ' - ' + catName) +
    '. Factory-direct wholesale & OEM/ODM from Dongguan Fozen Electronics, China. Inquiry welcome.';
  writePage(p.slug + '.html', html, { desc: detailDesc });
}

// 6. robots.txt / sitemap.xml（填了 siteUrl 才生成 sitemap）
const urls = ['index.html', 'products.html', 'about.html', 'oem.html', 'quote.html', 'contact.html', 'news.html'].concat(
  products.map((p) => p.slug + '.html')
);
fs.writeFileSync(
  path.join(DIST, 'robots.txt'),
  siteUrl
    ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
    : 'User-agent: *\nAllow: /\n'
);
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  const body = urls
    .map((u) => `  <url><loc>${siteUrl}/${u === 'index.html' ? '' : u}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n');
  fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
  );
}

console.log(`构建完成：${products.length} 个产品 + ${staticPages.length + 1} 个固定页面 -> dist/`);
if (!siteUrl) console.log('提示：data/settings.json 的 siteUrl 为空，未生成 sitemap.xml');
