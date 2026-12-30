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

/* 类目与分页设置：与原站一致，9 个一级类目 + RC Upgrade Part 下 6 个二级类目 */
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
];
const PARENT_CAT = 'RC Upgrade Part';
const SUB_CATEGORIES = [
  'Upgrade Parts',
  'SCX24',
  'TRX4-M Upgrade Part',
  'MN Upgrade parts',
  'MJX Upgrade parts',
  'SCX30',
];
const LEGACY_UPGRADE_CAT = 'RC Upgrade Part'; // 旧产品数据里 90 个通用升级件归在此值，构建时映射为 Upgrade Parts
const PAGE_SIZE = 9;

/* ---------------- 14 个独立类目页：专属 SEO 文案 + 英文介绍（面向 B2B 采购） ---------------- */
const CAT_SLUG = {
  'Lipo Bag / Fireproof Bag': 'lipo-bag-fireproof-bag',
  'RC LED Light System': 'rc-led-light-system',
  'RC Upgrade Part': 'rc-upgrade-part',
  'Upgrade Parts': 'upgrade-parts',
  'RC Tool': 'rc-tool',
  'RC Accessories': 'rc-accessories',
  'RC Connector': 'rc-connector',
  'RC Charger Adapter': 'rc-charger-adapter',
  'RC wheel & tire': 'rc-wheel-tire',
  'silicone wire': 'silicone-wire',
  'SCX24': 'scx24',
  'TRX4-M Upgrade Part': 'trx4-m-upgrade-part',
  'MN Upgrade parts': 'mn-upgrade-parts',
  'MJX Upgrade parts': 'mjx-upgrade-parts',
  'SCX30': 'scx30',
};
function catSlug(c) {
  return CAT_SLUG[c] || String(c).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const CAT_SEO = {
  'Lipo Bag / Fireproof Bag': {
    title: 'Lipo Fireproof Bag & Battery Safe Bag Wholesale | Manufacturer - Fozen',
    desc: 'Factory-direct lipo fireproof bags, explosionproof battery safe bags and fire resistant charging bags. Wholesale & OEM/ODM from Dongguan Fozen Electronics, China.',
    keywords: 'lipo bag, fireproof lipo bag, lipo battery safe bag, explosionproof battery bag, fire resistant charging bag, RC battery bag wholesale, OEM lipo bag',
    intro: 'Dongguan Fozen Electronics manufactures fireproof lipo battery bags, explosionproof charging safety bags and fire resistant e-scooter storage bags for RC hobbyists, drone pilots and e-mobility users. Made with silicone-coated fiberglass and double-stitched heat-resistant seams, our bags help contain thermal runaway during charging, storage and transport. We supply hobby shops, distributors and OEM/ODM brands worldwide at factory-direct prices.',
  },
  'RC LED Light System': {
    title: 'RC LED Light Bar & Light System Wholesale | OEM - Fozen',
    desc: 'Wholesale RC LED light bars, headlights, tail lights and rock lights for RC crawlers and trucks. Factory-direct OEM/ODM from Dongguan Fozen Electronics.',
    keywords: 'RC LED light bar, RC rock lights, RC crawler headlights, RC LED light system, RC truck lights wholesale, OEM RC LED',
    intro: 'Light up your RC crawler, truck or scale model with Fozen RC LED light systems. We produce LED light bars, headlights, tail lights, roof light bars and rock lights designed for 1/8, 1/10, 1/18 and 1/24 scale vehicles, with plug-and-play connectors for popular platforms. All units are quality tested and available for wholesale, distribution and OEM/ODM customization.',
  },
  'RC Upgrade Part': {
    title: 'RC Upgrade Parts Wholesale | CNC Aluminum & Brass Hop-Ups - Fozen',
    desc: 'Factory-direct RC upgrade parts: CNC aluminum, brass and alloy hop-ups for crawlers and trucks. 10 CNC machines, wholesale & OEM/ODM from China.',
    keywords: 'RC upgrade parts, CNC aluminum RC parts, brass RC hop ups, RC metal upgrade parts, RC tuning parts wholesale, OEM RC parts',
    intro: 'Upgrade performance and durability with Fozen precision CNC RC parts. Backed by 10 in-house CNC machines, we manufacture aluminum, brass and alloy hop-up parts including steering knuckles, axle housings, shock mounts, wheel hubs, skid plates and brackets. Tight tolerances, anodized finishes and strict QC make our parts a reliable choice for RC retailers, distributors and private-label brands.',
  },
  'Upgrade Parts': {
    title: 'RC Upgrade Parts Wholesale | CNC Aluminum & Brass Hop-Ups - Fozen',
    desc: 'Factory-direct general RC upgrade parts: CNC aluminum, brass and alloy hop-ups for crawlers and trucks. 10 CNC machines, wholesale & OEM/ODM from China.',
    keywords: 'RC upgrade parts, CNC aluminum RC parts, brass RC hop ups, RC metal upgrade parts, RC tuning parts wholesale, OEM RC parts',
    intro: 'Upgrade performance and durability with Fozen precision CNC RC parts. Backed by 10 in-house CNC machines, we manufacture aluminum, brass and alloy hop-up parts including steering knuckles, axle housings, shock mounts, wheel hubs, skid plates and brackets. Tight tolerances, anodized finishes and strict QC make our parts a reliable choice for RC retailers, distributors and private-label brands.',
  },
  'RC Tool': {
    title: 'RC Tools & Workstation Wholesale | Hex Drivers, Wrenches - Fozen',
    desc: 'Wholesale RC tools: hex drivers, nut drivers, pliers, shock tools, car stands and workstations. Factory-direct OEM/ODM from Dongguan Fozen Electronics.',
    keywords: 'RC tool kit, RC hex driver, RC nut driver, RC car stand, RC workstation, RC pliers wholesale, OEM RC tools',
    intro: 'Equip your RC bench with Fozen professional tools. Our range covers hex and nut drivers, wheel wrenches, shock and differential tools, pliers and cutters, body reamers, car stands, balancing platforms and complete workstations. Built from hardened steel and precision machined for repeat workshop use, all tools are available at wholesale pricing with custom logo and packaging options.',
  },
  'RC Accessories': {
    title: 'RC Accessories & Spare Parts Wholesale | Factory-Direct - Fozen',
    desc: 'Browse 100+ RC accessories and spare parts: hooks, straps, decals, mounts, bags and scale details. Wholesale & OEM/ODM from Dongguan Fozen Electronics.',
    keywords: 'RC accessories, RC spare parts, RC crawler accessories, RC scale details, RC parts wholesale, OEM RC accessories',
    intro: 'Fozen supplies a broad catalog of RC accessories and scale detail parts for crawlers, buggies, trucks and drones. From tow hooks, roof racks and tie-down straps to mounting brackets, protective bags and decorative parts, our accessories are designed for fitment across popular 1/8, 1/10, 1/16, 1/18 and 1/24 models. Ideal for hobby shops and distributors looking for a one-stop wholesale supplier.',
  },
  'RC Connector': {
    title: 'RC Connectors Wholesale | XT60, XT90, EC3, Deans, T-Plug - Fozen',
    desc: 'Factory-direct RC battery connectors: XT60, XT90, XT30, EC3, EC5, EC8, Deans, T-Plug and panel mounts. 5 connector lines, OEM/ODM from China.',
    keywords: 'XT60 connector, XT90 connector, EC3 connector, Deans plug, T plug, RC battery connector wholesale, OEM RC connectors',
    intro: 'Power your RC builds with Fozen high-current battery connectors. With 5 dedicated connector production lines, we manufacture XT60, XT90, XT30, EC3, EC5, EC8, T-Plug / Deans and panel-mount connectors in male and female versions, using gold-plated contacts and high-temperature nylon housings. Consistent crimp quality and low resistance make them a trusted choice for OEM packs, distributors and RC factories.',
  },
  'RC Charger Adapter': {
    title: 'RC Charger Adapters & Charging Cables Wholesale | Fozen',
    desc: 'Wholesale RC charger adapters, charging cables and balance leads for XT60, XT90, EC3, Tamiya, Traxxas and Deans. OEM/ODM from Dongguan Fozen.',
    keywords: 'RC charger adapter, RC charging cable, battery charge lead, balance lead, XT90 to EC3 adapter, OEM RC charger cables',
    intro: 'Fozen manufactures RC charging adapters and battery charge leads that connect almost any battery to your charger. Our lineup includes XT60, XT90, XT30, EC3, EC5, Tamiya, Traxxas and Deans combinations, plus parallel and balance charging cables. Built with flexible silicone wire and secure connectors, every adapter is 100% continuity tested before shipping and available for custom lengths and OEM branding.',
  },
  'RC wheel & tire': {
    title: 'RC Wheels & Tires Wholesale | Crawler Tires & Rims - Fozen',
    desc: 'Factory-direct RC wheels and tires for 1/8, 1/10, 1/18 and 1/24 crawlers and trucks. Compound tires, beadlock rims and inserts. OEM/ODM from China.',
    keywords: 'RC tires, RC wheels, RC crawler tires, RC beadlock rims, RC wheel and tire wholesale, OEM RC tires',
    intro: 'Find the right traction for any terrain with Fozen RC wheels and tires. We supply rubber crawler tires, foam inserts, plastic and metal rims, beadlock wheels and complete mounted sets for 1.3", 1.55", 1.9", 2.2" and larger scales. Multiple tread patterns and rubber compounds are available, with custom molding and private-label packaging supported for OEM/ODM partners.',
  },
  'silicone wire': {
    title: 'RC Silicone Wire Wholesale | 12AWG-24AWG Flexible Battery Wire - Fozen',
    desc: 'Factory-direct ultra-flexible silicone wire in 12AWG to 24AWG for RC batteries, motors and wiring harnesses. Tinned copper, OEM/ODM from China.',
    keywords: 'silicone wire, RC silicone wire, 12AWG silicone wire, 14AWG silicone wire, flexible battery wire, tinned copper wire wholesale',
    intro: 'Fozen supplies high-flex silicone insulated wire built for RC power systems. Available from 12AWG to 24AWG in red, black and custom colors, our wire uses finely stranded tinned copper conductors and heat-resistant silicone jacket that stays supple in cold weather and handles high current with low voltage drop. Supplied on spools or cut to length for hobby shops, battery assemblers and OEM harness makers.',
  },
  'SCX24': {
    title: 'SCX24 Upgrade Parts Wholesale | Axial SCX24 Hop-Ups - Fozen',
    desc: 'Factory-direct SCX24 upgrade parts: brass axle wideners, metal links, wheels, tires, servo mounts and bodies. Wholesale & OEM/ODM from China.',
    keywords: 'SCX24 upgrade parts, Axial SCX24 hop ups, SCX24 brass axle wideners, SCX24 wheels and tires, SCX24 parts wholesale, OEM SCX24',
    intro: 'Take the Axial SCX24 further with Fozen precision upgrade parts. Our SCX24 lineup includes brass axle wideners and weights, CNC aluminum links and shock mounts, portal axle housings, steel gears, wheel hubs, 1.0" wheels and tires, LED lights and body accessories. Designed for direct bolt-on fitment and tested on real crawlers, all parts are available at wholesale prices with OEM/ODM support.',
  },
  'TRX4-M Upgrade Part': {
    title: 'TRX4-M Upgrade Parts Wholesale | Traxxas TRX4-M Hop-Ups - Fozen',
    desc: 'Factory-direct TRX4-M upgrade parts: brass axle wideners, bearing kits, metal links, wheels and skid plates. Wholesale & OEM/ODM from China.',
    keywords: 'TRX4-M upgrade parts, Traxxas TRX4M hop ups, TRX4M brass axle wideners, TRX4M bearing kit, TRX4M parts wholesale, OEM TRX4M',
    intro: 'Build a tougher, more capable Traxxas TRX-4M with Fozen upgrade parts. We produce brass axle wideners, complete bearing kits, CNC aluminum steering and suspension links, skid plates, shock towers, wheel hubs, tires and scale accessories engineered specifically for the 1/18 TRX-4M platform. Backed by in-house CNC machining and strict QC, available wholesale and for custom OEM programs.',
  },
  'MN Upgrade parts': {
    title: 'MN Upgrade Parts Wholesale | MN82 MN78 MN99S Hop-Ups - Fozen',
    desc: 'Factory-direct MN upgrade parts for MN82, MN78, MN99S and MN scale crawlers: metal axles, links, wheels and bodies. OEM/ODM from China.',
    keywords: 'MN upgrade parts, MN82 upgrade parts, MN78 metal parts, MN99S hop ups, MN crawler parts wholesale, OEM MN parts',
    intro: 'Fozen manufactures metal upgrade and spare parts for the popular MN series scale crawlers, including MN82, MN78, MN99S and related models. Our range covers CNC axles and gears, metal suspension links, drive shafts, wheel hubs, tires, bumpers and scale accessories. Precision machined for reliable fitment, offered at factory-direct wholesale rates with OEM/ODM customization.',
  },
  'MJX Upgrade parts': {
    title: 'MJX Upgrade Parts Wholesale | MJX H12 H16 Hyper Go Hop-Ups - Fozen',
    desc: 'Factory-direct MJX upgrade and spare parts for H12, H16, 14209, 14301 series: metal driveshafts, gears, shocks and bodies. OEM/ODM from China.',
    keywords: 'MJX upgrade parts, MJX H16 parts, MJX H12 hop ups, MJX Hyper Go spare parts, MJX metal driveshaft, OEM MJX parts',
    intro: 'Keep MJX Hyper Go buggies and trucks running strong with Fozen upgrade and replacement parts. We supply metal driveshafts, steel gears, aluminum shock towers and shocks, steering linkages, wheel hubs, tires and spare components for MJX H12, H16, 14209, 14301 and related models. Manufactured to consistent tolerances and available for wholesale distribution and OEM/ODM branding.',
  },
  'SCX30': {
    title: 'SCX30 Upgrade Parts & Accessories Wholesale | Fozen',
    desc: 'Factory-direct SCX30 upgrade parts and accessories: metal links, wheels, tires, brass weights and scale details. Wholesale & OEM/ODM from China.',
    keywords: 'SCX30 upgrade parts, Axial SCX30 parts, SCX30 hop ups, SCX30 wheels and tires, SCX30 accessories wholesale, OEM SCX30',
    intro: 'Explore Fozen upgrade parts and accessories for the Axial SCX30 micro crawler. Our growing SCX30 range includes metal suspension links, brass weights, precision wheel hubs, small-scale wheels and tires, LED lights and scale detail parts. Every piece is checked for fitment and durability, and we support wholesale orders as well as OEM/ODM production for RC brands and distributors.',
  },
};
const CAT_FAQ = [
  ['What is your minimum order quantity (MOQ)?', 'For in-stock items we welcome small trial orders so you can test quality before scaling up. For OEM/ODM custom production, MOQ depends on the part and customization; contact us for a quick quote.'],
  ['Do you offer OEM / ODM and custom logo or packaging?', 'Yes. With 10 CNC machines, 5 connector production lines and in-house assembly, we support custom logo, color, surface finish, packaging and product development for RC brands and distributors.'],
  ['How long is the lead time?', 'Stock items usually ship within 3-7 working days. Custom or bulk production typically takes 15-30 days depending on quantity and specification. We confirm the exact schedule on every order.'],
  ['Do you ship worldwide?', 'Yes. We ship globally via DHL, FedEx, UPS, air freight and sea freight, and can consolidate multiple items into one shipment. Send us your address and we will calculate the best shipping option.'],
];

/* ---------------- 写页面（注入 SEO 标题/描述/关键词、canonical/og、JSON-LD、GA4） ---------------- */
function writePage(file, html, seo) {
  const meta = seo || SEO_PAGES[file];
  const kw = (meta && meta.keywords) ? meta.keywords : SEO_KEYWORDS;
  if (meta) {
    if (meta.title) html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`);
    if (meta.desc) html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(meta.desc)}">`);
  }
  html = html.replace('</head>', `<meta name="keywords" content="${esc(kw)}">\n</head>`);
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

    // JSON-LD 结构化数据：全站 Organization + WebSite，逐页再并入专属节点（Product / CollectionPage / BreadcrumbList 等）
    const orgLd = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings.siteName || 'Dongguan Fozen Electronics Co.,Ltd',
      url: siteUrl + '/',
      logo: siteUrl + '/assets/img/202012181803212bfa64.jpg',
      email: String(settings.email || '').trim() || undefined,
      telephone: String(settings.phone || '').trim() || undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'No.8 Xiwang Road, Changan Town, Dongguan City',
        addressRegion: 'Guangdong',
        addressCountry: 'CN',
      },
    };
    const siteLd = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings.siteName || 'Fozen',
      url: siteUrl + '/',
      potentialAction: {
        '@type': 'SearchAction',
        target: siteUrl + '/products.html?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    };
    const ldNodes = [orgLd, siteLd].concat((meta && meta.jsonLd) ? meta.jsonLd : []);
    const ldTag = ldNodes
      .map((n) => `<script type="application/ld+json">${JSON.stringify(n).replace(/</g, '\\u003c')}</script>`)
      .join('\n');
    html = html.replace('</head>', ldTag + '\n</head>');
  }
  // GA4 统计代码：在后台「站点设置」填入 G-XXXXXXXXXX 即自动启用
  const ga4 = String(settings.ga4Id || '').trim();
  if (/^G-[A-Z0-9]+$/i.test(ga4)) {
    const ga4Tag =
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(ga4)}"></script>\n` +
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(ga4)}');</script>\n`;
    html = html.replace('</head>', ga4Tag + '</head>');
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
  // 一级类目 RC Upgrade Part 的二级类目收缩/展开（所有页面统一生效）
  const sidebarToggleJs = `<script>(function(){
  var a=document.querySelector('.sidebar a[data-parent-toggle]');
  var box=document.querySelector('.sidebar [data-subcats]');
  if(!a||!box)return;
  var KEY='fozen_subcats_collapsed',collapsed=false;
  try{collapsed=sessionStorage.getItem(KEY)==='1'}catch(e){}
  function apply(){
    box.classList.toggle('collapsed',collapsed);
    a.classList.toggle('expanded',!collapsed);
    a.setAttribute('aria-expanded',collapsed?'false':'true');
  }
  apply();
  a.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    collapsed=!collapsed;
    try{sessionStorage.setItem(KEY,collapsed?'1':'0')}catch(err){}
    apply();
  },true);
})();</script>\n`;
  html = html.replace('</body>', formsCfg + sidebarToggleJs + '</body>');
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
      // 兼容旧产品数据：原 RC Upgrade Part 下的通用升级件 -> 新二级类目 Upgrade Parts
      if ((p.category || '').trim() === LEGACY_UPGRADE_CAT) p.category = 'Upgrade Parts';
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
    // 首页产品卡片也新开页面打开完整详情页
    html = html.replace("c.className='prod-card';c.href=link;", "c.className='prod-card';c.href=link;c.target='_blank';c.rel='noopener';");
  }
  writePage(name, html);
}

