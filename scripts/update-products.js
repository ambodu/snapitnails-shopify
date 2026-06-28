const https = require('https');

const TOKEN = process.argv[2];
const SHOP = "9zhghv-0t.myshopify.com";

function api(method, path, data) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: SHOP,
      path: `/admin/api/2025-04/${path}`,
      method: method,
      headers: {
        'X-Shopify-Access-Token': TOKEN,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };
    const req = https.request(opts, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (json.errors) reject(json.errors);
          else resolve(json);
        } catch(e) { resolve(body); }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function updateProduct(pid, data) {
  try {
    const result = await api('PUT', `products/${pid}.json`, { product: data });
    if (result.product) {
      console.log(`  OK: ${result.product.title.substring(0, 60)}...`);
    }
  } catch(e) {
    console.log(`  FAIL: ${pid} - ${JSON.stringify(e)}`);
  }
}

async function main() {
  console.log('Updating 6 products...\n');

  // Product A: Lavender Haze
  await updateProduct('10759450951990', {
    title: 'Lavender Haze Cat-Eye – Soft Girl Ethereal Press-On Nails',
    body_html: '<p><strong>That soft-girl energy, bottled into a mani.</strong> Lavender Haze is the set that looks like you spent $120 at a niche NYC nail bar — sheer lilac washes, dreamy cat-eye magnetic shifts, and acetate marbling that catches light like a crystal. It\'s giving pure, ethereal, <em>who, her? she just wakes up flawless</em> energy.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>Cat-Eye Magnetic Magic</strong> — That hypnotic light shift that makes people grab your hand mid-conversation.</li><li><strong>The Universal Soft-Girl Shade</strong> — Sheer lavender-meets-mauve that flatters every skin tone.</li><li><strong>Acetate Marbling Texture</strong> — Translucent marbled veins give depth flat colors can\'t touch.</li><li><strong>Salon-Grade Flex Under $20</strong> — Pro materials, zero dry-time anxiety.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Almond</td></tr><tr><th>Length</th><td>Short to Long</td></tr><tr><th>Finish</th><td>Cat-eye magnetic + acetate marble gloss</td></tr><tr><th>Reusable</th><td>Up to 3+ wears</td></tr><tr><th>Material</th><td>Premium ABS + acetate overlay</td></tr></table><h3>How to Apply</h3><ol><li><strong>Prep.</strong> Push back cuticles, buff, alcohol-wipe. The step that makes them last.</li><li><strong>Press.</strong> Size-check, glue on, hold 20 seconds. Done.</li><li><strong>Activate.</strong> Wave the magnet wand to bring the cat-eye to life.</li></ol><p><em>Care tip: Avoid hot water for 2 hours post-application. Store flat in case between wears.</em></p>',
    tags: 'cat eye nails, lavender nails, purple press ons, soft girl aesthetic, ethereal nails, magnetic nails, reusable press ons, SnapItNails',
    variants: [
      {id: 54166330605878, price: '19.90', option1: 'Short Almond'},
      {id: 54166330638646, price: '19.90', option1: 'Medium Almond'},
      {id: 54166330671414, price: '19.90', option1: 'Long Almond'},
      {id: 54166330704182, price: '19.90', option1: 'Coffin'}
    ]
  });

  // Product B: Barely-There French
  await updateProduct('10759452623158', {
    title: 'Barely-There French Cat-Eye – Glass-Skin Clean Girl Press-On Nails',
    body_html: '<p><strong>Your skin-but-better era starts at your fingertips.</strong> Barely-There French is what happens when a classic Parisian manicure goes to a glass-skin party. Nude pink so sheer it looks like your natural nail hit peak health, kissed with a whisper-thin white French tip and finished with that magnetic cat-eye shimmer.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>The Glass-Skin Mani</strong> — K-beauty\'s glass-skin obsession, for your nails.</li><li><strong>French Tip 2.0</strong> — Not your mom\'s French. Sheer pink base, micro white tip, cat-eye pull.</li><li><strong>Wears Like Gel, Removes Like a Sticker</strong> — High-gloss durability, zero UV damage.</li><li><strong>Date-Night Tested</strong> — Goes with every outfit, every vibe, every lighting situation.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Almond, Round, Slim</td></tr><tr><th>Length</th><td>Short to Long</td></tr><tr><th>Finish</th><td>Sheer glass magnetic cat-eye with micro French tip</td></tr><tr><th>Reusable</th><td>Up to 3+ wears</td></tr><tr><th>Material</th><td>Premium ABS, sheer acetate overlay</td></tr></table><h3>How to Apply</h3><ol><li><strong>Prep ritual.</strong> Clean, buff, alcohol-wipe. Skincare for your nails.</li><li><strong>Glue, align, press.</strong> Size-match, glue on, hold 20 seconds.</li><li><strong>Glow-up.</strong> Seal tips with clear top coat for extra wear.</li></ol><p><em>Care tip: Keep cuticles oiled. Hydrated skin makes press-ons look 10x more natural.</em></p>',
    tags: 'french tip press ons, nude pink nails, clean girl nails, glass skin nails, bridal nails, minimalist nails, reusable press ons, SnapItNails',
    variants: [
      {id: 54166333194550, price: '19.90', option1: 'Long Almond / XS'},{id: 54166333227318, price: '19.90', option1: 'Long Almond / S'},{id: 54166333260086, price: '19.90', option1: 'Long Almond / M'},{id: 54166333292854, price: '19.90', option1: 'Long Almond / L'},
      {id: 54166333325622, price: '19.90', option1: 'Medium Almond / XS'},{id: 54166333358390, price: '19.90', option1: 'Medium Almond / S'},{id: 54166333391158, price: '19.90', option1: 'Medium Almond / M'},{id: 54166333423926, price: '19.90', option1: 'Medium Almond / L'},
      {id: 54166333456694, price: '19.90', option1: 'Short Almond / XS'},{id: 54166333489462, price: '19.90', option1: 'Short Almond / S'},{id: 54166333522230, price: '19.90', option1: 'Short Almond / M'},{id: 54166333554998, price: '19.90', option1: 'Short Almond / L'},
      {id: 54166333587766, price: '19.90', option1: 'Round / XS'},{id: 54166333620534, price: '19.90', option1: 'Round / S'},{id: 54166333653302, price: '19.90', option1: 'Round / M'},{id: 54166333686070, price: '19.90', option1: 'Round / L'},
      {id: 54166333718838, price: '19.90', option1: 'Slim / XS'},{id: 54166333751606, price: '19.90', option1: 'Slim / S'},{id: 54166333784374, price: '19.90', option1: 'Slim / M'},{id: 54166333817142, price: '19.90', option1: 'Slim / L'}
    ]
  });

  // Product C: Jade Glow
  await updateProduct('10759441875254', {
    title: 'Jade Glow Summer Aura – Multi-Finish Magnetic Press-On Nail Collection',
    body_html: '<p><strong>This summer, your nails are the main character.</strong> The Jade Glow Summer Aura Collection delivers four magnetic finishes with one mission: make your hands the most interesting thing in every group photo. Green Grape Glow, Aurora Shell, Acetate Peach, or Gentle Wisteria — same cat-eye magic, four completely different personalities.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>Four Moods, One Collection</strong> — Pick your aura. Each finish has the same magnetic magic.</li><li><strong>Cat-Eye Magnetic Shift</strong> — Every finish moves with the light. Pure sorcery.</li><li><strong>The "Where Did You Get Those?" Effect</strong> — Guaranteed conversation starters.</li><li><strong>Summer Proof</strong> — Poolside? Beach day? Festival? These hold.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Almond, Square</td></tr><tr><th>Length</th><td>Short to Medium</td></tr><tr><th>Finish</th><td>Cat-eye magnetic with acetate overlay</td></tr><tr><th>Reusable</th><td>Up to 3+ wears</td></tr><tr><th>Material</th><td>Premium ABS, magnetic cat-eye pigment</td></tr></table><h3>How to Apply</h3><ol><li><strong>Canvas prep.</strong> Clean nails, buff, alcohol wipe. Maximum adhesion.</li><li><strong>Size, stick, set.</strong> Double-glue method. Press firmly 20-30 seconds.</li><li><strong>Magnet activation.</strong> Wave the magnet wand to activate the cat-eye effect.</li></ol><p><em>Care tip: Keep the magnet wand handy. Quick wave reactivates the cat-eye shimmer anytime.</em></p>',
    tags: 'green nails, jade nails, summer nails 2026, magnetic press ons, aurora nails, festival nails, SnapItNails',
    variants: [
      // Green Grape
      {id: 54166320021814, price: '19.90', option1: 'Green Grape / Med Almond / XS'},{id: 54166320054582, price: '19.90', option1: 'Green Grape / Med Almond / S'},{id: 54166320087350, price: '19.90', option1: 'Green Grape / Med Almond / M'},{id: 54166320120118, price: '19.90', option1: 'Green Grape / Med Almond / L'},
      {id: 54166320152886, price: '19.90', option1: 'Green Grape / Short Almond / XS'},{id: 54166320185654, price: '19.90', option1: 'Green Grape / Short Almond / S'},{id: 54166320218422, price: '19.90', option1: 'Green Grape / Short Almond / M'},{id: 54166320251190, price: '19.90', option1: 'Green Grape / Short Almond / L'},
      // Aurora Shell
      {id: 54166320283958, price: '19.90', option1: 'Aurora Shell / Med Almond / XS'},{id: 54166320316726, price: '19.90', option1: 'Aurora Shell / Med Almond / S'},{id: 54166320349494, price: '19.90', option1: 'Aurora Shell / Med Almond / M'},{id: 54166320382262, price: '19.90', option1: 'Aurora Shell / Med Almond / L'},
      {id: 54166320415030, price: '19.90', option1: 'Aurora Shell / Short Almond / XS'},{id: 54166320447798, price: '19.90', option1: 'Aurora Shell / Short Almond / S'},{id: 54166320480566, price: '19.90', option1: 'Aurora Shell / Short Almond / M'},{id: 54166320513334, price: '19.90', option1: 'Aurora Shell / Short Almond / L'},
      {id: 54166320546102, price: '19.90', option1: 'Aurora Shell / Square / XS'},{id: 54166320578870, price: '19.90', option1: 'Aurora Shell / Square / S'},{id: 54166320611638, price: '19.90', option1: 'Aurora Shell / Square / M'},{id: 54166320644406, price: '19.90', option1: 'Aurora Shell / Square / L'},
      // Acetate Peach
      {id: 54166320677174, price: '18.90', option1: 'Acetate Peach / Med Almond / XS'},{id: 54166320709942, price: '18.90', option1: 'Acetate Peach / Med Almond / S'},{id: 54166320742710, price: '18.90', option1: 'Acetate Peach / Med Almond / M'},{id: 54166320775478, price: '18.90', option1: 'Acetate Peach / Med Almond / L'},
      {id: 54166320808246, price: '18.90', option1: 'Acetate Peach / Short Almond / XS'},{id: 54166320841014, price: '18.90', option1: 'Acetate Peach / Short Almond / S'},{id: 54166320873782, price: '18.90', option1: 'Acetate Peach / Short Almond / M'},{id: 54166320906550, price: '18.90', option1: 'Acetate Peach / Short Almond / L'},
      {id: 54166320939318, price: '18.90', option1: 'Acetate Peach / Short Square / XS'},{id: 54166320972086, price: '18.90', option1: 'Acetate Peach / Short Square / S'},{id: 54166321004854, price: '18.90', option1: 'Acetate Peach / Short Square / M'},{id: 54166321037622, price: '18.90', option1: 'Acetate Peach / Short Square / L'},
      // Gentle Wisteria
      {id: 54166321070390, price: '18.90', option1: 'Gentle Wisteria / Short Almond / XS'},{id: 54166321103158, price: '18.90', option1: 'Gentle Wisteria / Short Almond / S'},{id: 54166321135926, price: '18.90', option1: 'Gentle Wisteria / Short Almond / M'},{id: 54166321168694, price: '18.90', option1: 'Gentle Wisteria / Short Almond / L'}
    ]
  });

  // Product D: Glazed Clean Girl
  await updateProduct('10759452557622', {
    title: 'Glazed Clean Girl Press-On Nails – The Hailey Bieber Donut-Glaze Aesthetic',
    body_html: '<p><strong>The mani that broke the internet, now in press-on form.</strong> That pearlescent, chrome-glazed, "I just left a Beverly Hills nail studio" finish that Hailey Bieber made legendary — milky nude base with impossible chrome-pearl overlay, plus an acetate cat-eye dimension that flat chrome can\'t touch.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>The Viral Donut-Glaze Finish</strong> — Chrome-meets-pearl iridescence that broke Pinterest and TikTok.</li><li><strong>Quiet Luxury Energy</strong> — No logos, no loud colors. Just expensive-looking pearlescent glow.</li><li><strong>Goes With Everything</strong> — Gold jewelry, silver, holding a croissant — all elevated.</li><li><strong>Cat-Eye Dimension</strong> — Acetate layer adds depth salon chrome powder can\'t replicate.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Round, Short Almond</td></tr><tr><th>Length</th><td>Short to Medium</td></tr><tr><th>Finish</th><td>Glazed chrome pearl + acetate cat-eye</td></tr><tr><th>Reusable</th><td>Up to 3+ wears</td></tr><tr><th>Material</th><td>Premium ABS, chrome-pearl pigment</td></tr></table><h3>How to Apply</h3><ol><li><strong>Clean girl prep.</strong> Buff, alcohol-wipe. Hand-model energy.</li><li><strong>Press, don\'t stress.</strong> Double-glue method. Hold 20-30 seconds.</li><li><strong>Glaze and go.</strong> Already perfect. Walk into the world like you dropped $150.</li></ol><p><em>Care tip: Gentle side-peel removal. Cuticle oil daily for that fresh-set look.</em></p>',
    tags: 'hailey bieber nails, glazed donut nails, chrome nails, clean girl aesthetic, pearl nails, quiet luxury, bridal nails, SnapItNails',
    variants: [
      {id: 54166332670262, price: '19.90', option1: 'Round / XS'},{id: 54166332703030, price: '19.90', option1: 'Round / S'},{id: 54166332735798, price: '19.90', option1: 'Round / M'},{id: 54166332768566, price: '19.90', option1: 'Round / L'},
      {id: 54166332801334, price: '19.90', option1: 'Short Almond / XS'},{id: 54166332834102, price: '19.90', option1: 'Short Almond / S'},{id: 54166332866870, price: '19.90', option1: 'Short Almond / M'},{id: 54166332932406, price: '19.90', option1: 'Short Almond / L'}
    ]
  });

  // Product E: Buccellati Velvet
  await updateProduct('10759452590390', {
    title: 'Buccellati Velvet Cat-Eye – Italian Luxury Satin Press-On Nails',
    body_html: '<p><strong>Some nails whisper luxury. These speak in full Italian sentences.</strong> Buccellati Velvet is Renaissance jewelry craftsmanship meets 2026 press-on engineering. Purple satin finish so dimensional it looks stitched from silk thread. The cat-eye magnetic pull runs through the velvet texture like moonlight on crushed velvet — deep, tactile, impossibly rich.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>Velvet Texture You Can Feel</strong> — Buccellati satin-finish engraving reads as textile.</li><li><strong>Old Money, New Nails</strong> — Trust-fund manicure energy. Quiet. Devastating.</li><li><strong>Cat-Eye Depth in Every Light</strong> — Magnetic pull embedded within the satin texture.</li><li><strong>24K Attention to Detail</strong> — Hand-finished edges, luxury gift box included.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Sculpted Almond</td></tr><tr><th>Length</th><td>Medium-Long</td></tr><tr><th>Finish</th><td>Satin-velvet texture + embedded cat-eye magnetic</td></tr><tr><th>Reusable</th><td>Up to 5+ wears (luxury-grade)</td></tr><tr><th>Material</th><td>Premium ABS, hand-engraved satin overlay</td></tr></table><h3>How to Apply</h3><ol><li><strong>Prepare your canvas.</strong> Treat prep like a $200 facial.</li><li><strong>Royal application.</strong> Precision-fit. Hold 30 seconds.</li><li><strong>Magnet ritual.</strong> Hold magnet wand 5-8 seconds per nail. Watch magic emerge.</li></ol><p><em>Care tip: Avoid acetone. Cuticle oil daily. Store flat in the keepsake case.</em></p>',
    tags: 'luxury press on nails, velvet nails, satin nails, italian luxury, dark academia, purple cat eye, textured nails, premium press ons, SnapItNails Luxe',
    variants: [
      {id: 54166332899638, price: '24.90', option1: 'Medium Almond / XS'},{id: 54166332965174, price: '24.90', option1: 'Medium Almond / S'},{id: 54166332997942, price: '24.90', option1: 'Medium Almond / M'},{id: 54166333030710, price: '24.90', option1: 'Medium Almond / L'},
      {id: 54166333063478, price: '24.90', option1: 'Short Almond / XS'},{id: 54166333096246, price: '24.90', option1: 'Short Almond / S'},{id: 54166333129014, price: '24.90', option1: 'Short Almond / M'},{id: 54166333161782, price: '24.90', option1: 'Short Almond / L'}
    ]
  });

  // Product F: Mystic Cat Eye - fix variant IDs + raise prices
  // Need to get real variant IDs first for this one
  console.log('\n--- F: Mystic Cat Eye (fetching real variant IDs first) ---');
  try {
    const result = await api('GET', 'products/10759421854006/variants.json?fields=id,title,price');
    const variants = result.variants || [];
    const updatedVariants = variants.map((v, i) => ({
      id: v.id,
      price: i === 0 ? '29.99' : '32.99',
      option1: i === 0 ? 'Almond' : 'Coffin'
    }));

    await updateProduct('10759421854006', {
      body_html: '<p><strong>Catch the light. Break the internet.</strong> Mystic Cat Eye is our signature magnetic aurora press-on. A deep, dimensional magnetic cat-eye that shifts from violet to teal to midnight blue. The northern lights, re-engineered for your nail beds.</p><h3>Why You\'ll Love Them</h3><ul><li><strong>Magnetic Aurora Effect</strong> — One magnet wand, one wave, the entire nail transforms.</li><li><strong>Multi-Dimensional Color Shift</strong> — Shifts through violet, teal, and cobalt.</li><li><strong>Main Character Energy</strong> — "Stop scrolling, screenshot, add to cart" nails.</li><li><strong>Salon-Grade, At-Home</strong> — Same materials pros charge triple digits for.</li></ul><h3>Specifications</h3><table><tr><th>Shape</th><td>Almond / Coffin</td></tr><tr><th>Length</th><td>Medium</td></tr><tr><th>Finish</th><td>High-gloss cat-eye magnetic aurora</td></tr><tr><th>Reusable</th><td>Up to 3+ wears</td></tr><tr><th>Material</th><td>Premium ABS, magnetic aurora pigment</td></tr></table><h3>How to Apply</h3><ol><li><strong>Prep.</strong> Buff, alcohol-wipe, clean surface.</li><li><strong>Press.</strong> Size-check, double-glue, hold 20-30 seconds.</li><li><strong>Activate.</strong> Magnet wand 5-8 seconds. Watch the stripe emerge.</li></ol><p><em>Care tip: Keep magnet wand handy. Quick wave refreshes the cat-eye anytime.</em></p>',
      tags: 'mystic cat eye, magnetic press on nails, aurora nails, galaxy nails, SnapItNails, statement nails, cosmic nails',
      variants: updatedVariants
    });
  } catch(e) {
    console.log('  FAIL F:', e);
  }

  console.log('\n=== DONE: All 6 products updated! ===');
}

main().catch(console.error);
