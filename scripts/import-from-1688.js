#!/usr/bin/env node

/**
 * import-from-1688.js
 *
 * Imports a press-on nail product from 1688.com into a Shopify store.
 *
 * Usage:
 *   node scripts/import-from-1688.js <SHOPIFY_ADMIN_TOKEN> <SHOP> <1688_PRODUCT_URL>
 *
 * Example:
 *   node scripts/import-from-1688.js shpat_abc123 snapitnails.myshopify.com \
 *     https://detail.1688.com/offer/1234567890.html
 *
 * Requirements:
 *   - Node.js 18+
 *   - Shopify Admin API access token (read_products, write_products)
 *
 * Dependencies (auto-installed if missing): none — uses only Node.js built-ins.
 */

"use strict";

// ---------------------------------------------------------------------------
// 1. ARGUMENT PARSING
// ---------------------------------------------------------------------------

const TOKEN = process.argv[2];
const SHOP = process.argv[3];
const PRODUCT_URL = process.argv[4];

const PRICE_MIN = 14.99;
const PRICE_MAX = 34.99;
const MARKUP_LOW = 8;
const MARKUP_HIGH = 10;

if (!TOKEN || !SHOP || !PRODUCT_URL) {
  console.error("Usage: node import-from-1688.js <SHOPIFY_ADMIN_TOKEN> <SHOP> <1688_PRODUCT_URL>");
  console.error("Example: node import-from-1688.js shpat_abc123 my-store.myshopify.com https://detail.1688.com/offer/1234567890.html");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 2. HELPERS
// ---------------------------------------------------------------------------

function log(...args) {
  console.log(`[${new Date().toISOString()}]`, ...args);
}

function logError(...args) {
  console.error(`[${new Date().toISOString()}] ERROR:`, ...args);
}

/**
 * Build a Shopify Admin REST API URL.
 * API version: 2024-01 (stable).
 */
function shopifyUrl(path) {
  // Strip trailing slashes from SHOP
  const shop = SHOP.replace(/\/+$/, "");
  const base = shop.includes("myshopify.com") ? shop : `${shop}.myshopify.com`;
  return `https://${base}/admin/api/2024-01/${path}`;
}

/**
 * Shopify REST GET request.
 */
async function shopifyGet(path) {
  const res = await fetch(shopifyUrl(path), {
    headers: {
      "X-Shopify-Access-Token": TOKEN,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify GET ${path} failed (${res.status}): ${body}`);
  }

  return res.json();
}

/**
 * Shopify REST POST request.
 */
async function shopifyPost(path, data) {
  const res = await fetch(shopifyUrl(path), {
    method: "POST",
    headers: {
      "X-Shopify-Access-Token": TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify POST ${path} failed (${res.status}): ${body}`);
  }

  return res.json();
}

/**
 * Shopify REST PUT request.
 */
async function shopifyPut(path, data) {
  const res = await fetch(shopifyUrl(path), {
    method: "PUT",
    headers: {
      "X-Shopify-Access-Token": TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify PUT ${path} failed (${res.status}): ${body}`);
  }

  return res.json();
}

// ---------------------------------------------------------------------------
// 3. URL PARSING — extract offer ID from a 1688 product URL
// ---------------------------------------------------------------------------

function parseOfferId(url) {
  // Patterns: /offer/1234567890.html or offerId=1234567890 or /offer/detail-1234567890
  const patterns = [
    /\/offer\/(\d+)\.html/i,
    /offerId[=:](\d+)/i,
    /\/offer\/detail[-_](\d+)/i,
  ];

  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }

  return null;
}

// ---------------------------------------------------------------------------
// 4. 1688 PRODUCT DATA FETCHING
// ---------------------------------------------------------------------------

/**
 * Attempt to fetch product data via the OneBound 1688 API proxy.
 * Falls back to direct page scraping.
 */
async function fetch1688Product(offerId, originalUrl) {
  log(`Fetching 1688 product data for offer ID: ${offerId}`);

  // Approach 1: OneBound API (no auth required for basic tier)
  try {
    const apiUrl = `https://api-gw.onebound.cn/1688/custom?offerId=${offerId}&url=${encodeURIComponent(originalUrl)}`;
    log(`  Trying OneBound API: ${apiUrl}`);

    const res = await fetch(apiUrl, {
      headers: {
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const json = await res.json();

      // OneBound returns data under various shapes — normalize what we can
      if (json && (json.item || json.data)) {
        log("  OneBound API responded successfully.");
        return parseOneBoundResponse(json, offerId);
      }
    }

    log(`  OneBound API returned status ${res.status}, falling back to page scrape.`);
  } catch (err) {
    log(`  OneBound API error: ${err.message}`);
  }

  // Approach 2: Direct page fetch + regex extraction
  log("  Attempting direct page scrape...");
  return scrape1688Page(originalUrl);
}

/**
 * Parse the OneBound API response into our normalized shape.
 */
function parseOneBoundResponse(json, offerId) {
  const item = json.item || json.data || {};
  const props = item.props_list || item.skuProps || [];

  // Build image list
  let images = [];
  if (Array.isArray(item.pic_url)) {
    images = item.pic_url;
  } else if (item.pic_url) {
    images = [item.pic_url];
  }
  if (Array.isArray(item.item_imgs)) {
    images = item.item_imgs.map((img) => img.url || img);
  }

  // Build variants from SKU props
  const variantOptions = [];
  for (const prop of props) {
    const label = prop.prop_name || prop.name || "";
    const values = (prop.values || prop.value || []).map((v) => v.name || v);
    if (label && values.length > 0) {
      variantOptions.push({ name: label, values });
    }
  }

  // Price
  const priceLow = parseFloat(item.price || item.low_price || item.min_price || 0);
  const priceHigh = parseFloat(item.high_price || item.max_price || priceLow || 0);

  return {
    offerId,
    title: item.title || item.subject || "",
    description: item.desc || item.description || item.detail || "",
    images,
    priceLow: Math.min(priceLow, priceHigh),
    priceHigh: Math.max(priceLow, priceHigh),
    variantOptions,
    source: "onebound-api",
  };
}

/**
 * Fallback scraper: fetches the HTML page and extracts data via regex.
 */
async function scrape1688Page(url) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Page fetch returned ${res.status}`);
    }

    const html = await res.text();
    log(`  Page fetched: ${html.length} bytes`);

    // Extract JSON-LD or embedded data
    let title = "";
    let images = [];
    let description = "";

    // Try <title>
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) {
      title = titleMatch[1]
        .replace(/^1688[|\\-\s]+/i, "")
        .replace(/[|\\-]\s*1688.*$/i, "")
        .trim();
    }

    // Try meta description
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    if (descMatch) {
      description = descMatch[1].trim();
    }

    // Try to find image URLs
    const imgMatches = html.match(/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/gi);
    if (imgMatches) {
      // Deduplicate and filter out icons/logos
      const seen = new Set();
      images = imgMatches
        .filter((url) => {
          if (seen.has(url)) return false;
          seen.add(url);
          return (
            !url.includes("logo") &&
            !url.includes("icon") &&
            !url.includes("avatar") &&
            (url.includes("img") || url.includes("pic") || url.includes("photo") || url.includes("offer"))
          );
        })
        .slice(0, 20);
    }

    // Try embedded JSON data
    const jsonMatch = html.match(/<script[^>]*>\s*window\.__INIT_DATA__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/i) ||
      html.match(/<script[^>]*>\s*var\s+offerData\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/i);

    let priceLow = 0;
    let priceHigh = 0;
    let variantOptions = [];

    if (jsonMatch) {
      try {
        const data = JSON.parse(jsonMatch[1]);
        if (data.title) title = data.title;
        if (data.description || data.desc) description = data.description || data.desc;
        if (data.images || data.pics) {
          images = (data.images || data.pics).slice(0, 20);
        }
        if (data.price) priceLow = parseFloat(data.price);
        if (data.priceRange) {
          priceLow = parseFloat(data.priceRange[0] || data.priceRange.low);
          priceHigh = parseFloat(data.priceRange[1] || data.priceRange.high);
        }
        if (data.skuProps || data.props) {
          const props = data.skuProps || data.props;
          variantOptions = props.map((p) => ({
            name: p.name || p.label || "",
            values: (p.values || []).map((v) => (typeof v === "string" ? v : v.name || v.label || "")),
          }));
        }
      } catch {
        // JSON parse failed, continue with regex data
      }
    }

    return {
      offerId: parseOfferId(url) || "",
      title,
      description,
      images,
      priceLow,
      priceHigh,
      variantOptions,
      source: "scrape",
    };
  } catch (err) {
    logError(`Page scrape failed: ${err.message}`);
    return null;
  }
}

// ---------------------------------------------------------------------------
// 5. CHINESE-TO-ENGLISH TRANSLATION FOR NAIL TERMS
// ---------------------------------------------------------------------------

const NAIL_TERM_MAP = {
  // Core terms
  "猫眼": "Cat Eye / Magnetic",
  "穿戴甲": "Press-On Nails",
  "穿戴": "Press-On",
  "甲片": "Nail Tips",
  "醋酸": "Acetate",
  "流光": "Shimmer / Glow",
  "渐变": "Gradient / Ombre",
  "法式": "French Tip",
  "裸色": "Nude",
  "雾面": "Matte",
  "镜面": "Chrome / Mirror",
  "浮雕": "3D Embossed",
  "纯手工": "Handcrafted",
  "显白": "Skin-Flattering",
  "温柔": "Soft / Gentle",
  "高级感": "Premium / Luxury",
  "高级": "Premium",
  "气质": "Elegant",
  "仙女": "Ethereal / Fairy",
  "仙气": "Ethereal",
  "甜美": "Sweet / Cute",
  "酷": "Cool / Edgy",
  "时尚": "Chic / Trendy",
  "百搭": "Versatile",

  // Colors
  "红色": "Red",
  "蓝色": "Blue",
  "绿色": "Green",
  "黑色": "Black",
  "白色": "White",
  "粉色": "Pink",
  "紫色": "Purple",
  "黄色": "Yellow",
  "橙色": "Orange",
  "棕色": "Brown",
  "灰色": "Gray",
  "透明": "Clear / Transparent",
  "银色": "Silver",
  "金色": "Gold",
  "玫瑰金": "Rose Gold",
  "酒红": "Burgundy",
  "深蓝": "Navy",
  "浅粉": "Light Pink",
  "奶茶色": "Milky Tea / Beige",
  "豆沙色": "Dusty Rose",
  "枫叶红": "Maple Red",
  "星空": "Galaxy",
  "闪粉": "Glitter",

  // Shapes & styles
  "方形": "Square",
  "圆头": "Round",
  "杏仁": "Almond",
  "尖头": "Stiletto",
  "芭蕾": "Ballerina / Coffin",
  "梯形": "Coffin / Ballerina",
  "短款": "Short",
  "中长": "Medium Length",
  "长款": "Long",
  "超长": "Extra Long",
  "短指甲": "Short Nails",
  "长指甲": "Long Nails",

  // Finishes & effects
  "磨砂": "Matte Finish",
  "亮面": "Glossy",
  "珠光": "Pearlescent",
  "镭射": "Holographic",
  "磁铁": "Magnetic",
  "温变": "Color-Changing / Thermal",
  "夜光": "Glow-in-the-Dark",
  "碎钻": "Rhinestone",
  "钻石": "Diamond / Crystal",
  "珍珠": "Pearl",
  "金箔": "Gold Foil",
  "大理石": "Marble Effect",
  "晕染": "Watercolor / Washed",
  "豹纹": "Leopard Print",
  "格子": "Plaid",
  "花朵": "Floral",
  "蝴蝶": "Butterfly",
  "爱心": "Heart",
  "星星": "Star",
  "条纹": "Striped",
  "波点": "Polka Dot",

  // Materials & quality
  "ABS": "Premium ABS",
  "树脂": "Resin",
  "凝胶": "Gel",
  "手工": "Handmade",
  "环保": "Eco-Friendly",
  "无毒": "Non-Toxic",
  "可重复": "Reusable",
  "防水": "Water-Resistant",

  // Sets & packaging
  "套装": "Set",
  "盒装": "Boxed Set",
  "礼盒": "Gift Box",
  "贴纸": "Adhesive Tabs",
  "胶水": "Nail Glue",
  "指甲锉": "Nail File",
  "酒精棉": "Alcohol Pad",
  "木棒": "Cuticle Stick",
  "24片": "24-Piece",
  "30片": "30-Piece",

  // Common adjective phrases
  "新款": "New Arrival",
  "热卖": "Best-Seller",
  "爆款": "Viral Best-Seller",
  "网红": "Trending",
  "定制": "Custom",
  "厂家直销": "Factory Direct",
  "包邮": "Free Shipping",
};

/**
 * Translate a Chinese string by replacing known nail terms with their English equivalents.
 * Remaining Chinese characters get a best-effort translation via pattern matching.
 */
function translateNailText(text) {
  if (!text) return "";

  let result = text;

  // Replace known multi-character terms first (longest match priority)
  const sortedTerms = Object.keys(NAIL_TERM_MAP).sort((a, b) => b.length - a.length);
  for (const cn of sortedTerms) {
    const en = NAIL_TERM_MAP[cn];
    // Skip if this term is part of a longer translation we already processed
    result = result.split(cn).join(en);
  }

  // Clean up: remove remaining Chinese characters, normalize whitespace
  result = result
    .replace(/[一-鿿㐀-䶿]+/g, (match) => {
      // If we see a string of remaining Chinese, flag it
      return `[${match}]`;
    })
    .replace(/\s+/g, " ")
    .replace(/\s*\/\s*/g, "/")
    .trim();

  return result;
}

/**
 * Attempt machine translation of free text via a free translation API.
 * Falls back to our term-map translation.
 */
async function translateFreeText(chineseText) {
  if (!chineseText || !/[一-鿿]/.test(chineseText)) {
    return chineseText || "";
  }

  // Try LibreTranslate (free, no API key needed if using public instances)
  try {
    const res = await fetch("https://libretranslate.com/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: chineseText,
        source: "zh",
        target: "en",
        format: "text",
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.translatedText && data.translatedText.length > 0) {
        return data.translatedText;
      }
    }
  } catch {
    // LibreTranslate unavailable, continue to fallback
  }

  // Try MyMemory (free, no auth)
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chineseText)}&langpair=zh|en`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (res.ok) {
      const data = await res.json();
      if (data.responseData && data.responseData.translatedText) {
        return data.responseData.translatedText;
      }
    }
  } catch {
    // MyMemory unavailable, continue to fallback
  }

  // Fallback: use term map
  return translateNailText(chineseText);
}

// ---------------------------------------------------------------------------
// 6. NAIL ATTRIBUTE DETECTION
// ---------------------------------------------------------------------------

/**
 * Heuristic-based detection of nail attributes from title and description.
 */
function detectNailAttributes(title, description) {
  const combined = `${title} ${description}`.toLowerCase();
  const originalChinese = `${title} ${description}`;

  let shape = "Almond";
  if (/coffin|ballerina|梯形|芭蕾/.test(combined)) shape = "Coffin / Ballerina";
  else if (/stiletto|尖头/.test(combined)) shape = "Stiletto";
  else if (/round|圆头/.test(combined)) shape = "Round";
  else if (/square|方形/.test(combined)) shape = "Square";
  else if (/almond|杏仁/.test(combined)) shape = "Almond";

  let length = "Medium";
  if (/extra long|超长/.test(combined)) length = "Extra Long";
  else if (/long|长款|长指甲/.test(combined)) length = "Long";
  else if (/short|短款|短指甲/.test(combined)) length = "Short";
  else if (/medium|中长/.test(combined)) length = "Medium";

  let finish = "Glossy";
  if (/matte|磨砂|雾面/.test(combined)) finish = "Matte";
  else if (/chrome|mirror|镜面/.test(combined)) finish = "Chrome / Mirror";
  else if (/cat eye|magnetic|猫眼/.test(combined)) finish = "Cat Eye / Magnetic";
  else if (/glitter|闪粉/.test(combined)) finish = "Glitter";
  else if (/holographic|镭射/.test(combined)) finish = "Holographic";
  else if (/pearl|珠光|珍珠/.test(combined)) finish = "Pearlescent";
  else if (/gradient|ombre|渐变/.test(combined)) finish = "Gradient / Ombre";

  // Detect tags
  const tags = ["Press-On Nails"];
  if (/cat eye|magnetic|猫眼/.test(combined)) tags.push("Cat Eye", "Magnetic");
  if (/french tip|法式/.test(combined)) tags.push("French Tip");
  if (/glitter|闪粉/.test(combined)) tags.push("Glitter");
  if (/handcrafted|handmade|手工|纯手工/.test(combined)) tags.push("Handcrafted");
  if (/floral|花朵|花/.test(combined)) tags.push("Floral");
  if (/3d|浮雕|embossed/.test(combined)) tags.push("3D");
  if (/pearl|珍珠/.test(combined)) tags.push("Pearl");
  if (/chrome|mirror|镜面/.test(combined)) tags.push("Chrome");
  if (/gradient|ombre|渐变/.test(combined)) tags.push("Ombre");
  if (/matte|磨砂|雾面/.test(combined)) tags.push("Matte");

  tags.push(shape.replace(" / ", " "), length);

  // Color extraction
  const colorWords = combined.match(
    /red|pink|white|black|blue|green|purple|nude|beige|gold|silver|rose gold|burgundy|navy|灰色|棕色|橙色|透明|银色|金色|玫瑰金|酒红|深蓝|浅粉|奶茶|豆沙|枫叶|红色|白色|黑色|蓝色|绿色|粉色|紫色|黄色|裸色|星空/g
  );
  if (colorWords && colorWords.length > 0) {
    const colorTag = [...new Set(colorWords)]
      .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
      .join(" ");
    tags.push(colorTag);
  }

  return { shape, length, finish, tags: [...new Set(tags)] };
}

// ---------------------------------------------------------------------------
// 7. BUILD PRODUCT DESCRIPTION HTML
// ---------------------------------------------------------------------------

function buildDescription(translatedTitle, detectedAttrs, translatedDesc) {
  const { shape, length, finish } = detectedAttrs;

  // Generate a hook line based on attributes
  let hookLine = "";
  const combos = [
    `Turn heads with these stunning ${finish.toLowerCase()} press-ons in a flattering ${shape.toLowerCase()} shape.`,
    `Your next set obsession: ${finish.toLowerCase()} ${shape.toLowerCase()} nails that serve premium vibes without the salon price tag.`,
    `Instant glam, zero dry time. These ${shape.toLowerCase()}-shaped beauties bring ${finish.toLowerCase()} magic to your fingertips.`,
  ];
  hookLine = combos[Math.floor(Math.random() * combos.length)];

  // Detect features from the finish/shape
  const featureMap = {
    "Cat Eye / Magnetic": [
      { feat: "Magnetic cat-eye effect", benefit: "that mesmerising dimensional shift catches light from every angle" },
      { feat: "Gel top coat", benefit: "ultra-glossy, salon-grade finish that lasts wear after wear" },
      { feat: "Pre-sized for real hands", benefit: "24 tips in 12 sizes so you always find your perfect fit" },
      { feat: "Full application kit included", benefit: "glue, file, alcohol pad, and cuticle stick - everything you need in one box" },
    ],
    "Matte": [
      { feat: "Velvet matte finish", benefit: "buttery-smooth texture that looks effortlessly chic" },
      { feat: "Chip-resistant coating", benefit: "stays flawless through typing, texting, and everyday hustle" },
      { feat: "Pre-sized for real hands", benefit: "24 tips in 12 sizes so you always find your perfect fit" },
      { feat: "Full application kit included", benefit: "glue, file, alcohol pad, and cuticle stick - everything you need in one box" },
    ],
    "Glitter": [
      { feat: "Multi-dimensional glitter", benefit: "catches the light like crushed diamonds - your camera roll will thank you" },
      { feat: "Smooth encapsulated glitter", benefit: "no gritty texture, just pure sparkle sealed under a glossy top coat" },
      { feat: "Pre-sized for real hands", benefit: "24 tips in 12 sizes so you always find your perfect fit" },
      { feat: "Full application kit included", benefit: "glue, file, alcohol pad, and cuticle stick - everything you need in one box" },
    ],
    "Chrome / Mirror": [
      { feat: "High-shine mirror chrome", benefit: "reflective finish that looks like liquid metal - zero buffing required" },
      { feat: "Smudge-proof top seal", benefit: "keeps that mirror shine crisp even after hand washing and sanitizer" },
      { feat: "Pre-sized for real hands", benefit: "24 tips in 12 sizes so you always find your perfect fit" },
      { feat: "Full application kit included", benefit: "glue, file, alcohol pad, and cuticle stick - everything you need in one box" },
    ],
  };

  // Pick the closest match or fall back to default
  let features = featureMap["Cat Eye / Magnetic"]; // default
  for (const key of Object.keys(featureMap)) {
    if (finish.toLowerCase().includes(key.toLowerCase())) {
      features = featureMap[key];
      break;
    }
  }

  // If we have a translated description, tailor the intro
  let introSentences = translatedDesc
    ? translatedDesc.slice(0, 300).replace(/\n/g, " ")
    : "Designed for nail lovers who want salon-quality looks at home, these press-ons deliver instant length, perfect shape, and head-turning style in under 10 minutes.";

  if (introSentences.length < 50) {
    introSentences = "Designed for nail lovers who want salon-quality looks at home, these press-ons deliver instant length, perfect shape, and head-turning style in under 10 minutes.";
  }

  return `<p><strong>${hookLine}</strong> ${introSentences}</p>
<h3>Why You'll Love Them</h3>
<ul>
  <li><strong>${features[0].feat}</strong> – ${features[0].benefit}</li>
  <li><strong>${features[1].feat}</strong> – ${features[1].benefit}</li>
  <li><strong>${features[2].feat}</strong> – ${features[2].benefit}</li>
  <li><strong>${features[3].feat}</strong> – ${features[3].benefit}</li>
</ul>
<h3>Specifications</h3>
<table>
  <tr><th>Shape</th><td>${shape}</td></tr>
  <tr><th>Length</th><td>${length}</td></tr>
  <tr><th>Finish</th><td>${finish}</td></tr>
  <tr><th>Reusable</th><td>Up to 3+ wears with proper care</td></tr>
  <tr><th>Material</th><td>Premium ABS, gel top coat</td></tr>
</table>
<h3>How to Apply (3 Easy Steps)</h3>
<ol>
  <li><strong>Prep.</strong> Push back cuticles, buff, wipe with alcohol pad.</li>
  <li><strong>Press.</strong> Size-check, glue on, hold 20-30 seconds.</li>
  <li><strong>Slay.</strong> Avoid water for 1 hour. Then go flex on everyone.</li>
</ol>
<p><em>Care tip: Store flat in the included case. Gentle side-peel removal. Cuticle oil daily.</em></p>`;
}

// ---------------------------------------------------------------------------
// 8. PRICE CALCULATION
// ---------------------------------------------------------------------------

function calculateRetailPrice(cnyPrice) {
  // CNY to USD approximate rate (June 2026 ~ 0.138)
  const CNY_TO_USD = 0.138;

  const usdCost = cnyPrice * CNY_TO_USD;
  let retail = usdCost * ((MARKUP_LOW + MARKUP_HIGH) / 2); // use midpoint markup

  // Clamp to safety range
  retail = Math.round(retail * 100) / 100;
  if (retail < PRICE_MIN) retail = PRICE_MIN;
  if (retail > PRICE_MAX) retail = PRICE_MAX;

  return retail;
}

// ---------------------------------------------------------------------------
// 9. IMAGE DOWNLOAD & UPLOAD
// ---------------------------------------------------------------------------

/**
 * Download an image from a URL and return it as a Buffer.
 */
async function downloadImage(url) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    logError(`  Failed to download image from ${url}: ${err.message}`);
    return null;
  }
}

/**
 * Upload an image to Shopify and return the image object (with .src, .id).
 */
async function uploadImageToShopify(productId, imageBuffer, filename, position) {
  // Shopify REST: POST /admin/api/2024-01/products/{product_id}/images.json
  // The image must be base64-encoded in an "attachment" field.
  const base64 = imageBuffer.toString("base64");
  const ext = filename.split(".").pop() || "jpg";
  const mimeType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  const data = {
    image: {
      attachment: base64,
      filename: filename || `product-image-${position}.${ext}`,
      position: position,
    },
  };

  return shopifyPost(`products/${productId}/images.json`, data);
}

/**
 * Create a placeholder image as a simple 1x1 PNG (in case all downloads fail).
 */
function createPlaceholderImage() {
  // Minimal valid PNG: 1x1 white pixel
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
    "base64"
  );
  return png;
}

// ---------------------------------------------------------------------------
// 10. BUILD SHOPIFY PRODUCT PAYLOAD
// ---------------------------------------------------------------------------

function buildProductPayload(translatedTitle, descriptionHtml, detectedAttrs, variants, retailPrice) {
  const { tags } = detectedAttrs;

  // Build variants for Shopify
  const shopifyVariants = variants.map((variant, idx) => {
    const price = retailPrice + (idx > 0 ? idx * 0.99 : 0); // slight variation for different options
    return {
      option1: variant.title || variant.option1 || "Default",
      option2: variant.option2 || null,
      option3: variant.option3 || null,
      price: String(Math.min(price, PRICE_MAX)),
      sku: variant.sku || `SNP-${Date.now().toString(36).toUpperCase()}-${idx + 1}`,
      inventory_quantity: 100,
      requires_shipping: true,
      taxable: true,
    };
  });

  const product = {
    product: {
      title: translatedTitle,
      body_html: descriptionHtml,
      vendor: "SnapItNails",
      product_type: "Press-On Nails",
      status: "active",
      tags: tags.join(", "),
      variants: shopifyVariants,
    },
  };

  return product;
}

// ---------------------------------------------------------------------------
// 11. VARIANTS HELPERS
// ---------------------------------------------------------------------------

/**
 * Generate Shopify-compatible variant objects from Chinese variants.
 * Each variant is { option1, option2, option3, price, sku, ... }.
 */
function buildVariants(variantOptions, retailPrice) {
  if (!variantOptions || variantOptions.length === 0) {
    // Single variant (no options)
    return [
      {
        option1: "Default",
        price: String(retailPrice),
        sku: `SNP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        inventory_quantity: 100,
        requires_shipping: true,
        taxable: true,
      },
    ];
  }

  // Build variant combinations (cartesian product of option values)
  const optionNames = variantOptions.map((o) => translateNailText(o.name));
  const optionValues = variantOptions.map((o) =>
    (o.values || []).map((v) => translateNailText(String(v)))
  );

  // If there are too many combinations, cap to first 50
  const combos = cartesianProduct(...optionValues).slice(0, 50);

  return combos.map((combo, idx) => {
    const variant = {
      price: String(Math.min(retailPrice + idx * 0.99, PRICE_MAX)),
      sku: `SNP-${Date.now().toString(36).toUpperCase()}-${(idx + 1).toString(36).toUpperCase()}`,
      inventory_quantity: 100,
      requires_shipping: true,
      taxable: true,
    };

    combo.forEach((val, i) => {
      variant[`option${i + 1}`] = val;
    });

    return variant;
  });
}

function cartesianProduct(...arrays) {
  if (arrays.length === 0) return [[]];
  return arrays.reduce(
    (acc, curr) => acc.flatMap((a) => curr.map((b) => [...a, b])),
    [[]]
  );
}

// ---------------------------------------------------------------------------
// 12. MAIN IMPORT FLOW
// ---------------------------------------------------------------------------

async function main() {
  log("========================================");
  log("  SnapItNails 1688 Product Importer");
  log("========================================");
  log(`  SHOP: ${SHOP}`);
  log(`  URL:  ${PRODUCT_URL}`);
  log("");

  // --- Step 1: Parse offer ID ---
  log("Step 1/7: Parsing offer ID from URL...");
  const offerId = parseOfferId(PRODUCT_URL);
  if (!offerId) {
    logError("Could not parse an offer ID from the provided URL.");
    logError(`URL: ${PRODUCT_URL}`);
    logError("Expected format: https://detail.1688.com/offer/1234567890.html");
    printManualImportInstructions(PRODUCT_URL);
    process.exit(1);
  }
  log(`  Offer ID: ${offerId}`);

  // --- Step 2: Fetch product data ---
  log("Step 2/7: Fetching product data from 1688...");
  const productData = await fetch1688Product(offerId, PRODUCT_URL);

  if (!productData) {
    logError("Failed to retrieve any product data from 1688.");
    logError("This could be due to geo-restrictions, rate limiting, or the page being behind a login wall.");
    printManualImportInstructions(PRODUCT_URL);
    process.exit(1);
  }

  log(`  Source: ${productData.source}`);
  log(`  Title (raw): ${productData.title || "(none)"}`);
  log(`  Images found: ${productData.images.length}`);
  log(`  Price range: ${productData.priceLow || "?"} - ${productData.priceHigh || "?"} CNY`);
  log(`  Variant option groups: ${productData.variantOptions.length}`);

  // --- Step 3: Translate ---
  log("Step 3/7: Translating product content...");
  const translatedTitle = await translateFreeText(productData.title || "Press-On Nail Set");
  log(`  Translated title: ${translatedTitle}`);

  const translatedDesc = await translateFreeText(productData.description || "");
  log(`  Translated description: ${translatedDesc.substring(0, 80)}...`);

  // --- Step 4: Detect nail attributes ---
  log("Step 4/7: Detecting nail attributes...");
  const attrs = detectNailAttributes(productData.title, productData.description);
  log(`  Shape: ${attrs.shape}`);
  log(`  Length: ${attrs.length}`);
  log(`  Finish: ${attrs.finish}`);
  log(`  Tags: ${attrs.tags.join(", ")}`);

  // --- Step 5: Calculate price ---
  log("Step 5/7: Calculating retail price...");
  const avgCnyPrice =
    productData.priceLow && productData.priceHigh
      ? (productData.priceLow + productData.priceHigh) / 2
      : productData.priceLow || productData.priceHigh || 30;
  const retailPrice = calculateRetailPrice(avgCnyPrice);
  log(`  Avg 1688 price: ${avgCnyPrice.toFixed(2)} CNY`);
  log(`  Retail price: $${retailPrice.toFixed(2)} USD`);

  // --- Step 6: Build description HTML ---
  log("Step 6/7: Building product description...");
  const descriptionHtml = buildDescription(translatedTitle, attrs, translatedDesc);
  log(`  Description HTML: ${descriptionHtml.length} chars`);

  // --- Step 7: Create product in Shopify ---
  log("Step 7/7: Uploading product to Shopify...");

  const variants = buildVariants(productData.variantOptions, retailPrice);
  log(`  Generated ${variants.length} variant(s)`);

  const payload = buildProductPayload(translatedTitle, descriptionHtml, attrs, variants, retailPrice);

  let shopifyProduct;
  try {
    shopifyProduct = await shopifyPost("products.json", payload);
    log(`  Product created! Shopify ID: ${shopifyProduct.product.id}`);
    log(`  Admin URL: https://admin.shopify.com/store/${SHOP.replace(".myshopify.com", "")}/products/${shopifyProduct.product.id}`);
  } catch (err) {
    logError(`Failed to create product in Shopify: ${err.message}`);
    logError("Product payload (truncated):");
    logError(JSON.stringify(payload).slice(0, 2000));
    printManualImportInstructions(PRODUCT_URL);
    process.exit(1);
  }

  // --- Step 8: Upload images ---
  log("");
  log("Uploading product images...");
  const productId = shopifyProduct.product.id;
  let uploadedCount = 0;

  if (productData.images.length > 0) {
    for (let i = 0; i < Math.min(productData.images.length, 10); i++) {
      const imgUrl = productData.images[i];
      log(`  [${i + 1}/${Math.min(productData.images.length, 10)}] Downloading: ${imgUrl.substring(0, 80)}...`);

      const imgBuffer = await downloadImage(imgUrl);

      if (imgBuffer) {
        try {
          const ext = (imgUrl.match(/\.(jpg|jpeg|png|webp)/i) || [".jpg"])[0].replace(".", "");
          const filename = `${productId}-img-${i + 1}.${ext}`;
          await uploadImageToShopify(productId, imgBuffer, filename, i + 1);
          uploadedCount++;
          log(`    Uploaded successfully.`);
        } catch (err) {
          logError(`    Shopify upload failed: ${err.message}`);
        }
      }
    }
  }

  // If no images were uploaded, add a placeholder
  if (uploadedCount === 0) {
    log("  No images uploaded. Adding placeholder image...");
    try {
      const placeholder = createPlaceholderImage();
      await uploadImageToShopify(productId, placeholder, "placeholder.png", 1);
      uploadedCount++;
      log("  Placeholder image added.");
    } catch (err) {
      logError(`  Placeholder upload failed: ${err.message}`);
    }
  }

  // --- Done ---
  log("");
  log("========================================");
  log("  IMPORT COMPLETE");
  log("========================================");
  log(`  Product: ${translatedTitle}`);
  log(`  Shopify ID: ${productId}`);
  log(`  Price: $${retailPrice.toFixed(2)}`);
  log(`  Variants: ${variants.length}`);
  log(`  Images uploaded: ${uploadedCount} / ${productData.images.length || 0}`);
  log(`  Tags: ${attrs.tags.join(", ")}`);
  log("");
  log(`  View in Shopify:`);
  log(`  https://admin.shopify.com/store/${SHOP.replace(".myshopify.com", "")}/products/${productId}`);
  log("========================================");
}

// ---------------------------------------------------------------------------
// 13. MANUAL IMPORT FALLBACK INSTRUCTIONS
// ---------------------------------------------------------------------------

function printManualImportInstructions(url) {
  log("");
  log("========================================");
  log("  MANUAL IMPORT INSTRUCTIONS");
  log("========================================");
  log("");
  log("Automatic import failed. Follow these steps to import manually:");
  log("");
  log("1. Open the 1688 product page in your browser:");
  log(`   ${url}`);
  log("");
  log("2. Copy the following and translate (use Google Translate or DeepL):");
  log("   - Product title");
  log("   - Product description");
  log("   - Variant options (colors, sizes)");
  log("");
  log("3. Download product images by right-clicking each image.");
  log("");
  log("4. In your Shopify admin, go to Products > Add product:");
  log(`   https://admin.shopify.com/store/${SHOP.replace(".myshopify.com", "")}/products/new`);
  log("");
  log("5. Fill in the product details:");
  log("   - Title: (translated English title)");
  log("   - Product type: Press-On Nails");
  log("   - Vendor: SnapItNails");
  log("   - Tags: Press-On Nails, [shape], [length], [finish], [color]");
  log("   - Price: between $14.99 and $34.99");
  log("   - Status: Active");
  log("");
  log("6. Use the SnapItNails description template (see documentation).");
  log("");
  log("7. Upload the downloaded images.");
  log("");
  log("========================================");
}

// ---------------------------------------------------------------------------
// 14. ENTRY POINT
// ---------------------------------------------------------------------------

main().catch((err) => {
  logError(`Unhandled error: ${err.message}`);
  logError(err.stack);
  process.exit(1);
});
