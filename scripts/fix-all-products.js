#!/usr/bin/env node
/**
 * fix-all-products.js
 *
 * Fixes ALL product issues on the SnapItNails Shopify store:
 * 1. Translates Chinese option names/values to English
 * 2. Sets product_type to "Press-On Nails"
 * 3. Adds Shopify product category taxonomy
 * 4. Updates variant option1/option2 values to English
 *
 * Usage: node fix-all-products.js <SHOPIFY_TOKEN> <SHOP_URL>
 * Example: node fix-all-products.js shpat_xxxx my-store.myshopify.com
 */

const https = require("https");

// ── CLI args ────────────────────────────────────────────────────────────────
const TOKEN = process.argv[2];
const SHOP = process.argv[3];

if (!TOKEN || !SHOP) {
  console.error("Usage: node fix-all-products.js <SHOPIFY_TOKEN> <SHOP_URL>");
  console.error(
    "Example: node fix-all-products.js shpat_xxxx my-store.myshopify.com"
  );
  process.exit(1);
}

const BASE_URL = `https://${SHOP}/admin/api/2025-04`;
const PRODUCT_CATEGORY =
  "Beauty & Personal Care > Nail Care > Nail Art & Polish > False Nails";

// ── HTTP helper ─────────────────────────────────────────────────────────────
function shopifyRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      headers: {
        "X-Shopify-Access-Token": TOKEN,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    };

    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch (_) {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on("error", (err) => reject(err));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── Global Chinese → English value translation map ──────────────────────────
// Applied to BOTH option values arrays AND variant option1/option2 fields.
const GLOBAL_VALUE_MAP = {
  // Size values
  "XS码【凌洛原创】": "XS",
  "S码【凌洛原创】": "S",
  "M码【凌洛原创】": "M",
  "L码【凌洛原创】": "L",
  XS码: "XS",
  S码: "S",
  M码: "M",
  L码: "L",
  // Lavender Haze
  溢彩流光: "Lavender Haze",
  // Barely-There French shapes
  "裸粉醋酸丨长椭圆": "Long Almond",
  "裸粉醋酸丨中椭圆": "Medium Almond",
  "裸粉醋酸丨短椭圆": "Short Almond",
  "裸粉醋酸丨豆豆甲": "Round",
  "裸粉醋酸丨细狗": "Slim",
  // Glazed Clean Girl shapes
  "温柔一夏【豆豆甲】": "Round",
  "温柔一夏【新短椭圆】": "Short Almond",
  // Buccellati Velvet shapes
  "060紫色布契拉提-中梯": "Medium Almond",
  "060紫色布契拉提-短梯": "Short Almond",
};

// ── Jade Glow Collection style extraction map ───────────────────────────────
const JADE_GLOW_STYLE_MAP = {
  "青提流光": "Green Grape Glow",
  "极光贝语": "Aurora Shell",
  "醋酸蜜桃": "Acetate Peach",
  "温柔紫藤": "Gentle Wisteria",
};

// ── Per-product configuration ───────────────────────────────────────────────
const PRODUCT_CONFIGS = [
  {
    id: 10759450951990,
    name: "Lavender Haze",
    // Map old option name → new option name (applied position-agnostically)
    optionRenames: {
      Color: "Style",
    },
    // Extra value mappings specific to this product (merged with GLOBAL_VALUE_MAP)
    extraValueMap: {},
  },
  {
    id: 10759452623158,
    name: "Barely-There French",
    optionRenames: {
      Color: "Shape",
    },
    extraValueMap: {},
  },
  {
    id: 10759441875254,
    name: "Jade Glow Collection",
    optionRenames: {
      Color: "Style",
    },
    extraValueMap: {},
  },
  {
    id: 10759452557622,
    name: "Glazed Clean Girl",
    optionRenames: {
      Color: "Shape",
    },
    extraValueMap: {},
  },
  {
    id: 10759452590390,
    name: "Buccellati Velvet",
    optionRenames: {
      Color: "Shape",
    },
    extraValueMap: {},
  },
];

// ── Transformation helpers ──────────────────────────────────────────────────

/**
 * Translates a single value using the merged value map.
 * Returns the translated value, or the original if no mapping exists.
 */
function translateValue(value, valueMap) {
  if (value === null || value === undefined) return value;
  const trimmed = String(value).trim();

  // Direct lookup first
  if (valueMap[trimmed] !== undefined) {
    return valueMap[trimmed];
  }

  // For Jade Glow products, try style extraction
  for (const cn of Object.keys(JADE_GLOW_STYLE_MAP)) {
    if (trimmed.includes(cn)) {
      return JADE_GLOW_STYLE_MAP[cn];
    }
  }

  return trimmed;
}

/**
 * Applies option name renames to the options array (in place).
 * Preserves option IDs and positions.
 */
function renameOptions(options, optionRenames) {
  for (const opt of options) {
    const currentName = (opt.name || "").trim();
    if (optionRenames[currentName]) {
      opt.name = optionRenames[currentName];
    }
    // Also handle the global rename: 颜色分类 → Size
    if (currentName === "颜色分类") {
      opt.name = "Size";
    }
  }
}

/**
 * Translates option values in place using the value map.
 */
function translateOptionValues(options, valueMap) {
  for (const opt of options) {
    if (Array.isArray(opt.values)) {
      opt.values = opt.values.map((v) => translateValue(v, valueMap));
    }
  }
}

/**
 * Translates variant option1/option2/option3 values in place.
 */
function translateVariantOptions(variants, valueMap) {
  for (const variant of variants) {
    if (variant.option1 !== null && variant.option1 !== undefined) {
      variant.option1 = translateValue(variant.option1, valueMap);
    }
    if (variant.option2 !== null && variant.option2 !== undefined) {
      variant.option2 = translateValue(variant.option2, valueMap);
    }
    if (variant.option3 !== null && variant.option3 !== undefined) {
      variant.option3 = translateValue(variant.option3, valueMap);
    }
  }
}

// ── Main product fixer ──────────────────────────────────────────────────────
async function fixProduct(config) {
  const productId = config.id;
  const productName = config.name;
  const valueMap = { ...GLOBAL_VALUE_MAP, ...config.extraValueMap };

  console.log(`\n── Processing: ${productName} (ID: ${productId}) ──`);

  // 1. GET current product
  let getRes;
  try {
    getRes = await shopifyRequest(
      "GET",
      `/products/${productId}.json`
    );
  } catch (err) {
    console.error(`  [ERROR] GET failed: ${err.message}`);
    return { product: productName, success: false, error: err.message };
  }

  if (getRes.status !== 200) {
    const errMsg =
      typeof getRes.body === "string"
        ? getRes.body
        : JSON.stringify(getRes.body).slice(0, 200);
    console.error(`  [ERROR] GET returned ${getRes.status}: ${errMsg}`);
    return { product: productName, success: false, error: `HTTP ${getRes.status}` };
  }

  const product = getRes.body.product;

  // 2. Apply transformations
  product.product_type = "Press-On Nails";
  product.product_category = PRODUCT_CATEGORY;

  // Rename options (e.g., "Color" → "Style", "颜色分类" → "Size")
  renameOptions(product.options, config.optionRenames);

  // Translate option values
  translateOptionValues(product.options, valueMap);

  // Translate variant option values
  translateVariantOptions(product.variants, valueMap);

  // Log what changed
  console.log(`  product_type: "${product.product_type}"`);
  console.log(
    `  Options:    ${product.options.map((o) => `${o.name}=[${(o.values || []).join(",")}]`).join(" | ")}`
  );
  console.log(`  Variants:   ${product.variants.length} total`);

  // 3. PUT updated product
  const putBody = { product };
  let putRes;
  try {
    putRes = await shopifyRequest(
      "PUT",
      `/products/${productId}.json`,
      putBody
    );
  } catch (err) {
    console.error(`  [ERROR] PUT failed: ${err.message}`);
    return { product: productName, success: false, error: err.message };
  }

  if (putRes.status >= 200 && putRes.status < 300) {
    console.log(`  [OK] Updated successfully (HTTP ${putRes.status})`);
    return { product: productName, success: true };
  } else {
    const errBody =
      typeof putRes.body === "string"
        ? putRes.body
        : JSON.stringify(putRes.body, null, 2);
    console.error(`  [ERROR] PUT returned ${putRes.status}:`);
    console.error(`  ${errBody.slice(0, 500)}`);
    return {
      product: productName,
      success: false,
      error: `HTTP ${putRes.status}: ${errBody.slice(0, 200)}`,
    };
  }
}

// ── Entry point ─────────────────────────────────────────────────────────────
async function main() {
  console.log("═══════════════════════════════════════════════");
  console.log("  SnapItNails Shopify — Fix All Products");
  console.log(`  Shop: ${SHOP}`);
  console.log("═══════════════════════════════════════════════");

  const results = [];
  for (const config of PRODUCT_CONFIGS) {
    const result = await fixProduct(config);
    results.push(result);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════");
  console.log("  SUMMARY");
  console.log("═══════════════════════════════════════════════");

  let successCount = 0;
  let failCount = 0;
  for (const r of results) {
    const icon = r.success ? "[OK]" : "[FAIL]";
    console.log(`  ${icon} ${r.product}`);
    if (r.success) successCount++;
    else {
      failCount++;
      console.log(`        Error: ${r.error}`);
    }
  }

  console.log(`\n  ${successCount} succeeded, ${failCount} failed (of ${results.length} total)`);

  if (failCount > 0) {
    console.log("\n  Some products failed. Check the errors above.");
    console.log(
      "  You can re-run this script — it is idempotent (safe to run multiple times)."
    );
    process.exit(1);
  }

  console.log("\n  All products fixed successfully!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