// 4. 产品列表页：侧栏类目可筛选，底部分页可翻页（列表 HTML 全量输出，便于搜索引擎抓取）
let plist = fs.readFileSync(path.join(SRC, 'products.html'), 'utf8');
plist = applyTokens(plist);
const cards = products
  .map(
    (p) =>
      `<a class="plist-card" data-cat="${esc(p.category || 'RC Accessories')}" href="${p.slug}.html" target="_blank" rel="noopener"><div class="pic"><img src="${imgPath(
        p.cover
      )}" alt="${esc(p.title)}" loading="lazy"></div><h3>${esc(p.title)}</h3></a>`
  )
  .join('');
const extraCats = products
  .map((p) => p.category)
  .filter((c) => c && CATEGORIES.indexOf(c) === -1 && SUB_CATEGORIES.indexOf(c) === -1)
  .filter((c, i, a) => a.indexOf(c) === i)
  .sort();
const catHref = (c) => (c === 'all' ? 'products.html' : 'cat-' + catSlug(c) + '.html');
// 侧栏：9 个一级类目，RC Upgrade Part 带向下箭头，点击可收缩/展开 6 个二级类目
const parentCount = products.filter((p) => SUB_CATEGORIES.indexOf(p.category) !== -1).length;
function buildSidebar(activeCat) {
  let out = `<a href="products.html" data-cat="all" class="${activeCat === 'all' ? 'active' : ''}">All Products</a>`;
  for (const c of CATEGORIES) {
    const parentOn = c === PARENT_CAT && SUB_CATEGORIES.indexOf(activeCat) !== -1;
    const cls = [c === activeCat ? 'active' : '', parentOn ? 'parent-active' : ''].filter(Boolean).join(' ');
    if (c === PARENT_CAT) {
      out += `<a href="${catHref(c)}" data-cat="${esc(c)}" data-parent-toggle="1" aria-expanded="true" class="${cls ? cls + ' ' : ''}has-sub expanded">${esc(c)}<span class="cat-arrow" aria-hidden="true"></span></a>`;
      out += `<div class="subcats" data-subcats>`;
      for (const s of SUB_CATEGORIES) {
        out += `<a href="${catHref(s)}" data-cat="${esc(s)}" class="subcat${s === activeCat ? ' active' : ''}">${esc(s)}</a>`;
      }
      out += `<a href="${catHref(c)}" data-cat="${esc(c)}" class="subcat-all">All RC Upgrade Parts (${parentCount})</a>`;
      out += `</div>`;
    } else {
      out += `<a href="${catHref(c)}" data-cat="${esc(c)}"${cls ? ` class="${cls}"` : ''}>${esc(c)}</a>`;
    }
  }
  for (const e of extraCats) {
    out += `<a href="${catHref(e)}" data-cat="${esc(e)}" class="${e === activeCat ? 'active' : ''}">${esc(e)}</a>`;
  }
  return out;
}
const sidebarHtml = buildSidebar('all');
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

