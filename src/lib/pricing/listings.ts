// Product-page observations. Keep the model, variant and market together when updating.
export const checkedOn = "2026-12-25";
export type Market = "IN" | "US" | "AU" | "Global";
export type ProductKey = `${"iem" | "pad" | "skate"}/${string}`;
type Listing = [market: Market, store: string, amount: number, url: string, variant: string, inStock: boolean | null];

export const listings: Partial<Record<ProductKey, Listing[]>> = {
  "iem/7hz-salnotes-zero": [
    ["IN", "Concept Kart", 1879, "https://conceptkart.com/products/7hz-salnotes-zero-wired-iem", "3.5mm No Mic", true],
    ["IN", "Headphone Zone", 1879, "https://www.headphonezone.in/products/7hz-salnotes-zero", "3.5mm Without Mic", false],
    ["Global", "Linsoul", 17.84, "https://www.linsoul.com/products/7hz-salnotes-zero", "Black / No MIC (3.5mm)", true],
  ],
  "iem/dunu-titan-x": [
    ["IN", "Headphone Zone", 3599, "https://www.headphonezone.in/products/dunu-titan-x", "3.5mm", true],
    ["Global", "HiFiGo", 32.99, "https://hifigo.com/products/dunu-titan-x", "Titan X Gray 3.5mm", true],
  ],
  "iem/kz-edx-pro-2": [
    ["IN", "Concept Kart", 1190, "https://conceptkart.com/products/kz-edx-pro-2-super-linear-10mm-dynamic-driver-iem", "3.5mm No Mic", true],
    ["IN", "The Audio Store", 1310, "https://www.theaudiostore.in/products/kz-edx-pro-2-iem-with-mic", "3.5mm With Mic", true],
  ],
  "iem/moondrop-chu-ii": [
    ["IN", "Concept Kart", 2499, "https://conceptkart.com/products/moondrop-chu-ii-2-iem", "", true],
    ["IN", "Headphone Zone", 2499, "https://www.headphonezone.in/products/moondrop-chu-ii", "", false],
    ["IN", "The Audio Store", 2499, "https://www.theaudiostore.in/products/moondrop-chu-ii-iem-1", "Without Mic", true],
    ["Global", "Linsoul", 22.99, "https://www.linsoul.com/products/moondrop-chu-ii", "", true],
  ],
  "iem/simgot-ew200": [
    ["IN", "Headphone Zone", 4690, "https://www.headphonezone.in/products/simgot-ew200", "3.5mm Without Mic", true],
    ["IN", "Concept Kart", 5540, "https://conceptkart.com/products/simgot-ew200-iem", "3.5mm Without mic", true],
    ["IN", "The Audio Store", 5540, "https://www.theaudiostore.in/products/simgot-ew200-iem", "3.5mm", false],
    ["Global", "Linsoul", 38.25, "https://www.linsoul.com/products/simgot-ew200", "SIMGOT EW200", true],
    ["AU", "AusModShop", 68.95, "https://ausmodshop.com/products/simgot-ew200-in-ear-headphone-iem", "", true],
  ],
  "iem/tangzu-waner-sg": [
    ["IN", "Concept Kart", 1690, "https://conceptkart.com/products/tangzu-waner-s-g-wired-iem", "No Mic", false],
    ["IN", "Headphone Zone", 1999, "https://www.headphonezone.in/products/tangzu-waner-s-g", "With Mic", false],
    ["Global", "Linsoul", 19, "https://www.linsoul.com/products/tangzu-waner-s-g", "Black / No Mic", true],
  ],
  "iem/tangzu-waner-sg-2": [
    ["IN", "Headphone Zone", 2199, "https://www.headphonezone.in/products/tangzu-waner-s-g-2", "4.4mm Without Mic", true],
    ["IN", "Concept Kart", 1890, "https://conceptkart.com/products/tangzu-waner-s-g-2-iem", "3.5mm Without mic", false],
    ["Global", "Tangzu", 18, "https://tangzu.net/products/pre-ordertangzu-waner-sg-2", "WHITE-3.5MM", true],
  ],
  "iem/tangzu-waner-sg-2-jade-dragon": [
    ["IN", "Headphone Zone", 2399, "https://www.headphonezone.in/products/tangzu-waner-s-g-2", "Jade Dragon 3.5mm With Mic", true],
    ["Global", "Tangzu", 20.7, "https://tangzu.net/products/tangzu-waner-sg-2-jade-dragon-edition-10mm-pet-single-dynamic-in-ear-earphones", "Green-3.5mm", true],
  ],
  "iem/tangzu-waner-sg-2-red-lion": [
    ["IN", "Headphone Zone", 2499, "https://www.headphonezone.in/products/tangzu-waner-s-g-2-red-lion-edition", "3.5mm With Mic", true],
    ["Global", "Tangzu", 23, "https://tangzu.net/products/tangzu-waner-sg-2-red-lion-edition-10mm-pet-single-dynamic-in-ear-earphones", "Red 3.5MM", true],
  ],
  "iem/truthear-zero-red": [
    ["IN", "Headphone Zone", 5999, "https://www.headphonezone.in/products/truthear-x-crinacle-zero-red", "", false],
    ["IN", "Concept Kart", 4990, "https://conceptkart.com/products/truthear-x-crinacle-zero-iem-red", "", false],
    ["US", "Headphones.com", 54.99, "https://headphones.com/products/truthear-x-crinacle-zero-red-in-ear-headphones", "", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/truthear-x-crinacle-zero-red-dual-dynamic-drivers-in-ear-headphone-iem", "", true],
  ],
  "iem/kefine-delci-ae": [
    ["IN", "Concept Kart", 7920, "https://conceptkart.com/products/kefine-x-angel-ears-delci-ae", "3.5mm", true],
    ["IN", "The Audio Store", 7920, "https://www.theaudiostore.in/products/kefine-delci-ae-iem", "3.5mm", true],
    ["Global", "KEFINE", 89.99, "https://www.kefineelec.com/collections/all", "Delci AE", true],
  ],
  "iem/truthear-hexa": [
    ["IN", "The Audio Store", 8990, "https://www.theaudiostore.in/products/truthear-hexa-triple-driver-iem", "", true],
    ["IN", "Concept Kart", 9210, "https://conceptkart.com/products/truthear-hexa-hybrid-drivers-iem", "", true],
    ["IN", "Headphone Zone", 8999, "https://www.headphonezone.in/products/truthear-hexa", "", false],
    ["Global", "TRUTHEAR", 89.99, "https://truthear.com/products/hexa", "", true],
  ],
  "iem/simgot-supermix-4": [
    ["IN", "Concept Kart", 17490, "https://conceptkart.com/products/simgot-supermix-4-hybrid-iem", "", true],
    ["IN", "The Audio Store", 17490, "https://www.theaudiostore.in/products/simgot-supermix-4-iem", "", true],
    ["IN", "Headphone Zone", 17499, "https://www.headphonezone.in/products/simgot-supermix-4", "", true],
    ["Global", "Linsoul", 144.49, "https://www.linsoul.com/products/simgot-supermix-4", "", true],
  ],
  "iem/kefine-klean": [
    ["IN", "The Audio Store", 3990, "https://www.theaudiostore.in/products/kefine-klean-iem", "3.5mm", true],
    ["IN", "Headphone Zone", 3999, "https://www.headphonezone.in/products/kefine-klean", "3.5mm Without Mic", false],
    ["IN", "Concept Kart", 4130, "https://conceptkart.com/products/kefine-klean-dynamic-driver-iem", "No Mic 3.5mm", true],
    ["Global", "Linsoul", 56.99, "https://www.linsoul.com/products/kefine-klean", "Black / 3.5MM no Mic", true],
  ],
  "iem/simgot-eg280": [
    ["IN", "Concept Kart", 7790, "https://conceptkart.com/products/simgot-eg280-1-dd-1-planar-iem", "", true],
    ["IN", "The Audio Store", 7790, "https://www.theaudiostore.in/products/simgot-eg280-iem", "", true],
    ["IN", "Headphone Zone", 7790, "https://www.headphonezone.in/products/simgot-eg280", "", false],
    ["Global", "Linsoul", 67.99, "https://www.linsoul.com/products/simgot-eg280", "", true],
  ],
  "iem/moondrop-rays": [
    ["IN", "Concept Kart", 9290, "https://conceptkart.com/products/moondrop-rays-hybrid-gaming-in-ear-monitor", "", true],
    ["IN", "Headphone Zone", 9299, "https://www.headphonezone.in/products/moondrop-rays", "", true],
    ["Global", "Linsoul", 99.99, "https://www.linsoul.com/products/moondrop-rays", "", true],
  ],
  "iem/letshuoer-s08": [
    ["IN", "Concept Kart", 11759, "https://conceptkart.com/products/letshuoer-s08-4th-gen-iem", "Silver", true],
    ["IN", "The Audio Store", 12140, "https://www.theaudiostore.in/products/letshuoer-s08-planar-driver-iem", "Silver", true],
    ["Global", "Linsoul", 99, "https://www.linsoul.com/products/letshuoer-s08", "Silver", true],
  ],
  "iem/simgot-em6l": [
    ["IN", "Concept Kart", 14290, "https://conceptkart.com/products/simgot-em6l-iem", "", true],
    ["IN", "Headphone Zone", 14299, "https://www.headphonezone.in/products/simgot-em6l", "", false],
    ["Global", "Linsoul", 106.24, "https://www.linsoul.com/products/simgot-em6l", "", true],
  ],
  "iem/simgot-supermix-5": [
    ["IN", "Headphone Zone", 20999, "https://www.headphonezone.in/products/simgot-supermix-5", "", true],
    ["IN", "Concept Kart", 22990, "https://conceptkart.com/products/simgot-supermix-5-1bc-1dd-2ba-1mp-quadbrid-in-ear-monitor", "", true],
    ["IN", "The Audio Store", 22990, "https://www.theaudiostore.in/products/simgot-supermix-5-quadbrid-iem", "", true],
    ["Global", "Linsoul", 186.99, "https://www.linsoul.com/products/simgot-supermix-5", "", true],
  ],
  "iem/ziigaat-odyssey-2": [
    ["IN", "Headphone Zone", 24999, "https://www.headphonezone.in/products/ziigaat-x-hangout-audio-odyssey-2", "", true],
    ["Global", "Linsoul", 211.65, "https://www.linsoul.com/products/ziigaat-x-hangout-audio-odyssey-2", "", true],
  ],
  "iem/gk-kunten": [
    ["IN", "Concept Kart", 1129, "https://conceptkart.com/products/gk-kunten-10mm-super-linear-dd-driver-iem", "3.5mm With Mic", true],
    ["IN", "The Audio Store", 1129, "https://www.theaudiostore.in/products/gk-kunten-iem-with-mic", "3.5mm", true],
    ["Global", "GK AudioLab", 12.9, "https://gkaudiolab.com/products/gk-kunten/", "", null],
  ],
  "iem/cca-phoenix": [
    ["IN", "Concept Kart", 2030, "https://conceptkart.com/products/cca-phoenix-dual-magnet-dynamic-driver-iem", "Silver 3.5mm Without mic", true],
    ["IN", "The Audio Store", 2178, "https://www.theaudiostore.in/products/cca-phoenix-iem", "Silver 3.5mm With Microphone", true],
    ["Global", "Linsoul", 28.9, "https://www.linsoul.com/products/cca-phoenix", "Silver / 3.5mm STD", true],
  ],
  "iem/tanchjim-bunny": [
    ["IN", "Concept Kart", 2310, "https://conceptkart.com/products/tanchjim-bunny-dual-chamber-dynamic-driver-iem", "3.5mm", true],
    ["IN", "The Audio Store", 2310, "https://www.theaudiostore.in/products/tanchjim-bunny-iem-with-mic-3-5mm", "", true],
    ["Global", "Amazon", 22.99, "https://www.amazon.com/dp/B0HVZD6MRT", "3.5mm", true],
  ],
  "iem/truthear-gate": [
    ["IN", "Concept Kart", 2520, "https://conceptkart.com/products/truthear-gate-iem", "", true],
    ["IN", "The Audio Store", 2520, "https://www.theaudiostore.in/products/truthear-gate-iem-with-mic", "", true],
    ["IN", "Headphone Zone", 1999, "https://www.headphonezone.in/products/truthear-gate", "Without Mic", false],
    ["Global", "TRUTHEAR", 21.99, "https://truthear.com/products/gate", "", null],
  ],
  "iem/tripowin-x-0dibi-vivace": [
    ["IN", "Concept Kart", 3390, "https://conceptkart.com/products/tripowin-x-0dibi-vivace-iem", "", true],
    ["Global", "Linsoul", 25.42, "https://www.linsoul.com/products/tripowin-x-0dibi-vivace", "", true],
  ],
  "iem/moondrop-position": [
    ["IN", "The Audio Store", 3990, "https://www.theaudiostore.in/products/moondrop-position-professional-gaming-iem", "Black", true],
    ["IN", "Headphone Zone", 3999, "https://www.headphonezone.in/products/moondrop-position", "Black", false],
    ["Global", "Linsoul", 34.99, "https://www.linsoul.com/products/moondrop-position", "Black", true],
  ],
  "iem/ziigaat-x-vivir-digital-rumba": [
    ["IN", "The Audio Store", 4499, "https://www.theaudiostore.in/products/ziigaat-x-vivir-digital-rumba-iem", "With Mic", true],
    ["IN", "Concept Kart", 4500, "https://conceptkart.com/products/ziigaat-x-vivir-digital-rumba-10mm-graphene-dynamic-driver-iems", "", true],
    ["Global", "Linsoul", 29.74, "https://www.linsoul.com/products/ziigaat-x-vivir-digital-rumba", "STD", true],
  ],
  "pad/artisan-hayate-otsu-soft": [
    ["IN", "GenesisPC", 6699, "https://genesispc.in/products/artisan-fx-hayate-otsu-v2-gaming-mousepad", "SOFT / XL", true],
    ["IN", "NMPC", 6699, "https://www.nmpc.in/products/artisan-ninja-fx-hayate-otsu-v2", "SOFT / XL Black", true],
    ["US", "JP Gaming", 66.99, "https://jpgamingusa.com/products/artisan-fx-hayate-otsu-v2-mousepad", "V2 · SOFT / XL (490x420mm) / Black", true],
    ["AU", "AusModShop", 109.95, "https://ausmodshop.com/products/artisan-fx-hayate-otsu-v2-ninja-black", "V2 · XL (490x420mm) / SOFT", true],
  ],
  "pad/artisan-hien-soft": [
    ["IN", "GenesisPC", 5499, "https://genesispc.in/products/artisan-fx-hien-gaming-mousepad", "Navy Blue SOFT / XL", true],
    ["IN", "NMPC", 5499, "https://www.nmpc.in/products/artisan-ninja-fx-hien", "SOFT / XL", true],
    ["US", "JP Gaming", 56.99, "https://jpgamingusa.com/products/artisan-fx-hien-mousepad", "SOFT / XL (490x420mm) / Wine Red", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/artisan-fx-hien-black-xl", "XL (490x420mm) / SOFT", true],
  ],
  "pad/artisan-raiden-soft": [
    ["IN", "GenesisPC", 5700, "https://genesispc.in/products/artisan-fx-raiden", "SOFT / XL", true],
    ["IN", "NMPC", 5699, "https://www.nmpc.in/products/artisan-ninja-fx-raiden", "SOFT / XL", true],
    ["US", "JP Gaming", 56.99, "https://jpgamingusa.com/products/artisan-fx-raiden-mousepad", "SOFT / XL (490x420mm) / Coffee Brown", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/artisan-fx-raiden-xl", "XL (490x420mm) / SOFT", true],
  ],
  "pad/artisan-type-99-mid": [
    ["IN", "GenesisPC", 6099, "https://genesispc.in/products/artisan-fx-type-99-gaming-mousepad", "MID / XL", true],
    ["IN", "NMPC", 6099, "https://www.nmpc.in/products/artisan-ninja-fx-type-99", "MID / XL", true],
    ["US", "JP Gaming", 59.99, "https://jpgamingusa.com/products/artisan-fx-type-99-mousepad", "MID / XL (490x420mm) / Matcha", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/artisan-fx-type-99-black", "XL (490x420mm) / MID", true],
  ],
  "pad/artisan-type-99-soft": [
    ["IN", "GenesisPC", 6099, "https://genesispc.in/products/artisan-fx-type-99-gaming-mousepad", "SOFT / XL", false],
    ["IN", "NMPC", 6099, "https://www.nmpc.in/products/artisan-ninja-fx-type-99", "SOFT / XL", true],
    ["US", "JP Gaming", 59.99, "https://jpgamingusa.com/products/artisan-fx-type-99-mousepad", "SOFT / XL (490x420mm) / Matcha", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/artisan-fx-type-99-black", "XL (490x420mm) / SOFT", true],
  ],
  "pad/artisan-zero-soft": [
    ["IN", "GenesisPC", 5700, "https://genesispc.in/products/artisan-fx-zero", "SOFT / XL", true],
    ["IN", "NMPC", 5699, "https://www.nmpc.in/products/artisan-ninja-fx-zero", "SOFT / XL", true],
    ["US", "JP Gaming", 56.99, "https://jpgamingusa.com/products/artisan-fx-zero-mousepad", "SOFT / XL (490x420mm) / Daidai Orange", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/artisan-fx-zero-xl", "XL (490x420mm) / SOFT", true],
  ],
  "pad/atk-crimson": [
    ["IN", "GenesisPC", 5800, "https://genesispc.in/products/atk-tempered-glass-mouse-pad-crimson-limited-edition", "", true],
    ["IN", "NMPC", 5749, "https://www.nmpc.in/products/atk-tempered-glass-mouse-pad-crimson-limited-edition", "", true],
    ["IN", "Waimers", 4999, "https://www.waimers.in/products/atk-crimson-limited-edition-glass-mousepad", "", true],
    ["IN", "Neo Macro", 4900, "https://neomacro.in/products/atk-crimson-glass-mousepad", "", false],
    ["IN", "RyuGear", 5499, "https://ryugear.in/products/atk-tempered-glass-mouse-pad-crimson-limited-edition", "", false],
    ["Global", "ATK", 59.98, "https://www.atk.store/products/atk-tempered-glass-mouse-pad-crimson-limited-edition", "", true],
  ],
  "pad/dysphoria-maki": [
    ["IN", "Waimers", 10999, "https://www.waimers.in/products/dysphoria-maki-glass-mousepad", "", true],
    ["AU", "AusModShop", 189.95, "https://ausmodshop.com/products/dysphoria-maki-glass-mouse-pad", "", false],
  ],
  "pad/dysphoria-rin": [
    ["IN", "Waimers", 11499, "https://www.waimers.in/products/dysphoria-rin-glasspad", "", false],
    ["AU", "AusModShop", 189.95, "https://ausmodshop.com/products/dysphoria-rin-glass-mouse-pad-1", "Black", false],
  ],
  "pad/esports-tiger-shan-hai-tang-dao": [
    ["IN", "Neo Macro", 2900, "https://neomacro.in/products/tangdao-poron-mousepad", "Pink / Loong", true],
    ["US", "Addice", 44.99, "https://www.addiceinc.com/products/esptiger-shain-hai-tang-dao-control-gaming-mousepad", "Shan Hai · Pink", true],
  ],
  "pad/esptiger-wuxiang-pioneer": [
    ["IN", "Neo Macro", 3160, "https://neomacro.in/products/pioneer-wu-xiang-gaming-mousepad-esptiger", "Pioneer", false],
    ["US", "Addice", 39.99, "https://www.addiceinc.com/products/esptiger-pioneer-wu-xiang-slimflex-base-gaming-mousepad-white", "", false],
  ],
  "pad/infinitymice-tora": [
    ["Global", "InfinityMice", 89.99, "https://www.infinitymice.com/products/tora", "", false],
  ],
  "pad/kurosun-samurai": [
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/kurosun-samurai-mouse-pad", "", false],
  ],
  "pad/kurosun-shogun": [
    ["IN", "Waimers", 5999, "https://www.waimers.in/products/kurosun-shogun", "", false],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/kurosun-shogun-mouse-pad", "L - 490 x 420mm", true],
  ],
  "pad/lgg-jupiter-pro-soft": [
    ["IN", "Waimers", 5499, "https://www.waimers.in/products/es-jupiter-pro-gaming-mousepad", "Soft / XL (XSoft XL in stock at same 5499)", false],
    ["IN", "CtrlShiftStore", 4500, "https://ctrlshiftstore.com/products/lgg-jupiter-pro", "Soft / XL", false],
    ["US", "Pulsar", 49.95, "https://www.pulsar.gg/products/es-jupiter-pro-gaming-mousepad-soft", "Spirit Silver / XL", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/lethal-gaming-gear-jupiter-v2-pro-black", "XL - 490x420mm / Soft", true],
  ],
  "pad/lgg-neptune-pro-soft": [
    ["IN", "Waimers", 5499, "https://www.waimers.in/products/es-neptune-pro-gaming-mousepad-1", "Soft / XL", true],
    ["US", "Pulsar", 49.95, "https://www.pulsar.gg/products/es-neptune-pro-gaming-mousepad-soft", "Jet Black / XL", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/lethal-gaming-gear-neptune-pro-dark-grey", "XL - 490x420mm / Soft", true],
  ],
  "pad/lgg-saturn-pro-soft": [
    ["IN", "Waimers", 5999, "https://www.waimers.in/products/es-saturn-pro-gaming-mousepad", "Soft / XL (XSoft XL in stock at same 5999)", false],
    ["IN", "CtrlShiftStore", 6999, "https://ctrlshiftstore.com/products/lgg-saturn-pro", "Soft / XL", false],
    ["US", "Pulsar", 49.95, "https://www.pulsar.gg/products/es-saturn-pro-gaming-mousepad-soft", "Radiant Ruby / XL", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/lethal-gaming-gear-saturn-pro", "XL - 490x420mm / Soft", true],
  ],
  "pad/matrova-scarlet": [
    ["Global", "Matrova", 30, "https://matrova.com/products/scarlet-mouse-pad", "", true],
  ],
  "pad/midori-the-return-glass": [
    ["IN", "Claw Gears", 12499, "https://clawgears.in/products/the-return-glass-edition", "", false],
    ["Global", "Midori", 120, "https://www.bymidorigroup.com/products/the-return-glass-edition", "", false],
  ],
  "pad/pulsar-lgg-hyperion-soft": [
    ["IN", "Waimers", 5499, "https://www.waimers.in/products/pulsar-hyperion-pro", "Soft / XL", true],
    ["IN", "CtrlShiftStore", 8199, "https://ctrlshiftstore.com/products/pulsar-x-lgg-hyperion-gaming-mousepad", "Soft / XL", false],
    ["US", "Pulsar", 49.95, "https://www.pulsar.gg/products/es-hyperion-pro-gaming-mousepad-soft", "Velocity Green / XL", true],
    ["AU", "AusModShop", 99.95, "https://ausmodshop.com/products/pulsar-x-lgg-hyperion-gaming-mouse-pad", "Midnight Slate / XL SQ - 500x500mm / Xsoft", true],
  ],
  "pad/steelseries-qck-heavy": [
    ["IN", "Variety Infotech", 2689, "https://varietyinfotech.com/product/steelseries-qck-heavy-mouse-pad-black/", "Large", true],
    ["IN", "Computech Store", 2899, "https://computechstore.in/product/steelseries-qck-heavy-mouse-pad-black/", "Large", false],
    ["US", "SteelSeries", 34.99, "https://steelseries.com/gaming-mousepads/qck-heavy?color=black&mousepadSize=xxl", "XXL", true],
  ],
  "pad/steelseries-qck-performance-balance": [
    ["IN", "MDComputers", 4450, "https://mdcomputers.in/product/steelseries-qck-performance-balance-large-mouse-pad", "Large", false],
    ["US", "SteelSeries", 39.99, "https://steelseries.com/gaming-mousepads/qck-performance?model=Balance&mousepadSize=large", "Large", true],
  ],
  "pad/steelseries-qck-performance-control": [
    ["IN", "MDComputers", 4300, "https://mdcomputers.in/product/steelseries-qck-performance-control-large-mouse-pad", "Large", true],
    ["US", "SteelSeries", 39.99, "https://steelseries.com/gaming-mousepads/qck-performance?model=Control&mousepadSize=large", "Large", true],
  ],
  "pad/steelseries-qck-performance-speed": [
    ["IN", "MDComputers", 4308, "https://mdcomputers.in/product/steelseries-qck-performance-speed-large-mouse-pad", "Large", true],
    ["US", "SteelSeries", 39.99, "https://steelseries.com/gaming-mousepads/qck-performance?model=Speed&mousepadSize=large", "Large", true],
  ],
  "pad/talongames-type99": [
    ["IN", "RyuGear", 2299, "https://ryugear.in/products/talongames-type-99-control-mousepad", "", true],
  ],
  "pad/tekkusai-phantom": [
    ["AU", "AusModShop", 199.95, "https://ausmodshop.com/products/tekkusai-phantom-glass-mouse-pad", "", false],
  ],
  "pad/tekkusai-singularity": [
    ["IN", "CtrlShiftStore", 5599, "https://ctrlshiftstore.com/products/singularity-by-tekkusai", "", false],
    ["AU", "AusModShop", 89.95, "https://ausmodshop.com/products/singularity-by-tekkusai-glass-mousepad", "", false],
  ],
  "pad/wallhack-sp-005": [
    ["US", "Wallhack", 129.99, "https://wallhack.com/products/sp-005-black", "Black", true],
  ],
  "pad/xraypad-aqua-control-ii": [
    ["IN", "GenesisPC", 2400, "https://genesispc.in/products/x-raypad-aqua-control-ii-xl", "450x400x4", false],
    ["IN", "NMPC", 2399, "https://www.nmpc.in/products/x-raypad-aqua-control-ii-gaming-mouse-pads", "XL 450x400", false],
    ["AU", "AusModShop", 49.95, "https://ausmodshop.com/products/x-raypad-aqua-control-plus-black", "XL (450x400x4mm)", true],
  ],
  "pad/xraypad-aqua-control-ii-sr-revati": [
    ["IN", "NMPC", 2799, "https://www.nmpc.in/products/x-raypad-aqua-control-ii-sr-revati", "XL", true],
  ],
  "pad/xraypad-aqua-control-plus": [
    ["IN", "GenesisPC", 2400, "https://genesispc.in/products/x-raypad-aqua-control-xl-500x500x4-450x400x4-450x400x3-black-450-400-4", "ROB 450x400x4", true],
    ["IN", "NMPC", 2399, "https://www.nmpc.in/products/x-raypad-aqua-control-gaming-mouse-pads", "ROB XL 450x400", true],
    ["AU", "AusModShop", 49.95, "https://ausmodshop.com/products/x-raypad-aqua-control-plus-ac-wave-series-fire", "XL (450x400x4mm)", true],
  ],
  "pad/xraypad-aqua-control-pro-mid": [
    ["IN", "NMPC", 3599, "https://www.nmpc.in/products/aqua-control-pro-mid-mouse-pads", "XL 450x400", true],
    ["IN", "GenesisPC", 3600, "https://genesispc.in/products/x-raypad-aqua-control-pro-xl-neon-500-500-4", "450x400 Mid", false],
    ["US", "JP Gaming", 39.9, "https://jpgamingusa.com/products/x-raypad-aqua-control-pro-mousepad-flat-packaging", "Black / MID / 500x500mm", true],
  ],
  "pad/xraypad-aqua-control-zero": [
    ["IN", "GenesisPC", 2400, "https://genesispc.in/products/x-raypad-aqua-control-zero-slow-control", "450x400x4", false],
    ["IN", "NMPC", 2399, "https://www.nmpc.in/products/x-raypad-aqua-control-zero-gaming-mouse-pads-slow-control", "XL 450x400", false],
  ],
  "pad/xraypad-equate-plus-v2": [
    ["IN", "GenesisPC", 2400, "https://genesispc.in/products/xraypad-equate-plus-v2", "400x450x4", false],
    ["IN", "NMPC", 2399, "https://www.nmpc.in/products/x-raypad-equate-plus-v2-kiwami-gaming-mouse-pad-eq-v2-kiwami", "XL 450x400", true],
  ],
  "pad/xraypad-nod-cr-x1": [
    ["IN", "NMPC", 10599, "https://www.nmpc.in/products/x-raypad-nod-2mm-slim-glass-mousepad-control-or-speed-edition", "CR X1", true],
    ["US", "JP Gaming", 114.99, "https://jpgamingusa.com/products/x-raypad-nod-glass-mousepad", "Standard (Bloom Box) / CR (Control) / 490x420mm (19.3\"x16.5\")", false],
  ],
  "pad/xraypad-nod-sp-x1": [
    ["IN", "NMPC", 10599, "https://www.nmpc.in/products/x-raypad-nod-2mm-slim-glass-mousepad-control-or-speed-edition", "SP X1", true],
    ["US", "JP Gaming", 114.99, "https://jpgamingusa.com/products/x-raypad-nod-glass-mousepad", "Standard (Bloom Box) / SP (Speed) / 490x420mm (19.3\"x16.5\")", false],
  ],
  "pad/xraypad-origin-pro-cerberus-soft": [
    ["IN", "GenesisPC", 4600, "https://genesispc.in/products/xraypads-origin-pro-cerberus", "450x400 Soft", false],
  ],
  "pad/yuki-aim-monokuro": [
    ["IN", "Waimers", 11999, "https://www.waimers.in/products/yuki-aim-monokuro-glass-mousepad", "", false],
    ["Global", "Yuki Aim", 120, "https://yuki.gg/products/yuki-aim-monokuro-glass-mousepad", "", false],
  ],
  "pad/zowie-g-sr-iii": [
    ["IN", "EliteHubs", 4200, "https://elitehubs.com/products/benq-zowie-g-sr-lll-esports-large-gaming-mousepad-black", "", false],
    ["US", "ZOWIE", 34.99, "https://zowie.benq.com/en-us/mouse-pad/g-sr-iii.html", "", null],
    ["US", "Addice", 39.99, "https://www.addiceinc.com/products/zowie-g-sr-iii-large-esports-gaming-mouse-pad", "", false],
  ],
  "pad/zowie-g-sr-se-bi": [
    ["IN", "EliteHubs", 3990, "https://elitehubs.com/products/benq-zowie-g-sr-se-zc06-bi-ii-large-esports-gaming-mouse-l-green", "Bi II Large", false],
    ["US", "ZOWIE", 34.99, "https://zowie.benq.com/en-us/mouse-pad/g-sr-se-bi.html", "", null],
  ],
  "pad/zowie-g-sr-se-gris": [
    ["US", "Addice", 39.99, "https://www.addiceinc.com/products/g-sr-se-gris-large-esports-gaming-mouse-pad", "", false],
  ],
  "pad/zowie-g-sr-se-rouge-ii": [
    ["IN", "EliteHubs", 3548, "https://elitehubs.com/products/benq-zowie-g-sr-se-zc05-rouge-ll-esports-large-gaming-mousepad-red", "Rouge II", true],
    ["US", "ZOWIE", 34.99, "https://zowie.benq.com/en-us/mouse-pad/g-sr-se-rouge-ii.html", "", null],
    ["US", "Addice", 39.99, "https://www.addiceinc.com/products/zowie-g-sr-se-rouge-ii-large-esports-gaming-mouse-pad", "", false],
  ],
  "pad/zowie-h-sr-iii": [
    ["IN", "EliteHubs", 4336, "https://elitehubs.com/products/benq-zowie-h-sr-lll-esports-extra-large-gaming-mousepad-black", "", true],
    ["US", "ZOWIE", 34.99, "https://zowie.benq.com/en-us/mouse-pad/h-sr-iii.html", "", null],
  ],
  "pad/zpad-v1-xl": [
    ["IN", "ZPAD", 2799, "https://zpad.in/product/custom-glass-mouse-pad-xl-size/", "XL V1, discontinued", false],
  ],
  "pad/tekkusai-kohaku": [
    ["IN", "NMPC", 5999, "https://www.nmpc.in/products/kohaku-by-tekkusai", "", true],
    ["IN", "RyuGear", 5799, "https://ryugear.in/products/kohaku-by-tekkusai-glasspad", "", false],
  ],
  "pad/abyssgaming-veil": [
    ["IN", "Waimers", 7499, "https://www.waimers.in/products/abyss-gaming-veil-glasspad", "", true],
  ],
  "pad/atk-riffle": [
    ["IN", "NMPC", 8899, "https://www.nmpc.in/products/atk-riffle-esports-glass-mouse-pad", "", true],
    ["IN", "Waimers", 8499, "https://www.waimers.in/products/atk-riffle-glass-mousepad", "", false],
  ],
  "pad/hachiware-elisa": [
    ["IN", "Waimers", 8999, "https://www.waimers.in/products/hachiware-elisa-glasspad", "", true],
  ],
  "pad/pulsar-superglide-3-type-s": [
    ["IN", "Waimers", 9199, "https://www.waimers.in/products/superglide-glass-mousepad-v2", "L", true],
  ],
  "pad/asus-rog-moonstone-ace-l": [
    ["IN", "EliteHubs", 9399, "https://elitehubs.com/products/asus-rog-moonstone-ace-large-mousepad-tempered-glass-black", "", true],
    ["IN", "PrimeABGB", 6300, "https://www.primeabgb.com/online-price-reviews-india/asus-rog-moonstone-ace-l-black-glass-gaming-mouse-pad/", "", true],
  ],
  "pad/statice-seraph": [
    ["IN", "CtrlShiftStore", 10199, "https://ctrlshiftstore.com/products/seraph-glasspad", "", true],
  ],
  "pad/tekkusai-apex": [
    ["IN", "NMPC", 10499, "https://www.nmpc.in/products/apex-glasspad-by-tekkusai", "", true],
    ["IN", "Waimers", 10499, "https://www.waimers.in/products/tekkusai-apex-glasspad", "", true],
    ["IN", "RyuGear", 10899, "https://ryugear.in/products/tekkusai-apex-glasspad", "", true],
  ],
  "pad/hachiware-higanbana-hades": [
    ["IN", "Waimers", 10499, "https://www.waimers.in/products/hachiware-olymplex-higanbana-hades-limited-edition-glasspad", "", true],
  ],
  "pad/talongames-ultrapad-s3-mayo": [
    ["IN", "RyuGear", 10899, "https://ryugear.in/products/talongames-ultrapad-s3-mayo-glass-mouse-pad", "", true],
  ],
  "pad/talongames-s4-zero-day": [
    ["IN", "RyuGear", 10999, "https://ryugear.in/products/talongames-s4-zero-day-glass-mousepad", "", true],
  ],
  "pad/dysphoria-aria": [
    ["IN", "Waimers", 11499, "https://www.waimers.in/products/dysphoria-aria-glasspad", "", true],
  ],
  "pad/dysphoria-r-r": [
    ["IN", "Waimers", 11499, "https://www.waimers.in/products/dysphoria-r-r-glasspad", "", true],
  ],
  "pad/glsswrks-zofia": [
    ["IN", "NMPC", 11499, "https://www.nmpc.in/products/zofia-glasspads-by-glsswrks", "", true],
    ["IN", "RyuGear", 10599, "https://ryugear.in/products/glsswrks-zofia", "", false],
    ["IN", "Waimers", 10499, "https://www.waimers.in/products/glsswrks-zofia", "", false],
  ],
  "pad/corsair-mm-glass-large": [
    ["IN", "Amazon India", 11948, "https://www.amazon.in/dp/B0GNSCTQL3", "Large", true],
  ],
  "pad/kyomi-jane": [
    ["IN", "Waimers", 11999, "https://www.waimers.in/products/kyomi-jane-glasspad", "", true],
  ],
  "pad/yuki-aim-demon1": [
    ["IN", "Waimers", 11999, "https://www.waimers.in/products/yuki-aim-x-demon1-glass-mousepad-limited", "", true],
  ],
  "pad/razer-atlas": [
    ["IN", "Computech Store", 9299, "https://computechstore.in/product/razer-atlas-black/", "Black/White", false],
    ["IN", "EliteHubs", 9598, "https://elitehubs.com/products/razer-atlas-tempered-glass-gaming-mouse-pad-large", "Black", false],
    ["IN", "EliteHubs", 6999, "https://elitehubs.com/products/razer-atlas-tempered-glass-gaming-white", "White", false],
    ["IN", "SMC International", 9690, "https://smcinternational.in/mouse-pads/surface-speed/razer-atlas-tempered-glass-mousepad-black", "Black", false],
    ["IN", "Variety Infotech", 9999, "https://varietyinfotech.com/product/razer-atlas-mouse-pad-large/", "Black/White", false],
    ["IN", "Computerspace", 10050, "https://computerspace.in/products/razer-atlas-black-tempered-glass-gaming-mouse-mat", "Black", false],
    ["IN", "MDComputers", 10550, "https://mdcomputers.in/product/razer-atlas-mouse-pad-rz02-04890100-r3m1", "Black/White", false],
    ["IN", "MDComputers", 10550, "https://mdcomputers.in/product/razer-atlas-white-mouse-pad-rz02-04890200-r3m1", "White", false],
  ],
  "pad/midori-sojourn": [
    ["IN", "Waimers", 13499, "https://www.waimers.in/products/midori-sojourn-glasspad", "", true],
    ["IN", "Claw Gears", 13499, "https://clawgears.in/products/midori-sojourn-glasspad", "", true],
  ],
  "pad/razer-atlas-pro": [
    ["IN", "Computerspace", 13917, "https://computerspace.in/products/razer-atlas-pro-premium-1-9mm-tempered-glass-mat-white", "White", false],
    ["IN", "Variety Infotech", 14899, "https://varietyinfotech.com/product/razer-atlas-pro-tempered-glass-gaming-mouse-mat-black/", "Black", true],
    ["IN", "Computech Store", 14999, "https://computechstore.in/product/razer-atlas-pro-tempered-glass-gaming-mouse-mat-black/", "Black/White", true],
    ["IN", "Amazon India", 14388, "https://www.amazon.in/dp/B0GVQJ366M", "White", true],
  ],
  "pad/statice-mizuki": [
    ["IN", "CtrlShiftStore", 15099, "https://ctrlshiftstore.com/products/mizuki-limited-edition-glasspad", "", true],
  ],
  "skate/corepad-skatez-ctrl": [
    ["US", "Lethal Gaming Gear", 9.99, "https://lethal.gg/products/corepad-skatez-ctrl-4-universal-diy-dots-0-85mm-thick-copy", "CTRL #4 dots", true],
    ["AU", "AusModShop", 16.95, "https://ausmodshop.com/products/corepad-skatez-ctrl-mouse-feet-04-universal-diy-dots", "CTRL #4 dots", true],
  ],
  "skate/corepad-skatez-pro": [
    ["AU", "AusModShop", 16.95, "https://ausmodshop.com/products/corepad-skatez-mouse-feet-dots-1-universal-diy-dots", "PRO #1 dots", true],
  ],
  "skate/esptiger-arc-1": [
    ["US", "Addice", 7.99, "https://www.addiceinc.com/products/esptiger-arc-1-mouse-skates-gaming-glide-feet-pads-for-universal-mouse-skates-diy", "", false],
  ],
  "skate/esptiger-ice-v2": [
    ["US", "JP Gaming", 7.99, "https://jpgamingusa.com/products/esptiger-ice-v2-mouse-skates-universal-diy-dots", "", true],
    ["AU", "AusModShop", 14.95, "https://ausmodshop.com/products/esports-tiger-ice-v2-mouse-feet-universal-diy-dots", "", true],
  ],
  "skate/ghostglides-cyclone-dots": [
    ["IN", "CtrlShiftStore", 1199, "https://ctrlshiftstore.com/products/ghostglides%C2%AE-cyclone-dots", "", true],
    ["US", "Lethal Gaming Gear", 12.99, "https://lethal.gg/products/ghostglides-edgerunner-cyclone-universal-dots", "", true],
    ["AU", "AusModShop", 23.95, "https://ausmodshop.com/products/ghostglides-edgerunner-skates-cyclone-universal-dots", "", true],
  ],
  "skate/pulsar-superglide-2": [
    ["AU", "AusModShop", 40.95, "https://ausmodshop.com/products/superglide-type-c-universal-dots-6mm-9mm-12pcs", "Type-C dots", true],
  ],
  "skate/xraypad-jade-air-dots": [
    ["IN", "CtrlShiftStore", 849, "https://ctrlshiftstore.com/products/x-raypad-jade-air-diy-mouse-skates-universal-dots", "", true],
    ["IN", "NMPC", 899, "https://www.nmpc.in/products/x-raypad-jade-air-diy-mouse-skates-d6-0mm-universal-dots-quiet-speed", "", false],
    ["IN", "GenesisPC", 900, "https://genesispc.in/products/xraypad-jade-air-diy-mouse-skates-universal-dots-green-dots", "", false],
    ["US", "JP Gaming", 11.99, "https://jpgamingusa.com/products/x-raypad-jade-air-mouse-skates-universal-dots", "", true],
    ["AU", "AusModShop", 15.95, "https://ausmodshop.com/products/x-raypad-jade-air-green-mouse-skates-universal-d6-0mm-dots", "", true],
  ],
  "skate/xraypad-jade-speed-dots": [
    ["IN", "CtrlShiftStore", 649, "https://ctrlshiftstore.com/products/x-raypad-jade-diy-mouse-skates-universal-0-8mm-ptfe-dots", "", true],
    ["IN", "NMPC", 649, "https://www.nmpc.in/products/x-raypad-jade-speed-diy-mouse-skates-universal-d6-0mm-ptfe-dots", "", false],
    ["US", "JP Gaming", 9.99, "https://jpgamingusa.com/products/x-raypad-jade-mouse-skates-universal-dots", "", true],
    ["AU", "AusModShop", 14.95, "https://ausmodshop.com/products/x-raypad-jade-mouse-skates-universal-diy-d6-0mm-ptfe-dots", "", true],
  ],
  "skate/xraypad-obsidian-air-dots": [
    ["IN", "CtrlShiftStore", 849, "https://ctrlshiftstore.com/products/x-raypad-obsidian-air-diy-mouse-skates-universal-dots", "", true],
    ["IN", "GenesisPC", 900, "https://genesispc.in/products/xraypad-obsidian-air-diy-mouse-skates-universal-dots", "", false],
    ["IN", "NMPC", 899, "https://www.nmpc.in/products/x-raypad-obsidian-air-diy-mouse-skates-universal-d6-0mm-dots-quiet-control", "", false],
    ["US", "JP Gaming", 11.99, "https://jpgamingusa.com/products/x-raypad-obsidian-air-mouse-skates-universal-dots", "", true],
    ["AU", "AusModShop", 15.95, "https://ausmodshop.com/products/x-raypad-obsidian-air-mouse-skates-universal-d6-0m-dots", "", true],
  ],
  "skate/xraypad-obsidian-dots": [
    ["IN", "CtrlShiftStore", 649, "https://ctrlshiftstore.com/products/x-raypad-obsidian-diy-mouse-skates-universal-dots", "", true],
    ["IN", "GenesisPC", 650, "https://genesispc.in/products/xraypad-obsidian-diy-mouse-skates-universal-0-8mm-ptfe-dots", "", true],
    ["IN", "NMPC", 899, "https://www.nmpc.in/products/x-raypad-obsidian-control-diy-mouse-skates-universal-d6-0mm-dots", "", true],
    ["US", "JP Gaming", 9.99, "https://jpgamingusa.com/products/x-raypad-obsidian-mouse-skates-universal-dots", "", true],
    ["AU", "AusModShop", 14.95, "https://ausmodshop.com/products/x-raypad-obsidian-mouse-skates-universal-diy-d6-0mm-ptfe-dots", "", true],
  ],
  "skate/xraypad-obsidian-pro-air-dots": [
    ["IN", "CtrlShiftStore", 999, "https://ctrlshiftstore.com/products/x-raypad-obsidian-pro-air-u-pe-universal-dot-mouse-skates", "", true],
    ["IN", "GenesisPC", 1000, "https://genesispc.in/products/xraypad-obsidian-pro-air-u-pe-universal-dot-mouse-skates-less-noise", "", false],
    ["IN", "NMPC", 999, "https://www.nmpc.in/products/xraypad-obsidian-pro-air-u-pe-universal-dot-mouse-skates-less-noise", "", false],
    ["US", "JP Gaming", 13.99, "https://jpgamingusa.com/products/x-raypad-obsidian-pro-air-mouse-skates-universal-dots", "", true],
    ["AU", "AusModShop", 17.95, "https://ausmodshop.com/products/x-raypad-obsidian-pro-air-mouse-skates-universal-dots", "", true],
  ],
  "skate/xraypad-titanium-u9-air-dots": [
    ["IN", "CtrlShiftStore", 949, "https://ctrlshiftstore.com/products/x-raypad-titanium-u9-universal-dot-mouse-skates", "6.5mm Air", true],
    ["IN", "GenesisPC", 1000, "https://genesispc.in/products/xraypad-u9-universal-dots", "6.5mm Air", false],
    ["US", "JP Gaming", 13.99, "https://jpgamingusa.com/products/x-raypad-titanium-u9-mouse-skates-universal-dots", "6.5mm", true],
  ],
};
