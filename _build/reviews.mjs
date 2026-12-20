/* Google reviews → websites sync (owner, 20 Dec 2026: "I want them to sync").

   Reads each clinic's Google rating, review count and latest reviews from the
   Google Places API and writes ../reviews.json. Both websites load that file
   on every visit (Paka reads it from hijraadungun.github.io), so the numbers
   and review cards follow Google without rebuilding either site.

   Runs daily from .github/workflows/google-reviews.yml. Needs the secret
   GOOGLE_MAPS_API_KEY (a Google Maps Platform key with "Places API (New)" on).
   Local run: GOOGLE_MAPS_API_KEY_FILE=<path> node _build/reviews.mjs

   Safe by design: if Google fails or returns something odd for a clinic, that
   clinic keeps its last good numbers. Fields not from Google (writeFrom) are
   kept as they are. The file is only rewritten when something changed. */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "reviews.json");
const KEY = (process.env.GOOGLE_MAPS_API_KEY
  || (process.env.GOOGLE_MAPS_API_KEY_FILE ? readFileSync(process.env.GOOGLE_MAPS_API_KEY_FILE, "utf8") : "")).trim();
if (!KEY) { console.error("No GOOGLE_MAPS_API_KEY set."); process.exit(1); }

const old = JSON.parse(readFileSync(OUT, "utf8"));
const next = structuredClone(old);
let ok = 0;

for (const clinic of ["dungun", "paka"]) {
  const cur = old[clinic];
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${cur.placeId}?languageCode=ms&regionCode=MY`, {
      headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,reviews,googleMapsUri" },
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`${res.status} ${body?.error?.message || ""}`);
    const name = body.displayName?.text || "";
    if (!/hijraa/i.test(name)) throw new Error(`unexpected listing "${name}"`);
    if (typeof body.rating !== "number" || !(body.userRatingCount > 0)) throw new Error("no rating in reply");
    // a sudden big drop is more likely a Google glitch than real; keep the last good figure
    if (cur.count && body.userRatingCount < cur.count * 0.8) throw new Error(`count fell ${cur.count} → ${body.userRatingCount}`);
    const reviews = (body.reviews || [])
      .map((r) => ({
        name: r.authorAttribution?.displayName || "Pengguna Google",
        profile: r.authorAttribution?.uri || "",
        photo: r.authorAttribution?.photoUri || "",
        rating: r.rating || 0,
        text: (r.originalText?.text || r.text?.text || "").trim(),
        time: r.publishTime || "",
        link: r.googleMapsUri || "",
      }))
      .filter((r) => r.text)
      .sort((a, b) => (b.time > a.time ? 1 : -1));
    Object.assign(next[clinic], {
      rating: Math.round(body.rating * 10) / 10,
      count: body.userRatingCount,
      maps: body.googleMapsUri || cur.maps,
      reviews,
    });
    ok++;
    console.log(`${clinic}: ${next[clinic].rating} ★ · ${next[clinic].count} reviews · ${reviews.length} shown`);
  } catch (e) {
    console.error(`${clinic}: kept last good data (${e.message})`);
  }
}

const strip = (o) => JSON.stringify({ ...o, updated: 0, source: 0 });
if (strip(next) !== strip(old)) {
  next.updated = new Date().toISOString();
  next.source = "google-places";
  writeFileSync(OUT, JSON.stringify(next, null, 2) + "\n");
  console.log("reviews.json updated");
} else console.log("no change");
if (!ok) process.exit(1); // both failed: make the scheduled run show red
