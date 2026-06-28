#!/usr/bin/env node
/**
 * SnapItNails - Shopify Site Structure Builder
 *
 * Creates pages, blog, articles, navigation menu, and homepage SEO for a
 * press-on nails DTC brand store.
 *
 * Usage:
 *   node build-site-structure.js <TOKEN> <SHOP>
 *
 * Example:
 *   node build-site-structure.js shpat_abc123 9zhghv-0t.myshopify.com
 *
 * API: Shopify REST Admin API 2025-04 (with GraphQL for navigation).
 */

const https = require("https");

// ── Config ──────────────────────────────────────────────────────────────────

const TOKEN = process.argv[2];
const SHOP = process.argv[3];

if (!TOKEN || !SHOP) {
  console.error("Usage: node build-site-structure.js <TOKEN> <SHOP>");
  console.error(
    "Example: node build-site-structure.js shpat_abc123 9zhghv-0t.myshopify.com",
  );
  process.exit(1);
}

const API_VERSION = "2025-04";
const REST_BASE = `https://${SHOP}/admin/api/${API_VERSION}`;
const GRAPHQL_URL = `https://${SHOP}/admin/api/${API_VERSION}/graphql.json`;

const HEADERS = {
  "X-Shopify-Access-Token": TOKEN,
  "Content-Type": "application/json",
  Accept: "application/json",
};

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Make a REST API request. `endpoint` is e.g. "pages.json" or "pages/123.json". */
function restRequest(method, endpoint, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${REST_BASE}/${endpoint}`);
    const bodyStr = body ? JSON.stringify(body) : null;

    const options = {
      method,
      hostname: url.hostname,
      path: url.pathname,
      headers: {
        ...HEADERS,
        ...(bodyStr && { "Content-Length": Buffer.byteLength(bodyStr) }),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(json);
        } else {
          const err = new Error(
            `HTTP ${res.statusCode} ${method} ${endpoint}`,
          );
          err.status = res.statusCode;
          err.body = json;
          reject(err);
        }
      });
    });

    req.on("error", reject);

    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

/** Make a GraphQL Admin API request. */
function graphqlRequest(query, variables) {
  return new Promise((resolve, reject) => {
    const url = new URL(GRAPHQL_URL);
    const body = JSON.stringify({ query, variables });
    const options = {
      method: "POST",
      hostname: url.hostname,
      path: url.pathname,
      headers: {
        "X-Shopify-Access-Token": TOKEN,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(json);
        } else {
          const err = new Error(`GraphQL HTTP ${res.statusCode}`);
          err.status = res.statusCode;
          err.body = json;
          reject(err);
        }
      });
    });

    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

/** Small delay helper for rate-limit breathing room. */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Page Definitions ────────────────────────────────────────────────────────

const PAGES = [
  {
    title: "About Us",
    handle: "about",
    body_html:
      "<h2>Born from the obsession that a fire manicure shouldn't " +
      "cost $120 and 2 hours of your life.</h2>" +
      "<p>We source the most stunning press-on designs from the world's best " +
      "nail artists and bring them to your door at a fraction of salon prices. " +
      "Every set = 24 nails, 12 sizes, zero UV damage, and 100% main character energy.</p>" +
      "<p>SnapItNails was founded on one simple belief: you deserve to feel " +
      "like <em>that girl</em> without breaking the bank or sitting in a salon " +
      "chair for hours. Our press-on nails are designed to give you salon-quality " +
      "results in minutes — no UV lamp, no damage, no appointment needed.</p>" +
      "<p>We work with independent nail artists from around the globe to bring " +
      "you the freshest designs, from timeless French tips to bold 3D art that " +
      "turns heads. Every set is carefully curated, quality-checked, and packaged " +
      "with everything you need for a flawless application.</p>",
  },
  {
    title: "Size Guide",
    handle: "size-guide",
    body_html:
      "<h2>24 nails. 12 sizes. Your perfect fit is in the box.</h2>" +
      "<p>Every SnapItNails set comes with 24 nails across 12 sizes so you can " +
      "find the perfect match for every finger. Here's how to find it...</p>" +
      "<h3>How to Measure Your Nails</h3>" +
      "<ol>" +
      "<li><strong>Grab some tape.</strong> Place a piece of clear tape across " +
      "the widest part of your natural nail.</li>" +
      "<li><strong>Mark the edges.</strong> Use a pen to mark the left and right " +
      "edges of your nail bed directly on the tape.</li>" +
      "<li><strong>Measure.</strong> Remove the tape, lay it flat, and measure " +
      "the distance between your marks in millimeters.</li>" +
      "<li><strong>Match to the chart.</strong> Compare your measurements to the " +
      "sizes printed on the back of your SnapItNails box.</li>" +
      "</ol>" +
      "<h3>Pro Tips</h3>" +
      "<ul>" +
      "<li>If you're between sizes, size <strong>up</strong> and gently file the " +
      "sides for a custom fit.</li>" +
      "<li>Your thumb and pinky will be the most unique sizes — don't skip them!</li>" +
      "<li>Width matters more than length. A nail that's too narrow or too wide " +
      "won't sit flush, no matter how perfect the length is.</li>" +
      "</ul>" +
      "<h3>Size Chart</h3>" +
      "<table><thead><tr><th>Size</th><th>Width (mm)</th><th>Best For</th>" +
      "</tr></thead><tbody>" +
      "<tr><td>0</td><td>8.0</td><td>Extra narrow / pinky</td></tr>" +
      "<tr><td>1</td><td>9.0</td><td>Narrow</td></tr>" +
      "<tr><td>2</td><td>10.0</td><td>Small</td></tr>" +
      "<tr><td>3</td><td>10.5</td><td>Small-medium</td></tr>" +
      "<tr><td>4</td><td>11.0</td><td>Medium</td></tr>" +
      "<tr><td>5</td><td>11.5</td><td>Medium</td></tr>" +
      "<tr><td>6</td><td>12.0</td><td>Medium-large</td></tr>" +
      "<tr><td>7</td><td>12.5</td><td>Large</td></tr>" +
      "<tr><td>8</td><td>13.0</td><td>Large</td></tr>" +
      "<tr><td>9</td><td>13.5</td><td>Extra large / thumb</td></tr>" +
      "<tr><td>10</td><td>14.0</td><td>XL thumb</td></tr>" +
      "<tr><td>11</td><td>14.5</td><td>XXL thumb</td></tr>" +
      "</tbody></table>",
  },
  {
    title: "How to Apply",
    handle: "how-to-apply",
    body_html:
      "<h2>Your 3-step routine to a flawless set.</h2>" +
      "<h3>Step 1: Prep</h3>" +
      "<p>Clean, dry, oil-free nails are the secret to longevity. Here's the drill:</p>" +
      "<ul>" +
      "<li>Wash your hands with soap and water. Dry completely.</li>" +
      "<li>Push back your cuticles gently with the included cuticle stick.</li>" +
      "<li>Buff the surface of each nail lightly with the included file — just " +
      "enough to remove shine, not to thin the nail.</li>" +
      "<li>Wipe each nail with the alcohol prep pad and let it air dry for 10 seconds.</li>" +
      "</ul>" +
      "<h3>Step 2: Press</h3>" +
      "<ul>" +
      "<li>Select the press-on nail that best fits each finger.</li>" +
      "<li>Apply a thin, even layer of glue to your natural nail <em>and</em> " +
      "the inside of the press-on (the sandwich method = longer wear).</li>" +
      "<li>Align the press-on with your cuticle line at a 45-degree angle, then " +
      "press down firmly from cuticle to tip.</li>" +
      "<li>Hold pressure for 10-15 seconds per nail.</li>" +
      "</ul>" +
      "<h3>Step 3: Seal</h3>" +
      "<ul>" +
      "<li>Avoid water for at least 1 hour after application.</li>" +
      "<li>For extra staying power, apply a thin top coat over the entire nail " +
      "and wrap the tip (paint over the free edge).</li>" +
      "<li>Done. Go slay.</li>" +
      "</ul>" +
      "<h3>Pro Tips from the SnapItNails Team</h3>" +
      "<ul>" +
      "<li><strong>Night-time application is the move.</strong> Apply before bed so " +
      "the glue cures undisturbed while you sleep.</li>" +
      "<li><strong>Less is more with glue.</strong> Too much glue = air bubbles = " +
      "lifting. A thin, even layer is your best friend.</li>" +
      "<li><strong>Keep cuticle oil handy.</strong> Apply it around (not under) " +
      "your nails daily to keep your natural nails healthy.</li>" +
      "<li><strong>Reuse responsibly.</strong> Our nails are reusable! Remove " +
      "gently with warm water and acetone-free remover, then store in the box.</li>" +
      "</ul>",
  },
  {
    title: "Shipping & Returns",
    handle: "shipping-returns",
    body_html:
      "<h2>Free shipping on orders $35+.</h2>" +
      "<h3>Shipping</h3>" +
      "<ul>" +
      "<li><strong>Free standard shipping</strong> on all orders $35 and over.</li>" +
      "<li><strong>Standard shipping:</strong> 7-15 business days — $4.99 (free over $35)</li>" +
      "<li><strong>Express shipping:</strong> 3-5 business days — $12.99</li>" +
      "<li>Orders are processed within 1-2 business days.</li>" +
      "<li>You'll receive a tracking number as soon as your order ships.</li>" +
      "<li>We currently ship to the United States and Canada.</li>" +
      "</ul>" +
      "<h3>Returns</h3>" +
      "<p>We want you to love your nails. If something's not right, we've got you.</p>" +
      "<ul>" +
      "<li><strong>30-day return policy</strong> from the date of delivery.</li>" +
      "<li>Items must be unopened and in original packaging.</li>" +
      "<li>To start a return, email <strong>hello@snapitnails.com</strong> with " +
      "your order number and we'll send you a prepaid return label.</li>" +
      "<li>Refunds are processed within 5-7 business days after we receive your return.</li>" +
      "<li>Sale items and gift cards are final sale.</li>" +
      "</ul>" +
      "<h3>Damaged or Wrong Items</h3>" +
      "<p>If you received a damaged or incorrect item, email us within 48 hours of " +
      "delivery and we'll make it right — free replacement, on us.</p>",
  },
  {
    title: "FAQ",
    handle: "faq",
    body_html:
      "<h2>You've got questions. We've got answers.</h2>" +
      "<h3>How long do SnapItNails last?</h3>" +
      "<p>With proper prep and application, our press-ons last <strong>up to 2 weeks</strong>. " +
      "Some customers report 3+ weeks with the sandwich glue method and minimal water exposure.</p>" +
      "<h3>Are press-on nails bad for my natural nails?</h3>" +
      "<p>Nope! Unlike gel or acrylics, press-ons don't require UV light (zero UV damage) " +
      "and don't involve drilling or filing your natural nail bed. As long as you remove them " +
      "gently, your natural nails stay healthy underneath.</p>" +
      "<h3>Can I reuse my SnapItNails?</h3>" +
      "<p>Yes! Our nails are designed for multiple wears. Remove them gently using warm water " +
      "and acetone-free remover, clean off any residual glue, and store them in the box. " +
      "Most sets can be worn 2-3 times.</p>" +
      "<h3>What if the nails don't fit?</h3>" +
      "<p>Every set includes 24 nails in 12 sizes. If you're between sizes, go up a size and " +
      "gently file the sides for a custom fit. Our <a href='/pages/size-guide'>Size Guide</a> " +
      "has the full measurement breakdown.</p>" +
      "<h3>How do I remove them?</h3>" +
      "<p>Soak your nails in warm, soapy water for 10-15 minutes. Gently lift from the sides " +
      "using the cuticle stick. Never force or rip them off — that's the only way press-ons " +
      "can damage your natural nails.</p>" +
      "<h3>Do you ship internationally?</h3>" +
      "<p>We currently ship to the United States and Canada. We're working on expanding to " +
      "more countries — sign up for our email list to be the first to know!</p>" +
      "<h3>What's your return policy?</h3>" +
      "<p>30 days, unopened, original packaging. Full details on our " +
      "<a href='/pages/shipping-returns'>Shipping &amp; Returns</a> page.</p>" +
      "<h3>How do I track my order?</h3>" +
      "<p>Check your email for the tracking number we sent when your order shipped, or visit " +
      "our <a href='/pages/track-order'>Track Order</a> page and enter your order number.</p>",
  },
  {
    title: "Contact Us",
    handle: "contact",
    body_html:
      "<h2>We're here for you.</h2>" +
      "<p>Got a question about your order? Need style advice? Just want to say hi? " +
      "We'd love to hear from you.</p>" +
      "<h3>Customer Support</h3>" +
      "<ul>" +
      "<li><strong>Email:</strong> hello@snapitnails.com</li>" +
      "<li><strong>Response time:</strong> Within 2 hours during business hours " +
      "(Mon-Fri, 9am-6pm EST)</li>" +
      "<li><strong>Weekends &amp; holidays:</strong> Within 24 hours</li>" +
      "</ul>" +
      "<h3>Collaborations &amp; Press</h3>" +
      "<ul>" +
      "<li><strong>Email:</strong> collab@snapitnails.com</li>" +
      "<li>We love working with creators, nail artists, and brands. Reach out!</li>" +
      "</ul>" +
      "<h3>Wholesale</h3>" +
      "<ul>" +
      "<li><strong>Email:</strong> wholesale@snapitnails.com</li>" +
      "<li>Interested in carrying SnapItNails in your salon or boutique? Let's talk.</li>" +
      "</ul>",
  },
  {
    title: "Track Order",
    handle: "track-order",
    body_html:
      "<h2>Track Your Order</h2>" +
      "<p>Enter your order number and email address below to see your tracking status.</p>" +
      "<p><em>Your tracking number was also sent to your email when your order shipped. " +
      "Check your inbox (and spam folder) if you can't find it.</em></p>" +
      "<p>If you're having trouble tracking your order, email us at " +
      "<strong>hello@snapitnails.com</strong> and we'll look it up for you.</p>",
  },
];

// ── Blog & Article Definitions ──────────────────────────────────────────────

const BLOG = {
  title: "The Press Report",
  handle: "press-report",
  commentable: "moderate",
};

const ARTICLES = [
  {
    title:
      "Why Press-Ons Are Taking Over Your Feed (And Why You Should Care)",
    author: "SnapItNails Team",
    body_html:
      "<p>Scroll through TikTok or Instagram for five minutes and you'll see them: " +
      "flawless, salon-quality nails that some influencer casually mentions took " +
      "<em>ten minutes at home</em>. Press-on nails are having a moment — and it's " +
      "not just a trend. It's a full-blown beauty revolution.</p>" +
      "<h3>The Numbers Don't Lie</h3>" +
      "<p>The press-on nail market is projected to hit $2.5 billion by 2030. " +
      "Why? Because women are tired of spending $80-150 every three weeks at the salon, " +
      "sitting under UV lamps, and dealing with the damage when it's time for a new set.</p>" +
      "<h3>What Changed?</h3>" +
      "<p>If your last experience with press-ons was in middle school — the flimsy " +
      "plastic ones that popped off by lunch — it's time to update your reference point. " +
      "Today's press-ons are made with the same materials as salon acrylics, " +
      "pre-shaped into flawless designs, and engineered to last 2+ weeks.</p>" +
      "<p>Brands like SnapItNails work directly with independent nail artists to " +
      "bring you runway-ready designs at a fraction of salon prices. The result? " +
      "More money in your pocket, more time on your hands (literally), and zero UV damage.</p>" +
      "<h3>The Bottom Line</h3>" +
      "<p>Press-ons aren't just a backup plan for when you can't get a salon appointment. " +
      "They're the main event. And your feed knows it.</p>",
    published: true,
  },
  {
    title: "How to Make Your Press-On Nails Last 2+ Weeks",
    author: "SnapItNails Team",
    body_html:
      "<p>You've got your dream set of SnapItNails. Now let's make sure they " +
      "stay put through texts, dishes, and everything in between.</p>" +
      "<h3>The Golden Rule: Prep Is Everything</h3>" +
      "<p>If you skip prep, you're setting yourself up for a 2-day manicure. " +
      "The surface of your natural nail has oils that prevent adhesion. " +
      "Here's the non-negotiable routine:</p>" +
      "<ol>" +
      "<li><strong>Wash and dry thoroughly.</strong> Soap removes surface oils. " +
      "Skip the lotion and cuticle oil before application.</li>" +
      "<li><strong>Push back cuticles.</strong> Any cuticle on the nail plate " +
      "will cause lifting.</li>" +
      "<li><strong>Buff lightly.</strong> Just enough to remove shine — you want " +
      "a slightly rough surface for the glue to grip.</li>" +
      "<li><strong>Alcohol wipe.</strong> This is the step most people skip. " +
      "Wipe each nail with the included prep pad and let it air dry for 10 seconds. " +
      "It dehydrates the nail surface for maximum adhesion.</li>" +
      "</ol>" +
      "<h3>The Sandwich Glue Method</h3>" +
      "<p>Apply a thin layer of glue to <strong>both</strong> your natural nail " +
      "and the inside of the press-on. This double application creates a stronger " +
      "bond than glue on just one surface.</p>" +
      "<h3>Avoid Water for the First Hour</h3>" +
      "<p>Glue needs time to fully cure. Avoid washing your hands, doing dishes, " +
      "or showering for at least one hour after application. Better yet: apply " +
      "your nails at night before bed for an undisturbed 8-hour cure.</p>" +
      "<h3>Daily Maintenance</h3>" +
      "<ul>" +
      "<li>Apply cuticle oil <em>around</em> (not under) your nails daily.</li>" +
      "<li>Wear gloves when doing dishes or cleaning with harsh chemicals.</li>" +
      "<li>If a nail feels loose, don't ignore it — remove and reapply before " +
      "water gets trapped underneath (which can lead to bacteria).</li>" +
      "</ul>" +
      "<p>Follow these steps and you'll be the person commenting " +
      "\"these are press-ons?!\" on your own Instagram posts.</p>",
    published: true,
  },
  {
    title: "The Ultimate Nail Shape Guide: Find Your Perfect Match",
    author: "SnapItNails Team",
    body_html:
      "<p>Choosing a nail shape is like choosing a haircut — the right one " +
      "complements your hands, fits your lifestyle, and expresses your vibe. " +
      "Here's the definitive guide to finding yours.</p>" +
      "<h3>Almond</h3>" +
      "<p><strong>The vibe:</strong> Elegant, feminine, universally flattering.</p>" +
      "<p>Tapered sides with a rounded tip. Almond elongates your fingers and " +
      "works on almost every hand shape. If you're not sure where to start, start here.</p>" +
      "<p><strong>Best for:</strong> Everyday elegance, special occasions, " +
      "making your hands look longer.</p>" +
      "<h3>Coffin / Ballerina</h3>" +
      "<p><strong>The vibe:</strong> Bold, fashion-forward, statement-making.</p>" +
      "<p>Long and tapered with a squared-off tip — like a coffin or a ballerina slipper. " +
      "This shape screams confidence and photographs beautifully.</p>" +
      "<p><strong>Best for:</strong> Long nail lovers, Instagram content, " +
      "when you want to be noticed.</p>" +
      "<h3>Square</h3>" +
      "<p><strong>The vibe:</strong> Clean, classic, professional.</p>" +
      "<p>Straight sides with a flat, squared tip. Timeless and low-maintenance. " +
      "Square nails look best on longer nail beds.</p>" +
      "<p><strong>Best for:</strong> Office-friendly glam, French tips, " +
      "minimalist designs.</p>" +
      "<h3>Round</h3>" +
      "<p><strong>The vibe:</strong> Natural, sweet, practical.</p>" +
      "<p>Follows the natural curve of your fingertip. The most low-maintenance " +
      "shape — less likely to snag or catch on things.</p>" +
      "<p><strong>Best for:</strong> Short nails, active lifestyles, " +
      "first-time press-on wearers.</p>" +
      "<h3>Stiletto</h3>" +
      "<p><strong>The vibe:</strong> Dramatic, edgy, main character energy.</p>" +
      "<p>Long and sharply pointed. This shape is not for the faint of heart — " +
      "it's for when you want your nails to enter the room before you do.</p>" +
      "<p><strong>Best for:</strong> Special events, bold personalities, " +
      "anyone who's ever described their style as \"extra.\"</p>" +
      "<h3>Short &amp; Daily</h3>" +
      "<p><strong>The vibe:</strong> Fresh, effortless, \"I woke up like this.\"</p>" +
      "<p>Short length with a rounded or square tip. Perfect for typing, " +
      "parenting, and generally getting things done while still looking polished.</p>" +
      "<p><strong>Best for:</strong> Keyboard warriors, busy humans, " +
      "anyone who uses their hands for a living.</p>" +
      "<h3>Long &amp; Statement</h3>" +
      "<p><strong>The vibe:</strong> Glamorous, maximalist, unforgettable.</p>" +
      "<p>Extra length in almond, coffin, or stiletto. These are your " +
      "\"special occasion\" nails — or your \"it's Tuesday and I'm feeling myself\" nails. " +
      "No judgment here.</p>" +
      "<h3>How to Choose</h3>" +
      "<p><strong>Consider your daily life:</strong> If you type all day, " +
      "shorter lengths and rounded shapes will be more comfortable.</p>" +
      "<p><strong>Consider your finger length:</strong> Longer shapes (almond, " +
      "stiletto) elongate short fingers. Shorter shapes balance long fingers.</p>" +
      "<p><strong>Consider your vibe:</strong> Your nails are an accessory. " +
      "Choose what makes you feel like the best version of yourself.</p>",
    published: true,
  },
];

// ── Navigation Menu Structure ───────────────────────────────────────────────

/**
 * Build navigation items recursively. Each node has:
 *   { title: string, url: string, children?: node[] }
 *
 * URLs use full https paths because the GraphQL Menu API's HTTP type
 * requires absolute URLs.
 */
function buildNavItems(shop) {
  const S = `https://${shop}`;

  return [
    {
      title: "Shop All",
      url: `${S}/collections/all`,
      children: [
        { title: "New Arrivals", url: `${S}/collections/new-arrivals` },
        { title: "Best Sellers", url: `${S}/collections/best-sellers` },
        { title: "Cat Eye Magnetic", url: `${S}/collections/cat-eye-magnetic` },
        { title: "French Tips", url: `${S}/collections/french-tips` },
        { title: "Chrome & Glass", url: `${S}/collections/chrome-glass` },
        {
          title: "3D Art & Embellished",
          url: `${S}/collections/3d-art-embellished`,
        },
        { title: "Matte & Nude", url: `${S}/collections/matte-nude` },
        { title: "Short & Daily", url: `${S}/collections/short-daily` },
        {
          title: "Long & Statement",
          url: `${S}/collections/long-statement`,
        },
      ],
    },
    {
      title: "Shape",
      url: `${S}/collections/all`,
      children: [
        { title: "Almond", url: `${S}/collections/almond` },
        {
          title: "Coffin/Ballerina",
          url: `${S}/collections/coffin-ballerina`,
        },
        { title: "Square", url: `${S}/collections/square` },
        { title: "Round", url: `${S}/collections/round` },
        { title: "Stiletto", url: `${S}/collections/stiletto` },
      ],
    },
    {
      title: "Collections",
      url: `${S}/collections`,
      children: [
        { title: "Summer 2026", url: `${S}/collections/summer-2026` },
        { title: "Bridal Edit", url: `${S}/collections/bridal-edit` },
        { title: "Festival Picks", url: `${S}/collections/festival-picks` },
        {
          title: "Everyday Essentials",
          url: `${S}/collections/everyday-essentials`,
        },
      ],
    },
    {
      title: "About",
      url: `${S}/pages/about`,
      children: [
        { title: "Our Story", url: `${S}/pages/about` },
        { title: "How It Works", url: `${S}/pages/how-to-apply` },
        { title: "Size Guide", url: `${S}/pages/size-guide` },
        { title: "Nail Care Tips", url: `${S}/pages/faq` },
      ],
    },
  ];
}