// 4.5 独立类目静态页：每个类目一个可收录网址，带英文介绍、FAQ、结构化数据与全量产品卡片
const catPageTpl = fs.readFileSync(path.join(SRC, 'products.html'), 'utf8');
const catPages = CATEGORIES.concat(SUB_CATEGORIES);
for (const extra of extraCats) if (catPages.indexOf(extra) === -1) catPages.push(extra);

const catPagerJs = `<script>
(function(){
  var grid=document.querySelector('.plist-items'),pager=document.getElementById('pager');
  if(!grid||!pager)return;
  var cards=Array.prototype.slice.call(grid.querySelectorAll('.plist-card'));
  var size=9,page=1,pages=Math.max(1,Math.ceil(cards.length/size));
  function show(n){page=Math.max(1,Math.min(pages,n));
    cards.forEach(function(c,i){c.style.display=(i>=(page-1)*size&&i<page*size)?'':'none';});
    var box=pager.querySelector('#pageNumbers'),nums=[];
    if(pages<=7){for(var i=1;i<=pages;i++)nums.push(i);}
    else{var s={};[1,pages,page-1,page,page+1].forEach(function(k){if(k>=1&&k<=pages)s[k]=1;});
      if(page<=3)[2,3,4].forEach(function(k){if(k<=pages)s[k]=1;});
      if(page>=pages-2)[pages-3,pages-2,pages-1].forEach(function(k){if(k>=1)s[k]=1;});
      nums=Object.keys(s).map(Number).sort(function(a,b){return a-b;});}
    if(box)box.innerHTML=nums.map(function(n){return '<a href="#" data-page="'+n+'" class="'+(n===page?'active':'')+'">'+n+'</a>';}).join('');
    var prev=pager.querySelector('a[data-nav="prev"]'),next=pager.querySelector('a[data-nav="next"]');
    if(prev)prev.style.visibility=page>1?'':'hidden';
    if(next)next.style.visibility=page<pages?'':'hidden';
    var gi=pager.querySelector('input[data-go]');if(gi){gi.max=pages;gi.value=page;}
  }
  pager.addEventListener('click',function(e){
    var a=e.target.closest('a[data-page]');if(a){e.preventDefault();show(Number(a.getAttribute('data-page')));return;}
    var n=e.target.closest('a[data-nav]');if(n){e.preventDefault();show(page+(n.getAttribute('data-nav')==='next'?1:-1));return;}
    var g=e.target.closest('button[data-go]');if(g){e.preventDefault();var inp=pager.querySelector('input[data-go]');show(parseInt(inp&&inp.value,10)||1);}
  });
  pager.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.matches('input[data-go]')){e.preventDefault();show(parseInt(e.target.value,10)||1);}});
  show(1);
})();
</script>`;

