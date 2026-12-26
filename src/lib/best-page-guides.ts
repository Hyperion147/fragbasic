import type { BestPageDataInput, BestPagePickInput, BestPageProductType } from "@/schemas/best-page";

export type BestPageFaq = { q: string; a: string };

export type EditorialBestPage = BestPageDataInput & {
  productType: BestPageProductType;
  seoTitle: string;
  seoDescription: string;
  faqs: BestPageFaq[];
  createdAt: string;
  updatedAt: string;
};

const EDITORIAL_DATE = "2026-12-26T00:00:00.000Z";

function pick(
  slug: string,
  label: string,
  reason: string,
  bestFor: string,
): BestPagePickInput {
  return { slug, label, reason, bestFor };
}

/**
 * Code-defined best guides that ship with the app. A published CMS row with the
 * same slug still wins, so editors can override copy without a code change.
 * CS2 already exists in production; the fallback keeps isolated/empty databases
 * from dropping a route the rest of the site already links to.
 */
export const EDITORIAL_BEST_PAGES: EditorialBestPage[] = [
  {
    slug: "cs2-mousepads",
    productType: "mousepad",
    title: "Best CS2 Mousepads",
    seoTitle: "Best CS2 Mousepads 2026: 4 Control and Stop Picks",
    seoDescription:
      "Best CS2 mousepads for 2026: 4 control and balanced pads ranked for stopping power, spray control, and micro-adjustments from the FragBasic catalog.",
    eyebrow: "Spray, stop, reset",
    description:
      "A curated guide to CS2 mousepads for counter-strafing, spray control, angle discipline, and stable cloth-pad performance.",
    badge: "CS2",
    hero: "CS2 asks for a slightly different kind of discipline. The pad has to help with the first bullet, survive the spray, then reset fast enough for the next duel. Too slow feels heavy. Too fast can make every counter-strafe correction nervous.",
    thesis:
      "Pick CS2 pads that combine control with usable glide, especially if you play low to medium sensitivity and need room for spray control.",
    story: [
      "CS2 rewards a pad that can stop a spray without turning every reset into a shove. Control and balanced-control cloth remain the usual starting point.",
      "Stopping power matters for the first bullet and the spray transfer. Micro-adjustments matter when the last correction is smaller than the crosshair.",
    ],
    rules: [
      "Prefer control or balanced-control cloth unless your tracking already feels trapped.",
      "Check stopping power and micro-adjustments before chasing a faster hybrid.",
      "Use humidity handling as a tie-breaker for long sessions.",
    ],
    pickSlugs: [
      pick(
        "zowie-g-sr-iii",
        "CS classic rebuilt",
        "A control profile that fits counter-strafe aim and angle discipline without feeling as dated as older slow cloth.",
        "CS players who want a familiar competitive baseline.",
      ),
      pick(
        "lgg-saturn-pro-soft",
        "Modern control",
        "Strong control, comfortable glide, and a premium base make it a dependable CS2 all-rounder.",
        "Riflers who want stop feel without a heavy pad.",
      ),
      pick(
        "zowie-g-sr-se-gris",
        "Balanced rifle pad",
        "A balanced-control Zowie option that keeps tac-FPS stopping power while feeling smoother and freer than the heavier control pads.",
        "CS2 players who spray, transfer, and still want a pad that respects first-bullet aim.",
      ),
      pick(
        "steelseries-qck-performance-control",
        "Mainstream control",
        "High control in a familiar SteelSeries shape for players who want an accessible control-first option.",
        "Players upgrading from basic QcK-style cloth.",
      ),
    ],
    keywords: [
      "best mousepad for cs2",
      "best cs2 mousepads",
      "cs2 mousepad",
      "cs2 control mousepad",
      "best mouse pad for cs2",
    ],
    faqs: [
      {
        q: "What is the best mousepad for CS2?",
        a: "CS2 usually wants a control or balanced-control cloth pad with enough stopping power to hold a spray and enough glide to reset. Zowie G-SR III is the current FragBasic default for that mix.",
      },
      {
        q: "Should I pick control or speed for CS2?",
        a: "Pick control if you hold angles and spray; pick balanced-control if you transfer and reset more than you lock in. Speed pads make sense only if your stopping already feels late.",
      },
      {
        q: "Do micro-adjustments matter on a CS2 pad?",
        a: "Yes. After the spray stops, the next correction is often tiny. Pads that feel muddy on small movements make those resets harder even when stopping power looks strong on paper.",
      },
      {
        q: "How were these CS2 picks chosen?",
        a: "Picks come from the tracked FragBasic pad catalog and are ranked for CS2 stopping, spray control, and usable glide, not brand hype.",
      },
    ],
    createdAt: EDITORIAL_DATE,
    updatedAt: EDITORIAL_DATE,
  },
  {
    slug: "mouse-skates",
    productType: "mouse-skate",
    title: "Best Mouse Skates",
    seoTitle: "Best Mouse Skates 2026: 8 Picks for Cloth and Glass",
    seoDescription:
      "Best mouse skates for 2026: 8 catalog picks ranked for cloth vs glass pads, control vs speed, and dot vs full-size feet for competitive FPS play.",
    eyebrow: "Match the skate to the pad",
    description:
      "A curated guide to mouse skates for cloth and glass pads, covering control vs speed and dot vs full-size feet.",
    badge: "Mouse skates",
    hero: "The best mouse skate is the one that matches the pad under it. Cloth rewards familiar PTFE feet. Glass punishes soft PTFE and glass-on-glass pairings. Dots let you tune contact area; full-size feet stay simpler to install.",
    thesis:
      "Start with pad surface, then choose control or speed, then decide whether you want mouse-specific feet or universal dots.",
    story: [
      "On cloth, Corepad Skatez Pro is the safe full-size upgrade, ESPTiger ICE V2 and Jade Speed Dots chase speed, and Corepad CTRL or Obsidian Control Dots add braking.",
      "On glass, skip skates listed as avoid. Obsidian Pro Air Dots and Ghostglides Cyclone Dots are the catalog's glass-ready control and balanced options. Pulsar Superglide 2 is a cloth speed experiment, not a glasspad skate.",
    ],
    rules: [
      "Never put glass skates on a glass pad.",
      "Treat PTFE speed skates as cloth or hybrid picks unless the catalog lists glass as usable.",
      "Use dots when you want to tune contact area; use mouse-specific feet when you want a simpler swap.",
    ],
    pickSlugs: [
      pick(
        "corepad-skatez-pro",
        "Cloth default",
        "The dependable full-size PTFE all-rounder: faster and smoother than stock, usually more controlled than Tiger ICE.",
        "Cloth-pad players who want a safe aftermarket upgrade without losing all control.",
      ),
      pick(
        "esptiger-ice-v2",
        "Cloth speed",
        "A popular fast full-size PTFE skate: smooth and quick on cloth, but not the controlled choice and listed as avoid on glass.",
        "Cloth or hybrid players who want a mainstream speed upgrade.",
      ),
      pick(
        "xraypad-jade-speed-dots",
        "Speed dots",
        "The quickest Xraypad skate family: very low start friction on cloth, with less built-in stopping than Obsidian and glass listed as avoid.",
        "Cloth-pad players who want fast universal dots for tracking and flicks.",
      ),
      pick(
        "corepad-skatez-ctrl",
        "Cloth control",
        "A controlled full-size Corepad option: less lively than Skatez Pro, useful when the pad already feels fast.",
        "Tactical FPS players who want more braking without changing mousepads.",
      ),
      pick(
        "xraypad-obsidian-dots",
        "Control dots",
        "Hardened PTFE control dots: slower than Jade, stronger stopping, excellent on cloth, and listed as good on glass.",
        "Tac-FPS players who want more braking than Jade, including some glass setups.",
      ),
      pick(
        "ghostglides-cyclone-dots",
        "Glass balanced",
        "Hardened PTFE dots listed as excellent on glass: balanced, quiet, and less wild than pure speed dots.",
        "Glasspad users who want quiet, durable dots they can tune by count.",
      ),
      pick(
        "xraypad-obsidian-pro-air-dots",
        "Glass control",
        "UHMWPE dots listed as excellent on glass: the slow, quiet, durability-first end of the Xraypad stack.",
        "Glasspad users who want maximum control rather than speed.",
      ),
      pick(
        "pulsar-superglide-2",
        "Cloth glass feet",
        "Textured glass skates that are very smooth on compatible cloth, but listed as avoid on glasspads.",
        "Cloth-pad players chasing high speed who do not use a glasspad.",
      ),
    ],
    keywords: [
      "best mouse skates",
      "best mouse skates for cloth pad",
      "best mouse skates for glass pad",
      "best dot skates",
      "best control mouse skates",
      "fastest mouse skates",
    ],
    faqs: [
      {
        q: "What are the best mouse skates?",
        a: "There is no single best skate. Match the skate to the pad: Corepad Skatez Pro is the safe cloth default, Jade or ICE chase speed on cloth, and Obsidian Pro Air or Ghostglides Cyclone are the glass-ready catalog picks.",
      },
      {
        q: "What are the best mouse skates for a cloth pad?",
        a: "On cloth, full-size PTFE feet such as Corepad Skatez Pro or ESPTiger ICE V2 are the simple upgrade. Jade Speed Dots are the fast universal-dot option. Avoid treating glass skates as a default cloth pick unless you specifically want that pairing.",
      },
      {
        q: "What are the best mouse skates for a glass pad?",
        a: "Use skates the catalog lists as good or excellent on glass, such as Xraypad Obsidian Pro Air Dots or Ghostglides Cyclone Dots. Soft PTFE speed skates and glass skates are listed as avoid on glass.",
      },
      {
        q: "Are dot skates better than full-size skates?",
        a: "Dots let you tune contact area and replace individual feet. Full-size mouse-specific skates are simpler to install and more consistent. Neither is automatically better; the pad surface and desired speed matter more.",
      },
    ],
    createdAt: EDITORIAL_DATE,
    updatedAt: EDITORIAL_DATE,
  },
  {
    slug: "gaming-iems",
    productType: "iem",
    title: "Best Gaming IEMs",
    seoTitle: "Best Gaming IEMs for FPS 2026: 5 Imaging Picks Ranked",
    seoDescription:
      "Best gaming IEMs for FPS in 2026: 5 catalog picks ranked by imaging, soundstage, and FragBasic FPS scores, including India-priced catalog models.",
    eyebrow: "Footsteps, direction, fit",
    description:
      "A curated guide to FPS gaming IEMs ranked by imaging, clarity, soundstage, and FragBasic FPS scores.",
    badge: "Gaming IEMs",
    hero: "FPS IEMs earn their keep on imaging and a stable seal, not on bass quantity. The strongest catalog picks make footsteps and direction changes easy to place, then stay comfortable enough that the seal does not collapse mid-match.",
    thesis:
      "Rank FPS IEMs by imaging and clarity first, then check soundstage, comfort, and whether the India price still makes sense for the jump in score.",
    story: [
      "7Hz Salnotes Zero remains the imaging standout in the catalog. SuperMix 4 is the premium staging pick. EW200 is the brighter detail option. Odyssey 2 and Zero:Red cover warmer tunings that still hold FPS scores.",
      "Newly added India-priced IEMs sit in the budget guide when they land under ₹5,000. This page stays focused on the strongest FPS scores in the tracked catalog.",
    ],
    rules: [
      "Prefer imaging and a secure fit over extra bass.",
      "Treat soundstage as a directional cue, not a music-only spec.",
      "Check the product page for India price and stock before buying.",
    ],
    pickSlugs: [
      pick(
        "7hz-salnotes-zero",
        "Imaging default",
        "Neutral-bright single DD with FPS 9.2 and imaging 9.5. The catalog's strongest budget imaging pick, with average soundstage and light bass.",
        "Competitive FPS players who want the cleanest directional cues in the catalog.",
      ),
      pick(
        "simgot-supermix-4",
        "Soundstage premium",
        "Harman-style quadbrid with FPS 9.0, imaging 9.2, and a wide soundstage. Premium India pricing, thinner mids.",
        "Players who want top-tier imaging and staging and can spend well above budget IEMs.",
      ),
      pick(
        "simgot-ew200",
        "Bright detail",
        "Neutral-bright single DD with FPS 8.9, imaging 9.0, and clarity 9.1. Strong positional energy if you can tolerate brighter treble.",
        "Players who want energetic cues and can live with a sharper presentation.",
      ),
      pick(
        "ziigaat-odyssey-2",
        "Warm hybrid",
        "Warm-neutral hybrid with FPS 8.8 and imaging 8.7, plus a natural midrange and aluminum shells.",
        "Players who want clean imaging without a lean, fatiguing tune.",
      ),
      pick(
        "truthear-zero-red",
        "Warm all-rounder",
        "Warm-neutral dual DD with FPS 8.7 and imaging 8.7. Smoother and bassier than Zero, with a larger shell.",
        "Players who want one IEM for competitive FPS and daily music.",
      ),
    ],
    keywords: [
      "best gaming iems",
      "best iem for fps",
      "best iem for fps gaming",
      "gaming iem",
      "fps iem",
      "best iem for footsteps",
    ],
    faqs: [
      {
        q: "What is the best gaming IEM for FPS?",
        a: "In the current FragBasic catalog, 7Hz Salnotes Zero leads on FPS and imaging scores. SuperMix 4 is the premium pick when soundstage matters more than price.",
      },
      {
        q: "Do soundstage and imaging both matter for FPS?",
        a: "Imaging places a cue left, right, or behind you. Soundstage is how wide and deep that space feels. FPS play needs imaging first; a larger stage helps only if the seal and channel match stay stable.",
      },
      {
        q: "Are IEMs better than a gaming headset for FPS?",
        a: "IEMs often win on imaging, isolation, and long-session comfort. Headsets can offer a wider stage, an integrated mic, and simpler controls. Fit still decides whether either option works.",
      },
      {
        q: "How were these gaming IEM picks chosen?",
        a: "Picks come from published FragBasic IEM reviews and are ranked by FPS score, imaging, and directional usefulness, not by brand hype.",
      },
    ],
    createdAt: EDITORIAL_DATE,
    updatedAt: EDITORIAL_DATE,
  },
  {
    slug: "budget-iems-india",
    productType: "iem",
    title: "Best Budget IEMs in India",
    seoTitle: "Best Budget IEMs India 2026: 6 Picks Under ₹5,000",
    seoDescription:
      "Best budget IEMs in India under ₹5,000 for 2026: 6 catalog picks ranked with verified specialty-store median INR prices and FragBasic FPS scores.",
    eyebrow: "Under ₹5,000 in India",
    description:
      "A curated guide to budget IEMs in India from ₹1,000 to ₹5,000, using verified specialty-store median prices.",
    badge: "Budget IEMs India",
    hero: "Indian budget IEM shopping is a price-and-stock problem as much as a tuning problem. This shortlist stays inside ₹1,000–₹5,000 using the verified specialty-store median already tracked in FragBasic, then ranks the survivors by FPS usefulness.",
    thesis:
      "Stay under ₹5,000 with a verified India price, then pick imaging and FPS score over extra bass. Recheck the seller before you order.",
    story: [
      "7Hz Salnotes Zero is still the FPS default under ₹2,000. Gate and Chu II cover the ₹2,000–₹3,000 band. Position, Klean, and Digital Rumba sit closer to ₹4,000–₹4,500.",
      "Simgot EW200 and Truthear Zero:Red currently resolve above ₹5,000 on the specialty-store median, so they stay on the gaming IEM guide instead of this budget list.",
    ],
    rules: [
      "Only include IEMs whose verified India price is at least ₹1,000 and under ₹5,000.",
      "Prefer specialty-store median pricing over a single marketplace listing.",
      "Drop a pick if the live catalog price moves out of band.",
    ],
    pickSlugs: [
      pick(
        "7hz-salnotes-zero",
        "Best FPS under ₹2,000",
        "FPS 9.2 and imaging 9.5 with a verified India listing at ₹1,879. Lean bass, average soundstage, unmatched catalog imaging for the price.",
        "Indian FPS buyers who want the strongest directional cues under ₹2,000.",
      ),
      pick(
        "ziigaat-x-vivir-digital-rumba",
        "Warm FPS under ₹5,000",
        "FPS 8.3 with a specialty-store median of ₹4,500. Fun V-shaped bass that still holds imaging, better for Apex than lean tac-FPS.",
        "Buyers who want a warmer budget set and still care about FPS scores.",
      ),
      pick(
        "kefine-klean",
        "Imaging step-up",
        "FPS 8.2 and imaging 8.3 with a specialty-store median of ₹4,060. Warm-neutral metal shell with two tuning nozzles.",
        "Players who want above-average imaging without leaving the ₹5,000 band.",
      ),
      pick(
        "moondrop-position",
        "Gaming USB-C kit",
        "Neutral gaming IEM with FPS 8.2 and imaging 8.3. The Audio Store listed ₹3,990, with a USB-C DSP card and mic.",
        "Indian buyers who want a purpose-built gaming IEM with a mic and USB-C DSP.",
      ),
      pick(
        "truthear-gate",
        "Light-bass footsteps",
        "Neutral-bright FPS 8.0 with a specialty-store median of ₹2,520. Light bass and solid separation; upper mids can be strident.",
        "Budget FPS players who want a clean, light-bass set around ₹2,500.",
      ),
      pick(
        "moondrop-chu-ii",
        "Comfort daily driver",
        "Warm-neutral FPS 7.8 with a specialty-store median of ₹2,499. Tiny, comfortable shells; less cue-forward than Zero.",
        "Buyers who want comfort and music as much as competitive FPS.",
      ),
    ],
    keywords: [
      "best budget iem india",
      "best iem under 5000",
      "iem under 5000 india",
      "budget iem india",
      "best iem under 2000",
      "best iem for gaming india",
    ],
    faqs: [
      {
        q: "What is the best budget IEM in India under ₹5,000?",
        a: "For competitive FPS, 7Hz Salnotes Zero is the FragBasic default while its verified India price stays under ₹2,000. Klean, Position, and Digital Rumba are the stronger step-ups still inside ₹5,000.",
      },
      {
        q: "How are India prices chosen for this list?",
        a: "Prices come from FragBasic's verified specialty-store median INR layer, checked on the catalog pricing date. Marketplace listings are used only when no specialty listing exists. Recheck the seller before ordering.",
      },
      {
        q: "Why isn't Simgot EW200 on this budget list?",
        a: "EW200 is a strong FPS IEM, but its current specialty-store median is above ₹5,000, so it belongs on the gaming IEM guide rather than this India budget shortlist.",
      },
      {
        q: "Should I buy an IEM between ₹1,000 and ₹2,000 for FPS?",
        a: "Yes if imaging is the goal. Salnotes Zero is the catalog standout in that band. Cheaper V-shaped sets can work, but they usually give up some positional precision.",
      },
    ],
    createdAt: EDITORIAL_DATE,
    updatedAt: EDITORIAL_DATE,
  },
];

export const EDITORIAL_BEST_PAGE_SLUGS = EDITORIAL_BEST_PAGES.map((page) => page.slug);

export function getEditorialBestPage(slug: string) {
  return EDITORIAL_BEST_PAGES.find((page) => page.slug === slug) ?? null;
}

export function getBestPageProductType(
  page: { productType?: BestPageProductType | null },
): BestPageProductType {
  return page.productType ?? "mousepad";
}
