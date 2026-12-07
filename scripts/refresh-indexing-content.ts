import postgres from "postgres";
import { mousepadSchema } from "../src/schemas/mousepad";

// Run with: npx tsx --env-file=.env scripts/refresh-indexing-content.ts [--apply]
// Dry-run by default. Update only the four reviewed records in one transaction.
const revisions = [
  {
    slug: "lgg-neptune-pro-soft", table: "mousepads",
    summary: "LGG Neptune Pro Soft is a fast polyester cloth pad on a 4 mm Japanese SlimFlex base. LGG retains the standard Neptune surface but upgrades the base and stitching. Its skate guidance matters: the manufacturer discourages dot skates and recommends regular Corepads, excluding AIR and CTRL.",
    notes: "This profile covers the original LGG Neptune Pro Soft, not the separately listed Pulsar eS Neptune Pro. LGG lists XL 490 × 420 mm, XL SQ 500 × 500 mm and XXL 1000 × 500 mm. Check the selected hardness before ordering; a shared product listing can default to Xsoft. We have not independently measured friction or tested this Soft unit.",
    url: "https://lethal.gg/products/neptune-pro", label: "LGG original Neptune Pro specifications and skate guidance",
  },
  {
    slug: "artisan-type-99-mid", table: "mousepads",
    summary: "Artisan Type-99 Mid combines the Type-99 high-friction polyester control surface with a 3 mm Mid base. Artisan lists Soft and Xsoft versions at 4 mm, so hardness changes the thickness as well as the cushioning. The surface is designed for low-sensitivity players seeking deliberate stopping rather than a speed glide.",
    notes: "Artisan describes fast-drying threads, which is a manufacturer claim rather than proof of immunity to humidity. Mid sizes range from S 240 × 210 mm to XXL 500 × 490 mm; XL is 490 × 420 mm. PURPLE's submitted impressions are community evidence, not FragBasic firsthand testing. No measured friction comparison against Type-99 Soft is available here.",
    url: "https://artisan-jp.com/global/fx-type99", label: "Artisan Type-99 surface, sizes and Mid thickness specifications",
  },
  {
    slug: "yuki-aim-monokuro", table: "glasspads",
    summary: "Yuki Aim Monokuro is a 490 × 420 mm glass pad combining 2 mm heat-strengthened aluminosilicate glass with a 1.1 mm white silicone base. Its 2 mm tapered edge design and individually numbered corner distinguish its construction. The control-leaning feel recorded here comes from raywinhmm's submission, not a manufacturer friction measurement.",
    notes: "Yuki Aim specifies a total thickness of 3.1 mm and a redesigned anti-slip silicone backing. Its product page does not identify a coating, so the finish remains unknown. The official store was sold out when checked on 7 December 2026 and lists Waimers as its Indian distributor; distributor status does not confirm local stock. We have not independently tested this pad or compared its stopping distance with cloth.",
    url: "https://yuki.gg/products/yuki-aim-monokuro-glass-mousepad", label: "Yuki Aim Monokuro construction and authorized distributors",
  },
  {
    slug: "zowie-g-sr-se-bi", table: "mousepads",
    summary: "Zowie G-SR-SE Bi uses a printed cloth surface and high-density rubber base in a 470 × 390 × 3.5 mm format. Its edges are not stitched. Zowie positions this version around smoother starting movement and steady stopping, with a revised texture intended to reduce glide inconsistency during use.",
    notes: "Zowie advertises enhanced humidity resistance and durability for Bi; those are manufacturer claims, not results of a FragBasic wear test. The published size tolerance is ±10 mm. This record covers Bi, not Bi II or the newer Orange model. We do not have a controlled Bi-versus-Gris or Rouge II test, so the similar-feel alternatives should be treated as shortlisting suggestions rather than proof of identical surfaces.",
    url: "https://zowie.benq.com/en-me/mouse-pad/g-sr-se-bi.html", label: "Zowie G-SR-SE Bi official specifications and surface design",
  },
] as const;

async function main() {
const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
try {
  await client.begin(async (tx) => {
    for (const revision of revisions) {
      const rows = await tx`select id, data from ${tx(revision.table)} where slug = ${revision.slug} for update`;
      if (rows.length !== 1) throw new Error(`Expected one record: ${revision.slug}`);
      const data = structuredClone(rows[0].data);
      data.communityConsensus.summary = revision.summary;
      data.personal.notes = revision.notes;
      data.environment.notes = revision.notes;
      data.sources = data.sources.filter((source: { type: string; url?: string }) => source.type !== "official" || source.url);
      data.sources = data.sources.filter((source: { url?: string }) => source.url !== revision.url);
      data.sources.push({ type: "official", label: revision.label, url: revision.url });
      mousepadSchema.parse(data);
      console.log(`${process.argv.includes("--apply") ? "Updating" : "Validated"}: ${revision.slug}`);
      if (process.argv.includes("--apply")) {
        await tx`update ${tx(revision.table)} set data = ${tx.json(data)}, updated_at = now() where id = ${rows[0].id}`;
      }
    }
  });
} finally {
  await client.end();
}
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
