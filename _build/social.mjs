#!/usr/bin/env node
/* Latest social posts on both websites (owner, 20 Dec 2026: keep the websites and
   Google profiles up to date as the marketing team posts on Facebook, TikTok and
   Instagram). A daily OpenBot routine finds new posts and runs this helper.

   social.json (repo root) is read by both sites' "Terkini" section on every visit,
   from https://hijraadungun.github.io/social.json, so only this repo changes:
   no Paka upload needed. Images live in ./social as small webp files.

   node _build/social.mjs add --id tt-123 --platform tiktok --url <post> --date <ISO>
        --text "<caption>" --image <https url or file> --sites dungun,paka [--jpg out.jpg] [--video clip.mp4]
   node _build/social.mjs clip <id> <video file>     (8 s silent preview, plays like a reel)
   node _build/social.mjs remove <id>
   node _build/social.mjs list
   (--jpg also writes a 1080x1350 JPEG for a Google Business Profile post.) */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync, mkdtempSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "social.json");
const DIR = join(ROOT, "social");
const KEEP = 12; // newest posts kept on the sites
const PLATFORMS = ["tiktok", "instagram", "facebook"];
const SITES = ["dungun", "paka"];

const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { updated: "", posts: [] });
function save(j) {
  j.posts.sort((a, b) => (a.date < b.date ? 1 : -1));
  j.posts = j.posts.slice(0, KEEP);
  j.updated = new Date().toISOString();
  writeFileSync(FILE, JSON.stringify(j, null, 2) + "\n");
  // drop images and preview clips no post uses any more
  const used = new Set(j.posts.flatMap((p) => [p.image, p.video].filter(Boolean)));
  if (existsSync(DIR)) for (const f of readdirSync(DIR)) if (/\.(webp|mp4)$/.test(f) && !used.has(f)) unlinkSync(join(DIR, f));
}

/** 8-second silent 480x600 preview clip (~0.3-0.6 MB) that plays like a reel on the sites. */
function makeClip(src, id) {
  const video = `${id}.mp4`;
  ff(["-i", src, "-t", "8", "-an", "-vf", "scale=480:600:force_original_aspect_ratio=increase,crop=480:600,fps=24",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(DIR, video)]);
  return video;
}

/** Caption as shown on the site: no hashtag block, single spaces, max ~400 chars. */
function clean(text) {
  let s = String(text || "").replace(/\r/g, "");
  s = s.replace(/(\s*#[^\s#]+)+\s*$/u, ""); // trailing hashtags
  s = s.replace(/#([^\s#]+)/gu, "$1"); // inline hashtags keep the word
  s = s.replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  return s.length > 400 ? s.slice(0, 397).replace(/\s+\S*$/, "") + "…" : s;
}

async function fetchTo(src, dest) {
  if (/^https:\/\//.test(src)) {
    const r = await fetch(src, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!r.ok) throw new Error(`image download failed: HTTP ${r.status}`);
    writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  } else writeFileSync(dest, readFileSync(src));
}

const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "list") {
  for (const p of load().posts) console.log(`${p.date.slice(0, 10)}  ${p.id}  [${p.sites}]  ${p.text.slice(0, 70).replace(/\n/g, " ")}`);
} else if (cmd === "clip") {
  // add a preview clip to a post that is already on the sites: social.mjs clip <id> <video file>
  const j = load(), p = j.posts.find((x) => x.id === rest[0]);
  if (!p || !rest[1]) throw new Error("usage: clip <id> <video file>");
  p.video = makeClip(rest[1], p.id);
  save(j);
  console.log(`clip added to ${p.id}`);
} else if (cmd === "remove") {
  const j = load();
  j.posts = j.posts.filter((p) => p.id !== rest[0]);
  save(j);
  console.log(`removed ${rest[0]}`);
} else if (cmd === "add") {
  const { values: v } = parseArgs({ args: rest, options: {
    id: { type: "string" }, platform: { type: "string" }, url: { type: "string" }, date: { type: "string" },
    text: { type: "string" }, image: { type: "string" }, sites: { type: "string" }, jpg: { type: "string" }, video: { type: "string" } } });
  const id = String(v.id || "");
  if (!/^[a-z]{2}-[A-Za-z0-9_-]{4,80}$/.test(id)) throw new Error("--id like tt-7720207679481941256 / ig-DhJyAh5BFfP / fb-<post id>");
  if (!PLATFORMS.includes(v.platform)) throw new Error(`--platform: ${PLATFORMS}`);
  const host = { tiktok: /^https:\/\/www\.tiktok\.com\//, instagram: /^https:\/\/www\.instagram\.com\//, facebook: /^https:\/\/(www\.)?facebook\.com\// }[v.platform];
  if (!host.test(v.url || "")) throw new Error("--url must be the post's own " + v.platform + " link");
  const date = new Date(v.date);
  if (isNaN(date)) throw new Error("--date must be a date, e.g. 2026-12-18T10:00:00+08:00");
  const sites = String(v.sites || "").split(",").filter((x) => SITES.includes(x));
  if (!sites.length) throw new Error("--sites dungun,paka (one or both)");
  if (!v.image) throw new Error("--image <https url or file>");

  const tmp = mkdtempSync(join(tmpdir(), "social-"));
  try {
    const src = join(tmp, "src");
    await fetchTo(v.image, src);
    mkdirSync(DIR, { recursive: true });
    const image = `${id}.webp`;
    ff(["-i", src, "-vf", "scale=480:600:force_original_aspect_ratio=increase,crop=480:600", "-frames:v", "1", "-quality", "78", join(DIR, image)]);
    if (v.jpg) ff(["-i", src, "-vf", "scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350", "-frames:v", "1", "-q:v", "3", v.jpg]);
    const j = load();
    j.posts = j.posts.filter((p) => p.id !== id && p.url !== v.url);
    let video;
    if (v.video) try { video = makeClip(v.video, id); } catch (e) { console.warn(`no preview clip: ${e.message}`); }
    j.posts.push({ id, platform: v.platform, url: v.url, date: date.toISOString(), text: clean(v.text), image, ...(video ? { video } : {}), sites });
    save(j);
    console.log(`added ${id} -> ${sites.join(", ")}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
} else {
  console.log("usage: social.mjs add|remove|list (see top of file)");
  process.exit(1);
}