/** Convert the nav tree into GraphQL MenuItemCreateInput objects. */
function toMenuItemInputs(items) {
  return items.map((item) => {
    const input = {
      title: item.title,
      type: "HTTP",
      url: item.url,
    };
    if (item.children && item.children.length > 0) {
      input.items = toMenuItemInputs(item.children);
    }
    return input;
  });
}

// ── Homepage SEO ────────────────────────────────────────────────────────────

const HOMEPAGE_SEO = {
  title: "SnapItNails – Press-On Nails That Slay | Free Shipping $35+",
  description:
    "Salon-quality press-on nails that last up to 2 weeks. " +
    "Cat eye, French tips, chrome & more. 24 nails, 12 sizes. " +
    "Free shipping on orders $35+. Shop the collection now.",
};

// ── Main Execution ──────────────────────────────────────────────────────────

async function main() {
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║         SnapItNails — Site Structure Builder             ║");
  console.log("╚══════════════════════════════════════════════════════════╝\n");
  console.log(`Shop: ${SHOP}`);
  console.log(`API Version: ${API_VERSION}\n`);

  const created = {
    pages: [],
    blog: null,
    articles: [],
    menu: null,
    seoTitle: false,
    seoDescription: false,
  };

  // ── Step 1: Get shop info ──────────────────────────────────────────────
  console.log("─".repeat(60));
  console.log("[1/6] Fetching shop info...");
  let shopInfo;
  try {
    shopInfo = await restRequest("GET", "shop.json");
    console.log(`  Shop name: ${shopInfo.shop.name}`);
    console.log(`  Shop ID:   ${shopInfo.shop.id}`);
  } catch (err) {
    console.error(`  FAILED: ${err.message}`);
    console.error(`  Body: ${JSON.stringify(err.body).slice(0, 300)}`);
  }
  console.log("");

  // ── Step 2: Create pages ───────────────────────────────────────────────
  console.log("─".repeat(60));
  console.log(`[2/6] Creating ${PAGES.length} pages...\n`);

  for (const page of PAGES) {
    console.log(`  Creating: "${page.title}" (${page.handle})...`);
    try {
      const result = await restRequest("POST", "pages.json", { page });
      const createdPage = result.page;
      created.pages.push(createdPage);
      console.log(`    OK  id=${createdPage.id}  url=/pages/${createdPage.handle}`);
    } catch (err) {
      // If page already exists, try to update it
      if (err.status === 422 && err.body && err.body.errors) {
        const errors = err.body.errors;
        const handleTaken = Object.values(errors).some(
          (msg) => typeof msg === "string" && msg.includes("handle"),
        );
        if (handleTaken) {
          console.log(
            `    Handle "${page.handle}" exists, fetching existing page...`,
          );
          try {
            // Find existing page by handle
            const list = await restRequest(
              "GET",
              `pages.json?handle=${page.handle}`,
            );
            if (list.pages && list.pages.length > 0) {
              const existing = list.pages[0];
              // Update the existing page
              const updated = await restRequest(
                "PUT",
                `pages/${existing.id}.json`,
                { page: { id: existing.id, ...page } },
              );
              created.pages.push(updated.page);
              console.log(
                `    OK  id=${updated.page.id}  (updated existing)`,
              );
            } else {
              console.error(`    FAILED: handle conflict but page not found`);
            }
          } catch (e2) {
            console.error(`    FAILED on fallback: ${e2.message}`);
          }
        } else {
          console.error(`    FAILED: ${JSON.stringify(errors).slice(0, 200)}`);
        }
      } else {
        console.error(`    FAILED: ${err.message}`);
        if (err.body) {
          console.error(`    Body: ${JSON.stringify(err.body).slice(0, 300)}`);
        }
      }
    }
    await sleep(500); // Rate-limit courtesy
  }

  console.log(`\n  Created/updated ${created.pages.length}/${PAGES.length} pages.`);
  console.log("");

  // ── Step 3: Create blog ─────────────────────────────────────────────────
  console.log("─".repeat(60));
  console.log(`[3/6] Creating blog "${BLOG.title}"...`);

  try {
    const result = await restRequest("POST", "blogs.json", { blog: BLOG });
    created.blog = result.blog;
    console.log(`  OK  id=${created.blog.id}  handle=${created.blog.handle}`);
  } catch (err) {
    if (err.status === 422 && err.body && err.body.errors) {
      console.log(`  Blog may already exist, trying to fetch...`);
      try {
        const list = await restRequest(
          "GET",
          `blogs.json?handle=${BLOG.handle}`,
        );
        if (list.blogs && list.blogs.length > 0) {
          created.blog = list.blogs[0];
          console.log(
            `  OK  id=${created.blog.id}  (found existing)`,
          );
        } else {
          console.error(`  FAILED: blog not found by handle`);
        }
      } catch (e2) {
        console.error(`  FAILED on fallback: ${e2.message}`);
      }
    } else {
      console.error(`  FAILED: ${err.message}`);
      if (err.body) {
        console.error(`  Body: ${JSON.stringify(err.body).slice(0, 300)}`);
      }
    }
  }
  console.log("");

  // ── Step 4: Create articles ─────────────────────────────────────────────
  console.log("─".repeat(60));
  console.log(`[4/6] Creating ${ARTICLES.length} articles on "${BLOG.handle}"...\n`);

  if (created.blog) {
    for (const article of ARTICLES) {
      console.log(`  Creating: "${article.title}"...`);
      try {
        const result = await restRequest(
          "POST",
          `blogs/${created.blog.id}/articles.json`,
          { article },
        );
        const createdArticle = result.article;
        created.articles.push(createdArticle);
        console.log(`    OK  id=${createdArticle.id}`);
      } catch (err) {
        if (err.status === 422 && err.body && err.body.errors) {
          console.log(`    Article may already exist (422), skipping.`);
        } else {
          console.error(`    FAILED: ${err.message}`);
          if (err.body) {
            console.error(
              `    Body: ${JSON.stringify(err.body).slice(0, 300)}`,
            );
          }
        }
      }
      await sleep(500);
    }
  } else {
    console.log("  SKIPPED: No blog ID available.\n");
  }

  console.log(`\n  Created ${created.articles.length}/${ARTICLES.length} articles.`);
  console.log("");

  // ── Step 5: Create navigation menu ──────────────────────────────────────
  console.log("─".repeat(60));
  console.log(`[5/6] Creating navigation menu via GraphQL...`);

  const navItems = buildNavItems(SHOP);
  const menuItemInputs = toMenuItemInputs(navItems);

  const createMenuMutation = `
    mutation createMenu(
      $handle: String!,
      $title: String!,
      $items: [MenuItemCreateInput!]!
    ) {
      menuCreate(handle: $handle, title: $title, items: $items) {
        menu {
          id
          handle
          title
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  try {
    const result = await graphqlRequest(createMenuMutation, {
      handle: "main-menu",
      title: "Main Menu",
      items: menuItemInputs,
    });

    if (result.data && result.data.menuCreate) {
      const { menu, userErrors } = result.data.menuCreate;
      if (userErrors && userErrors.length > 0) {
        console.error(`  GraphQL userErrors:`);
        for (const e of userErrors) {
          console.error(`    - ${e.field}: ${e.message}`);
        }
      } else if (menu) {
        created.menu = menu;
        console.log(`  OK  id=${menu.id}  handle=${menu.handle}`);
      }
    } else {
      console.error(`  Unexpected GraphQL response:`);
      console.error(`  ${JSON.stringify(result).slice(0, 500)}`);
    }
  } catch (err) {
    console.error(`  FAILED: ${err.message}`);
    if (err.body) {
      console.error(`  Body: ${JSON.stringify(err.body).slice(0, 500)}`);
    }
    console.log(
      `\n  Note: Navigation requires GraphQL Admin API (link_lists was removed in 2024-07).`,
    );
    console.log(
      `  Ensure your access token has 'write_menus' scope.`,
    );
  }
  console.log("");

  // ── Step 6: Homepage SEO ───────────────────────────────────────────────
  console.log("─".repeat(60));
  console.log(`[6/6] Setting homepage meta title & description...\n`);

  if (shopInfo && shopInfo.shop) {
    const shopId = shopInfo.shop.id;

    // Meta title via metafield
    console.log(`  Setting homepage meta title...`);
    try {
      await restRequest("POST", "metafields.json", {
        metafield: {
          namespace: "global",
          key: "title_tag",
          value: HOMEPAGE_SEO.title,
          type: "single_line_text_field",
          owner_resource: "shop",
          owner_id: shopId,
        },
      });
      created.seoTitle = true;
      console.log(`    OK`);
    } catch (err) {
      if (err.status === 422) {
        // Might already exist — try updating
        console.log(`    422 — metafield may exist, trying to find and update...`);
        try {
          const list = await restRequest(
            "GET",
            `metafields.json?namespace=global&key=title_tag&owner_resource=shop`,
          );
          if (list.metafields && list.metafields.length > 0) {
            const existingId = list.metafields[0].id;
            await restRequest("PUT", `metafields/${existingId}.json`, {
              metafield: {
                id: existingId,
                value: HOMEPAGE_SEO.title,
                type: "single_line_text_field",
              },
            });
            created.seoTitle = true;
            console.log(`    OK  (updated existing metafield id=${existingId})`);
          } else {
            console.error(`    FAILED: metafield not found for update`);
          }
        } catch (e2) {
          console.error(`    FAILED on fallback: ${e2.message}`);
        }
      } else {
        console.error(`    FAILED: ${err.message}`);
      }
    }

    await sleep(500);

    // Meta description via metafield
    console.log(`  Setting homepage meta description...`);
    try {
      await restRequest("POST", "metafields.json", {
        metafield: {
          namespace: "global",
          key: "description_tag",
          value: HOMEPAGE_SEO.description,
          type: "single_line_text_field",
          owner_resource: "shop",
          owner_id: shopId,
        },
      });
      created.seoDescription = true;
      console.log(`    OK`);
    } catch (err) {
      if (err.status === 422) {
        console.log(`    422 — metafield may exist, trying to find and update...`);
        try {
          const list = await restRequest(
            "GET",
            `metafields.json?namespace=global&key=description_tag&owner_resource=shop`,
          );
          if (list.metafields && list.metafields.length > 0) {
            const existingId = list.metafields[0].id;
            await restRequest("PUT", `metafields/${existingId}.json`, {
              metafield: {
                id: existingId,
                value: HOMEPAGE_SEO.description,
                type: "single_line_text_field",
              },
            });
            created.seoDescription = true;
            console.log(`    OK  (updated existing metafield id=${existingId})`);
          } else {
            console.error(`    FAILED: metafield not found for update`);
          }
        } catch (e2) {
          console.error(`    FAILED on fallback: ${e2.message}`);
        }
      } else {
        console.error(`    FAILED: ${err.message}`);
      }
    }
  } else {
    console.log(`  SKIPPED: No shop info available.\n`);
  }
  console.log("");

  // ── Summary ─────────────────────────────────────────────────────────────
  console.log("═".repeat(60));
  console.log("                    BUILD SUMMARY");
  console.log("═".repeat(60));
  console.log("");
  console.log(`  Pages created/updated:     ${created.pages.length}/${PAGES.length}`);
  for (const p of created.pages) {
    console.log(`    - ${p.title}  (/pages/${p.handle})`);
  }
  console.log("");
  console.log(
    `  Blog:                      ${created.blog ? created.blog.title + " (handle=" + created.blog.handle + ")" : "FAILED"}`,
  );
  console.log(
    `  Articles created:          ${created.articles.length}/${ARTICLES.length}`,
  );
  for (const a of created.articles) {
    console.log(`    - ${a.title}`);
  }
  console.log("");
  console.log(
    `  Navigation menu:           ${created.menu ? "OK (handle=" + created.menu.handle + ")" : "FAILED"}`,
  );
  console.log(
    `  Homepage meta title:       ${created.seoTitle ? "OK" : "FAILED"}`,
  );
  console.log(
    `  Homepage meta description: ${created.seoDescription ? "OK" : "FAILED"}`,
  );
  console.log("");
  console.log("═".repeat(60));
  console.log("  Done. Visit the store to verify everything looks correct.");
  console.log("═".repeat(60));
}

main().catch((err) => {
  console.error("\nFATAL ERROR:", err.message || err);
  console.error(err.stack);
  process.exit(1);
});