let catPageCount = 0;
for (const cat of catPages) {
  // 父级 RC Upgrade Part 页聚合 6 个二级类目的全部产品，与原站一致
  const catProducts =
    cat === PARENT_CAT
      ? products.filter((p) => SUB_CATEGORIES.indexOf(p.category) !== -1)
      : products.filter((p) => (p.category || 'RC Accessories') === cat);
  const info = CAT_SEO[cat] || {
    title: cat + ' Wholesale & OEM/ODM | Dongguan Fozen Electronics',
    desc: 'Factory-direct ' + cat + ' from Dongguan Fozen Electronics, China. Wholesale and OEM/ODM supply for RC hobbyists, distributors and brands.',
    keywords: cat + ', RC parts wholesale, OEM ODM RC parts, China RC parts manufacturer',
    intro: 'Dongguan Fozen Electronics supplies ' + cat + ' at factory-direct wholesale prices, with OEM/ODM customization for RC brands and distributors worldwide.',
  };
  const slug = catSlug(cat);
  const file = 'cat-' + slug + '.html';
  const pageUrl = siteUrl ? siteUrl + '/' + file : '';
  const isSub = SUB_CATEGORIES.indexOf(cat) !== -1;

  const cardsHtml = catProducts
    .map(
      (p) =>
        `<a class="plist-card" data-cat="${esc(p.category || cat)}" href="${p.slug}.html" target="_blank" rel="noopener"><div class="pic"><img src="${imgPath(
          p.cover
        )}" alt="${esc(p.title)}" loading="lazy"></div><h3>${esc(p.title)}</h3></a>`
    )
    .join('');
  const catSidebar = buildSidebar(cat);
  const catPagesNum = Math.max(1, Math.ceil(catProducts.length / PAGE_SIZE));
  const catPager =
    `<a href="#" data-nav="prev" aria-label="Previous">&lt;</a><span id="pageNumbers"></span>` +
    `<a href="#" data-nav="next" aria-label="Next">&gt;</a>` +
    `<span style="border:0;background:none">&nbsp;go to&nbsp;</span>` +
    `<input type="number" data-go min="1" max="${catPagesNum}" value="1" aria-label="Page number">` +
    `<button type="button" data-go>Go</button>`;
  const faqHtml = CAT_FAQ.map(
    ([q, a]) => `<details style="border:1px solid #eee;padding:12px 16px;margin-bottom:10px;background:#fff"><summary style="cursor:pointer;font-weight:600;color:#1a4b66;font-size:14px">${esc(q)}</summary><p style="margin:10px 0 0;color:#555;font-size:13px;line-height:1.7">${esc(a)}</p></details>`
  ).join('');
  let html = applyTokens(catPageTpl);
  // 替换 banner
  const crumbHtml = isSub
    ? `<div class="container breadcrumb"><a href="index.html">Home</a><span>/</span><a href="products.html">Product</a><span>/</span><a href="${catHref(PARENT_CAT)}">${esc(PARENT_CAT)}</a><span>/</span>${esc(cat)}</div>`
    : `<div class="container breadcrumb"><a href="index.html">Home</a><span>/</span><a href="products.html">Product</a><span>/</span>${esc(cat)}</div>`;
  html = html.replace(
    /<section class="pagebanner"><h1>[\s\S]*?<\/h1><\/section>/,
    `<section class="pagebanner"><h1>${esc(cat)}</h1></section>\n${crumbHtml}`
  );
  html = html.replace('<!--CATEGORIES-->', catSidebar);
  html = html.replace('<!--PAGINATION-->', catPager);
  html = html.replace('class="plist-items"', `class="plist-items" data-page-size="${PAGE_SIZE}"`);
  html = html.replace(
    '<!--PRODUCTS_GRID-->',
    cardsHtml +
      `<div style="grid-column:1/-1;margin-top:36px"><h2 style="font-size:18px;color:#1a4b66;margin:0 0 14px">Frequently Asked Questions</h2>${faqHtml}</div>`
  );
  // 类目页用独立分页脚本，移除 plist.js 的 cat 筛选逻辑以免冲突
  html = html.replace('<script src="assets/plist.js" defer></script>', catPagerJs);

  // 结构化数据：CollectionPage + BreadcrumbList + FAQPage
  let jsonLd = [];
  if (siteUrl) {
    jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: cat,
        description: info.desc,
        url: pageUrl,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: catProducts.length,
          itemListElement: catProducts.slice(0, 50).map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.title,
            url: siteUrl + '/' + p.slug + '.html',
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl + '/' },
          { '@type': 'ListItem', position: 2, name: 'Product', item: siteUrl + '/products.html' },
          ...(isSub
            ? [{ '@type': 'ListItem', position: 3, name: PARENT_CAT, item: siteUrl + '/' + catHref(PARENT_CAT) }]
            : []),
          { '@type': 'ListItem', position: isSub ? 4 : 3, name: cat, item: pageUrl },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: CAT_FAQ.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ];
  }
  writePage(file, html, {
    title: info.title,
    desc: info.desc,
    keywords: info.keywords,
    jsonLd: jsonLd,
  });
  catPageCount++;
}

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
  const prodJsonLd = [];
  if (siteUrl) {
    const pageUrl = siteUrl + '/' + p.slug + '.html';
    const prodImg = cover ? (/^https?:/.test(cover) ? cover : siteUrl + '/' + cover) : undefined;
    prodJsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.title || 'RC Part',
      image: prodImg || undefined,
      description: detailDesc,
      category: catName,
      brand: { '@type': 'Brand', name: 'Fozen' },
      manufacturer: { '@type': 'Organization', name: settings.siteName || 'Dongguan Fozen Electronics Co.,Ltd' },
      url: pageUrl,
    });
    prodJsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl + '/' },
        { '@type': 'ListItem', position: 2, name: 'Product', item: siteUrl + '/products.html' },
        ...(SUB_CATEGORIES.indexOf(catName) !== -1
          ? [{ '@type': 'ListItem', position: 3, name: PARENT_CAT, item: siteUrl + '/cat-' + catSlug(PARENT_CAT) + '.html' }]
          : []),
        { '@type': 'ListItem', position: SUB_CATEGORIES.indexOf(catName) !== -1 ? 4 : 3, name: catName, item: siteUrl + '/cat-' + catSlug(catName) + '.html' },
        { '@type': 'ListItem', position: SUB_CATEGORIES.indexOf(catName) !== -1 ? 5 : 4, name: p.title || 'RC Part', item: pageUrl },
      ],
    });
  }
  writePage(p.slug + '.html', html, { desc: detailDesc, jsonLd: prodJsonLd });
}

// 6. robots.txt / sitemap.xml（填了 siteUrl 才生成 sitemap）
const catPageFiles = catPages.map((c) => 'cat-' + catSlug(c) + '.html');
const urls = ['index.html', 'products.html', 'about.html', 'oem.html', 'quote.html', 'contact.html', 'news.html']
  .concat(catPageFiles)
  .concat(products.map((p) => p.slug + '.html'));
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

console.log(`构建完成：${products.length} 个产品 + ${staticPages.length + 1} 个固定页面 + ${catPageCount} 个类目页 -> dist/`);
if (!siteUrl) console.log('提示：data/settings.json 的 siteUrl 为空，未生成 sitemap.xml');
