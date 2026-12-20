// Builds both clinic websites from one design (owner, 2026-10-27: "more
// attractive, clean and great UI/UX").
//
//   node _build/build.mjs          (run from this repo's root)
//
// Writes ./index.html (Dungun) and ../hijraapaka.github.io/index.html (Paka —
// a separate repo, cloned beside this one). Change facts in SITES or the design
// in page(), then rebuild; never hand-edit the generated index.html files.
// The SEO part of each <head> (Search Console tag, meta, JSON-LD) lives in
// head-dungun.html / head-paka.html and is inserted unchanged, apart from the
// {{RATING}} / {{COUNT}} / {{COUNT_RAW}} Google figures taken from ../reviews.json.
// This folder starts with "_" so GitHub Pages (Jekyll) never publishes it.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

/* Visitor tracking (owner, 9 Nov 2026): Google Analytics 4, free. One property
   for both sites — its reports split them by hostname. Empty = no tracking code
   at all on the page. The ID (G-…) is public by design: it appears in every
   tracked page's source. Besides page views and where visitors came from, the
   three buttons that matter are counted as events: call, chat, directions. */
const GA_ID = "G-ZXCQW8BCX3"; // property "Klinik Hijraa websites" (zarif05048@gmail.com), one stream for both sites

function analytics() {
  if (!/^G-[A-Z0-9]{4,}$/.test(GA_ID)) return "";
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('js',new Date());gtag('config','${GA_ID}');
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';
var has=function(x){return h.indexOf(x)>=0};
var ev=h.indexOf('tel:')===0?'call_click':has('/chat/')?'chat_click':(has('google.com/maps')||has('waze.com'))?'directions_click':'';
if(ev)gtag('event',ev,{link_url:h});},true);
</script>`;
}

/* ─────────────────────────── facts, per clinic ─────────────────────────── */

const DOCTORS = [
  ["AZ", "Dr. Mohammad Ashbir bin Zammeri", "MBBS, UiTM", "MMC 85872"],
  ["MZ", "Dr. Muhammad Zarif bin Zahari", "MBBS, UiTM", "MMC 78876"],
  ["MR", "Dr. Mohamad Rafiq bin Mohd Razuki", "MBBS, UiTM", "MMC 78911"],
  ["FT", "Dr. Fatihah binti Mohd Tahir", "MBBS, UiTM", "MMC 103581"],
  null, // the one doctor who differs between the two clinics
  ["NR", "Dr. Nor Umairah binti Rahmat", "MBBS, UiTM", "MMC 92704"],
  ["ZS", "Dr. Ziad bin Sabri", "MBBS, UniKL", "MMC 101468"],
];
const withDoctor = (d) => DOCTORS.map((x) => x ?? d);

const PANELS = ["PERKESO HSP", "PEKA B40", "MARA", "MedKad", "MiCare", "PM Care", "Etiqa", "IHP Healthcare",
  "Health Metrics", "HealthConnect", "MedNefits", "Medilink Global", "Compumed", "WeCare", "e-MAS", "TNB",
  "UiTM", "Perodua", "KeTengah", "Maidam", "NIOSH", "MMC Corporation", "Swift"];

/* Panel logos (owner, 15 Dec 2026: "use their panel real logo"): media/p-<slug>.svg or
   .webp, taken from each organisation's own site or Wikimedia Commons. A panel with no
   logo file shows its name as text. */
const PANEL_SLUG = { "AIA": "aia", "PM Care": "pmcare", "TNB": "tnb", "HealthConnect": "healthconnect", "Etiqa": "etiqa",
  "MARA": "mara", "MedKad": "medkad", "MiCare": "micare", "IHP Healthcare": "ihp", "Health Metrics": "healthmetrics",
  "MedNefits": "mednefits", "Medilink Global": "medilink", "Compumed": "compumed", "WeCare": "wecare", "e-MAS": "emas",
  "UiTM": "uitm", "Perodua": "perodua", "KeTengah": "ketengah", "Maidam": "maidam", "NIOSH": "niosh",
  "MMC Corporation": "mmc", "Swift": "swift", "PERKESO HSP": "perkeso", "PEKA B40": "pekab40" };
const panelLogo = (name) => {
  const slug = PANEL_SLUG[name];
  if (!slug) return null;
  for (const ext of ["svg", "webp", "png"]) if (existsSync(join(HERE, "..", "media", `p-${slug}.${ext}`))) return `media/p-${slug}.${ext}`;
  return null;
};
const panelTile = (name, top) => {
  const src = panelLogo(name);
  if (!src) return top ? `<span class="chip chip-hot">${ic("shield")}${name}</span>` : `<span class="chip">${name}</span>`;
  return top
    ? `<span class="plogo plogo-top"><img src="${src}" alt="${esc(name)}" loading="lazy" decoding="async" /><small>${name}</small></span>`
    : `<span class="plogo" title="${esc(name)}"><img src="${src}" alt="${esc(name)}" loading="lazy" decoding="async" /></span>`;
};

/* Photos & videos from the clinics' own social pages (owner, 15 Dec 2026: "take
   videos and pictures from our facebook, instagram and tiktok and put inside
   our websites"). Files live in ./media (copied to the Paka repo on build):
   g-*.webp are stills cut from the TikTok videos, team.webp is the year-end team
   photo posted on Instagram, v-<id>.webp/.mp4 are each TikTok video's poster
   and a small 480p copy (made with yt-dlp + ffmpeg), loaded only when tapped;
   every video also links to its TikTok post. Left out on purpose: graphic
   procedure close-ups, children's faces in stills, and anything showing
   giveaways (Google restricted Dungun's reviews for incentives, Dec 2026). */
const TIKTOK = "https://www.tiktok.com/@klinikhijraadungun";
/* "Bersama Komuniti": real outreach, dates and places as shown in the clinic's
   own TikTok posts (Dec 2026 redesign, owner: "rooted to community"). Add the
   next event here, newest first; the first card is shown large. */
const EVENTS = [
  ["g-saringan.webp", ["28 Nov 2026", "28 Nov 2026"], ["Sambutan Hari Diabetes Sedunia", "World Diabetes Day"],
    ["Saringan kesihatan sebagai rakan kolaborasi PEKA B40, Perkarangan Kuarters Hospital Dungun Lama.", "Health screening as a PEKA B40 collaborator, at the old Dungun Hospital quarters grounds."]],
  ["g-sunat.webp", ["7 Dis 2026", "7 Dec 2026"], ["Jom Sunat Cuti Sekolah 2026", "School-holiday circumcision day 2026"],
    ["Hari khatan beramai-ramai untuk adik-adik, di Hijraa Dungun & Paka.", "A circumcision day for the boys of our community, at Hijraa Dungun & Paka."]],
  ["g-vaksin.webp", ["22 Okt 2026", "22 Oct 2026"], ["Program Vaksinasi Influenza", "Flu vaccination programme"],
    ["Vaksinasi untuk warga SMK Tengku Intan Zaharah, Dungun.", "Flu jabs for SMK Tengku Intan Zaharah, Dungun."]],
  ["g-osce.webp", ["Latihan berkala", "Regular training"], ["Latihan kompetensi staf (OSCE)", "Staff competency training (OSCE)"],
    ["Doktor membimbing jururawat & pembantu klinik, supaya rawatan anda sentiasa selamat.", "Doctors coach our nurses and clinic assistants, so your care stays safe."]],
  ["g-latihan.webp", ["Setiap hari", "Every day"], ["Pasukan yang saling membantu", "A team that helps each other"],
    ["Doktor, jururawat dan staf kaunter bekerja bersama, 24 jam sehari.", "Doctors, nurses and front-desk staff work together, around the clock."]],
];
const HOME_VIDEOS = [
  ["7685234044900019474", "Perkhidmatan apa ada di klinik?", "What can you get done at the clinic?"],
  ["7463034943728340242", "Khatan tanpa takut — 2 juta tontonan", "Fear-free circumcision — 2 million views"],
  ["7717602359664184584", "Jom Sunat Cuti Sekolah 2026", "School-holiday circumcision 2026"],
  ["7684939487054466322", "Medical checkup untuk belajar & bekerja", "Medical check-ups for study & work"],
  ["7700487418578734357", "Program vaksinasi di sekolah", "Vaccination programme at a school"],
  ["7698684176060435732", "Latihan kompetensi staf (OSCE)", "Staff competency training (OSCE)"],
];

const SITES = {
  dungun: {
    out: join(HERE, "..", "index.html"),
    head: "head-dungun.html",
    url: "https://hijraadungun.github.io/",
    branch: "Dungun",
    town: "Kuala Dungun",
    name: "Klinik Hijraa 24 Jam Dungun",
    phone: "013-9237548", tel: "+60139237548",
    email: "hijraadungunhealthcare@gmail.com",
    chat: "https://team-crm-one.vercel.app/chat/dungun?src=website",
    directions: "https://www.google.com/maps/dir/?api=1&destination=Klinik+Hijraa+24+Jam+Dungun",
    maps: "https://www.google.com/maps?q=Klinik+Hijraa+24+Jam+Dungun",
    mapEmbed: "https://www.google.com/maps?q=Klinik+Hijraa+24+Jam+Dungun,+Jalan+Paka,+23000+Kuala+Dungun,+Terengganu&output=embed",
    address: ["2785 & 2786 Tingkat Bawah Batu, 48, Jalan Paka, 23000 Kuala Dungun, Terengganu",
      "2785 & 2786 Ground Floor Batu, 48, Jalan Paka, 23000 Kuala Dungun, Terengganu"],
    key: "dungun", // its entry in reviews.json (Google rating/reviews, synced daily)
    since: ["Sejak 5 Mei 2022", "Since 5 May 2022"],
    group: ["Cawangan ke-4 Hijraa Group", "Hijraa Group's 4th branch"],
    root: ["Menjaga keluarga Dungun sejak 2022", "Caring for Dungun families since 2022"],
    stamp: ["Bersama Dungun sejak 2022", "With Dungun since 2022"],
    // hero slideshow (owner, 15 Dec 2026: photos change all the time; no small inset photo)
    heroImgs: [["g-saringan.webp", "Saringan kesihatan oleh pasukan Hijraa di Dungun"],
      ["g-vaksin.webp", "Program vaksinasi influenza di sekolah"],
      ["g-sunat.webp", "Ruang Jom Sunat di Klinik Hijraa"],
      ["g-osce.webp", "Latihan kompetensi staf Hijraa"],
      ["g-latihan.webp", "Doktor dan jururawat Hijraa berlatih bersama"],
      ["g-doktor.webp", "Pasukan Klinik Hijraa"]],
    about: ["Klinik Hijraa 24 Jam Dungun ialah cawangan ke-4 Hijraa Group, beroperasi sejak 5 Mei 2022. Kami menyediakan rawatan perubatan yang menyeluruh, mesra dan berpatutan untuk keluarga di Dungun, Paka dan sekitarnya — pada bila-bila masa.",
      "Klinik Hijraa 24 Jam Dungun is the 4th branch of Hijraa Group, operating since 5 May 2022. We provide comprehensive, friendly and affordable medical care for families in Dungun, Paka and the surrounding areas — any time of day."],
    // the panels most patients use here (owner, 15 Dec 2026); PERKESO and PEKA B40 are the
    // least used at both clinics, so they stay listed but are not highlighted
    topPanels: ["PM Care", "TNB", "HealthConnect", "Etiqa"],
    panelPoint: ["PM Care, TNB, HealthConnect, Etiqa dan lebih 25 panel insurans & korporat lain.",
      "PM Care, TNB, HealthConnect, Etiqa and 25+ other insurance & corporate panels."],
    familyDesc: ["Perancang keluarga & saringan bayi", "Family planning & infant screening"],
    extraServices: [],
    footAbout: ["Klinik perubatan 24 jam di Kuala Dungun, Terengganu. Cawangan ke-4 Hijraa Group. Rawatan menyeluruh, mesra dan berpatutan untuk seluruh keluarga.",
      "A 24-hour medical clinic in Kuala Dungun, Terengganu. The 4th branch of Hijraa Group. Comprehensive, friendly and affordable care for the whole family."],
    social: [["facebook", "Facebook", "https://www.facebook.com/klinikhijraadungun/"],
      ["instagram", "Instagram", "https://www.instagram.com/klinikhijraadungun/"],
      ["tiktok", "TikTok", TIKTOK]],
    doctors: withDoctor(["NS", "Dr. Nadiah binti Mohd Shah", "MBBCh, Alexandria", "MMC 83363"]),
    // nearby towns, for people (and searches) from around the district
    areas: {
      text: ["Kami menerima pesakit dari seluruh daerah Dungun.", "We welcome patients from across the Dungun district."],
      list: ["Kuala Dungun", "Sura", "Kuala Abang", "Rantau Abang", "Bukit Besi", "Ketengah Jaya", "Paka"],
    },
    legal: null,
    sister: { name: "Klinik Hijraa 24 Jam Paka", url: "https://hijraapaka.github.io/", place: "Jalan Santong, Taman Johan, 23100 Paka" },
    faqs: [
      [["Adakah Klinik Hijraa Dungun buka 24 jam?", "Ya. Kami beroperasi 24 jam sehari, 7 hari seminggu, termasuk hujung minggu dan cuti umum. Pesakit walk-in dialu-alukan pada bila-bila masa tanpa temujanji."],
        ["Is Klinik Hijraa Dungun open 24 hours?", "Yes. We operate 24 hours a day, 7 days a week, including weekends and public holidays. Walk-in patients are welcome any time without an appointment."]],
      [["Di manakah lokasi klinik?", "Kami terletak di 2785 & 2786 Tingkat Bawah Batu, 48, Jalan Paka, 23000 Kuala Dungun, Terengganu — berhampiran pusat bandar Dungun."],
        ["Where is the clinic located?", "We are located at 2785 & 2786 Ground Floor Batu, 48, Jalan Paka, 23000 Kuala Dungun, Terengganu — near Dungun town centre."]],
      [["Apakah perkhidmatan yang ditawarkan?", "Rawatan kecemasan & am 24 jam, X-Ray, ultrasound, ECG, nebuliser, IV drip, rawatan luka, khatan, pembedahan kecil, vaksinasi, saringan kesihatan, ujian alahan, perancang keluarga, pembersihan telinga, saringan jaundis bayi dan house call (rawatan di rumah)."],
        ["What services do you offer?", "24-hour emergency & general care, X-Ray, ultrasound, ECG, nebuliser, IV drip, wound care, circumcision, minor surgery, vaccination, health screening, allergy testing, family planning, ear cleaning, neonatal jaundice screening and house calls."]],
      [["Adakah klinik menerima panel insurans dan korporat?", "Ya. Panel yang paling kerap digunakan di klinik kami ialah PM Care, TNB, HealthConnect dan Etiqa. Kami juga menerima MARA, MedKad, MiCare, IHP Healthcare, PERKESO HSP, PEKA B40 dan banyak lagi — lebih 30 panel kesemuanya."],
        ["Do you accept insurance and corporate panels?", "Yes. The panels our patients use most are PM Care, TNB, HealthConnect and Etiqa. We also accept MARA, MedKad, MiCare, IHP Healthcare, PERKESO HSP, PEKA B40 and more — 30+ panels in all."]],
      [["Bolehkah buat khatan di sini?", "Ya, perkhidmatan khatan disediakan oleh doktor kami. Hubungi 013-9237548 atau chat dengan kami untuk temujanji."],
        ["Can I get circumcision done here?", "Yes, circumcision is performed by our doctors. Call 013-9237548 or chat with us to book."]],
      [["Adakah perkhidmatan house call (rawatan di rumah)?", "Ya. Kami menyediakan house call termasuk pemeriksaan doktor, pemasangan IV drip, rawatan luka dan penjagaan di rumah. Chat dengan kami untuk maklumat lanjut."],
        ["Do you offer house calls (home treatment)?", "Yes. We offer house calls including doctor examination, IV drip, wound care and home care. Chat with us for details."]],
      [["Bagaimana cara membuat temujanji?", "Telefon 013-9237548 atau chat dengan kami, atau e-mel hijraadungunhealthcare@gmail.com. Walk-in juga dialu-alukan 24 jam."],
        ["How do I make an appointment?", "Call 013-9237548 or chat with us, or email hijraadungunhealthcare@gmail.com. Walk-ins are also welcome 24 hours."]],
    ],
  },

  paka: {
    out: join(HERE, "..", "..", "hijraapaka.github.io", "index.html"),
    head: "head-paka.html",
    url: "https://hijraapaka.github.io/",
    branch: "Paka",
    town: "Paka",
    name: "Klinik Hijraa 24 Jam Paka",
    phone: "018-5925343", tel: "+60185925343",
    email: "hijraapakahealthcare@gmail.com",
    chat: "https://team-crm-one.vercel.app/chat/paka?src=website",
    directions: "https://www.google.com/maps/dir/?api=1&destination=Klinik+Hijraa+24+Jam+Paka",
    maps: "https://maps.app.goo.gl/PVsaWz3e9Ua4Wf9q7",
    mapEmbed: "https://www.google.com/maps?q=Klinik%20Hijraa%2024%20Jam%20Paka%2C%20Jalan%20Santong%2C%2023100%20Paka%2C%20Terengganu&output=embed",
    address: ["PT 9209 & 9210, Tingkat Bawah & Atas, Taman Johan, Jalan Santong, 23100 Paka, Terengganu",
      "PT 9209 & 9210, Ground & First Floor, Taman Johan, Jalan Santong, 23100 Paka, Terengganu"],
    key: "paka",
    since: ["Dibuka 5 Januari 2025", "Opened 5 January 2025"],
    group: ["Rangkaian Hijraa Group", "Part of Hijraa Group"],
    root: ["Menjaga keluarga Paka sejak 2025", "Caring for Paka families since 2025"],
    stamp: ["Bersama Paka sejak 2025", "With Paka since 2025"],
    heroImgs: [["g-latihan.webp", "Doktor dan jururawat Hijraa berlatih bersama"],
      ["g-osce.webp", "Latihan kompetensi staf Hijraa"],
      ["g-sunat.webp", "Ruang Jom Sunat di Klinik Hijraa"],
      ["g-saringan.webp", "Saringan kesihatan oleh pasukan Hijraa"],
      ["g-vaksin.webp", "Program vaksinasi influenza di sekolah"],
      ["g-doktor.webp", "Pasukan Klinik Hijraa"]],
    about: ["Klinik Hijraa 24 Jam Paka ialah sebahagian daripada rangkaian Hijraa Group, dibuka pada 5 Januari 2025. Kami menyediakan rawatan perubatan yang menyeluruh, mesra dan berpatutan untuk keluarga di Paka, Kertih, Kijal, Dungun dan sekitarnya — pada bila-bila masa.",
      "Klinik Hijraa 24 Jam Paka is part of the Hijraa Group network, opened on 5 January 2025. We provide comprehensive, friendly and affordable medical care for families in Paka, Kertih, Kijal, Dungun and the surrounding areas — at any time."],
    topPanels: ["AIA", "PM Care", "TNB", "HealthConnect"],
    panelPoint: ["AIA, PM Care, TNB, HealthConnect dan lebih 30 panel insurans & korporat lain.",
      "AIA, PM Care, TNB, HealthConnect and 30+ other insurance & corporate panels."],
    familyDesc: ["Perancang keluarga, buku pink & saringan bayi", "Family planning, pink book & infant screening"],
    extraServices: [["Buka buku pink", "Antenatal booking"]],
    footAbout: ["Klinik perubatan 24 jam di Paka, Terengganu. Sebahagian daripada rangkaian Hijraa Group. Rawatan menyeluruh, mesra dan berpatutan untuk seluruh keluarga.",
      "A 24-hour medical clinic in Paka, Terengganu. Part of the Hijraa Group network. Comprehensive, friendly and affordable care for the whole family."],
    social: [["facebook", "Facebook", "https://www.facebook.com/profile.php?id=61585001010235"],
      ["instagram", "Instagram", "https://www.instagram.com/hijraapaka"],
      ["tiktok", "TikTok", TIKTOK]],
    doctors: withDoctor(["SA", "Dr. Sakinah binti Aduka", "MD, UMS", "MMC 89172"]),
    areas: {
      text: ["Kami menerima pesakit dari seluruh daerah Dungun dan Kemaman.", "We welcome patients from across the Dungun and Kemaman districts."],
      list: ["Paka", "Kertih", "Kijal", "Kemasik", "Rantau Abang", "Dungun"],
    },
    legal: "HIJRAA PAKA HEALTHCARE SDN. BHD. (1565872-D)",
    sister: { name: "Klinik Hijraa 24 Jam Dungun", url: "https://hijraadungun.github.io/", place: "Jalan Paka, 23000 Kuala Dungun" },
    faqs: [
      [["Adakah Klinik Hijraa Paka buka 24 jam?", "Ya. Kami beroperasi 24 jam sehari, 7 hari seminggu, termasuk hujung minggu dan cuti umum. Pesakit walk-in dialu-alukan pada bila-bila masa tanpa temujanji."],
        ["Is Klinik Hijraa Paka open 24 hours?", "Yes. We operate 24 hours a day, 7 days a week, including weekends and public holidays. Walk-in patients are welcome any time without an appointment."]],
      [["Di manakah lokasi klinik?", "Kami terletak di PT 9209 & 9210, Tingkat Bawah & Atas, Taman Johan, Jalan Santong, 23100 Paka, Terengganu."],
        ["Where is the clinic located?", "We are located at PT 9209 & 9210, Ground & First Floor, Taman Johan, Jalan Santong, 23100 Paka, Terengganu."]],
      [["Apakah perkhidmatan yang ditawarkan?", "Rawatan kecemasan & am 24 jam, X-Ray, ultrasound, ECG, nebuliser, IV drip, rawatan luka, khatan, pembedahan kecil, vaksinasi, saringan kesihatan, ujian alahan, perancang keluarga, pembersihan telinga, saringan jaundis bayi, buka buku pink dan house call."],
        ["What services are offered?", "24-hour emergency & general care, X-Ray, ultrasound, ECG, nebuliser, IV drip, wound care, circumcision, minor surgery, vaccination, health screening, allergy testing, family planning, ear cleaning, infant jaundice screening, antenatal booking and house calls."]],
      [["Adakah klinik menerima panel insurans dan korporat?", "Ya. Panel yang paling kerap digunakan di klinik kami ialah AIA, PM Care, TNB dan HealthConnect. Kami juga menerima Etiqa, MARA, MedKad, MiCare, IHP Healthcare, PERKESO HSP, PEKA B40 dan banyak lagi — lebih 30 panel kesemuanya."],
        ["Do you accept insurance and corporate panels?", "Yes. The panels our patients use most are AIA, PM Care, TNB and HealthConnect. We also accept Etiqa, MARA, MedKad, MiCare, IHP Healthcare, PERKESO HSP, PEKA B40 and many more — 30+ panels in all."]],
      [["Bolehkah buat khatan di sini?", "Ya, perkhidmatan khatan disediakan oleh doktor kami. Hubungi 018-5925343 atau chat dengan kami untuk temujanji."],
        ["Can circumcision be done here?", "Yes, circumcision is performed by our doctors. Call 018-5925343 or chat with us to make an appointment."]],
      [["Adakah perkhidmatan house call (rawatan di rumah)?", "Ya. Kami menyediakan house call termasuk pemeriksaan doktor, pemasangan IV drip, rawatan luka dan penjagaan di rumah. Chat dengan kami untuk maklumat lanjut."],
        ["Do you offer house calls (home treatment)?", "Yes. We provide house calls including doctor examination, IV drip, wound care and home care. Chat with us for more information."]],
      [["Bagaimana cara membuat temujanji?", "Telefon 018-5925343 atau chat dengan kami, atau e-mel hijraapakahealthcare@gmail.com. Walk-in juga dialu-alukan 24 jam."],
        ["How do I make an appointment?", "Call 018-5925343 or chat with us, or email hijraapakahealthcare@gmail.com. Walk-ins are also welcome 24 hours."]],
      [["Adakah terdapat doktor wanita di klinik?", "Ya. Pasukan kami termasuk doktor wanita berdaftar MMC untuk pemeriksaan dan rawatan yang memerlukan doktor wanita. Doktor bertugas bergilir 24 jam — chat dengan kami untuk menyemak ketersediaan."],
        ["Is there a female doctor at the clinic?", "Yes. Our team includes MMC-registered female doctors for examinations and treatments that require one. Doctors work in shifts around the clock — chat with us to check availability."]],
      [["Kawasan mana yang dilayani klinik?", "Kami melayani pesakit dari Paka, Kertih, Kijal, Kemasik, Rantau Abang, Dungun dan kawasan sekitarnya di Terengganu."],
        ["Which areas does the clinic serve?", "We serve patients from Paka, Kertih, Kijal, Kemasik, Rantau Abang, Dungun and the surrounding areas in Terengganu."]],
    ],
  },
};

/* ─────────────────────────────── helpers ─────────────────────────────── */

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Bilingual text: Bahasa Melayu in the page (what Google reads), English
 *  swapped in by the BM/EN switch. */
const t = (ms, en, tag = "span", attrs = "") => `<${tag}${attrs ? " " + attrs : ""} data-en="${esc(en)}">${esc(ms)}</${tag}>`;
/** Same, for strings that carry markup (<b>, <em>). */
const th = (ms, en, tag = "span", attrs = "") => `<${tag}${attrs ? " " + attrs : ""} data-en-html="${esc(en)}">${ms}</${tag}>`;
const ic = (id, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* Google rating and review count. reviews.json is refreshed daily from Google
   (_build/reviews.mjs, GitHub Action) and read again by every visitor's browser,
   so the figures baked in here are only the starting point. */
const REVIEWS_URL = process.env.REVIEWS_URL || "https://hijraadungun.github.io/reviews.json"; // override only for local previews
const GR = JSON.parse(readFileSync(join(HERE, "..", "reviews.json"), "utf8"));
const grRating = (s) => `<span data-gr="rating">${GR[s.key].rating.toFixed(1)}</span>`;
const grCount = (s) => `<span data-gr="count">${GR[s.key].count.toLocaleString("en-US")}</span>`;

/* "Terkini": the marketing team's newest Facebook / Instagram / TikTok posts.
   A daily OpenBot routine adds them to ../social.json with _build/social.mjs;
   every visitor's browser reads that file again (both sites, from this repo),
   so the cards baked in here are only the starting point. */
const SOCIAL_URL = process.env.SOCIAL_URL || "https://hijraadungun.github.io/social.json"; // override only for local previews
const SOCIAL_IMG = SOCIAL_URL.replace(/social\.json$/, "social/");
const SOC = existsSync(join(HERE, "..", "social.json")) ? JSON.parse(readFileSync(join(HERE, "..", "social.json"), "utf8")) : { posts: [] };
const SOC_NAME = { tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook" };
const MON = [["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"],
  ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]];
const socDate = (iso, en) => { const d = new Date(new Date(iso).getTime() + 8 * 36e5); return `${d.getUTCDate()} ${MON[en ? 1 : 0][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const socCard = (p) => `<a class="so-card" href="${esc(p.url)}" target="_blank" rel="noopener">
        <span class="so-img"><img src="${SOCIAL_IMG}${esc(p.image)}" width="480" height="600" loading="lazy" decoding="async" alt="" />${p.video ? `<video class="reel-prev" data-src="${SOCIAL_IMG}${esc(p.video)}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>` : ""}<span class="so-badge">${ic(p.platform)}${SOC_NAME[p.platform]}</span></span>
        <span class="so-body"><span class="so-meta">${t(socDate(p.date), socDate(p.date, true))}</span><span class="so-text">${esc(p.text)}</span></span>
      </a>`;

const ICONS = {
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  nav: '<path d="M3 11 22 2l-9 19-2-8-8-2z"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  badge: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
  siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1z"/><path d="M21 12h1"/><path d="M18.5 4.5 18 5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.93 4.93.71.71"/><path d="M12 12v6"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  shieldplus: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M9 12h6"/><path d="M12 9v6"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  syringe: '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  hospital: '<path d="M12 6v4"/><path d="M14 14h-4"/><path d="M14 18h-4"/><path d="M14 8h-4"/><path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18"/>',
  instagram: '<rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  // filled icons carry their own fill so they ignore the stroke style
  star: '<path fill="currentColor" stroke="none" d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.12 5.11a.56.56 0 0 0 .48.35l5.52.44a.56.56 0 0 1 .32.99l-4.2 3.6a.56.56 0 0 0-.19.56l1.29 5.38a.56.56 0 0 1-.84.61l-4.72-2.88a.56.56 0 0 0-.59 0l-4.72 2.88a.56.56 0 0 1-.84-.61l1.28-5.38a.56.56 0 0 0-.18-.56l-4.2-3.6a.56.56 0 0 1 .32-.99l5.52-.44a.56.56 0 0 0 .48-.35z"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  tiktok: '<path d="M14 3v12a4 4 0 1 1-4-4"/><path d="M14 3a5 5 0 0 0 5 5"/>',
  play: '<path fill="currentColor" stroke="none" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>',
  // the clinic's chat: WhatsApp-like bubble with a medical cross (never WhatsApp's own mark)
  chat: '<path d="M12 2.5c-5.2 0-9.4 4-9.4 8.9 0 1.8.6 3.5 1.6 4.9L3.2 21l4.8-1.5c1.2.6 2.6 1 4 1 5.2 0 9.4-4 9.4-8.9S17.2 2.5 12 2.5z"/><path fill="currentColor" stroke="none" d="M10.9 7.5h2.2v2.8h2.8v2.2h-2.8v2.8h-2.2v-2.8H8.1v-2.2h2.8z"/>',
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONS)
  .map(([id, p]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${p}</symbol>`).join("")}</svg>`;

/** A clinic video, hosted here (media/v-<id>.mp4, ~0.5–3 MB, 480p). The poster
 *  links to the TikTok post (works without JavaScript); the page script swaps
 *  in the video and plays it on tap, so nothing downloads until then. TikTok's
 *  own embed player only shows a "watch on TikTok" screen (tested 15 Dec 2026),
 *  so it is not used. `pre` = path to the site root. */
/* Reels feel (owner, 20 Dec 2026: "move like reels"): a silent 6-second loop
   (media/p-<id>.mp4, ~0.1 MB) plays by itself while the card is on screen;
   tapping still plays the full video with sound. */
const videoCard = ([id, ms, en], pre = "", n = 0) => `<figure class="vid rv" style="--d:${n % 4}">
        <a class="vid-play" href="${TIKTOK}/video/${id}" target="_blank" rel="noopener" data-v="${pre}media/v-${id}.mp4" aria-label="${esc(`Main video: ${ms}`)}">
          <img src="${pre}media/v-${id}.webp" width="360" height="640" loading="lazy" decoding="async" alt="${esc(ms)}" />
          <video class="reel-prev" data-src="${pre}media/p-${id}.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
          <span class="vid-btn" aria-hidden="true">${ic("play")}</span>
          <span class="reel-snd" aria-hidden="true">${ic("play")}${t("Ketik untuk bunyi", "Tap for sound")}</span>
        </a>
        <figcaption>${t(ms, en)} <a class="vid-tt" href="${TIKTOK}/video/${id}" target="_blank" rel="noopener">${ic("tiktok")}TikTok</a></figcaption>
      </figure>`;
const videoSection = (videos, pre = "", soft = false, head = ["Tonton di TikTok", "Watch on TikTok", "Lihat sendiri suasana dan rawatan di klinik kami.", "See our clinic and care for yourself."]) => `<section class="sec${soft ? " sec-soft" : ""}" id="video">
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Video", "Videos", "span", 'class="eyebrow"')}
      ${t(head[0], head[1], "h2", 'class="h2"')}
      ${t(head[2], head[3], "p", 'class="intro"')}
    </div>
    <div class="vid-grid${videos.length > 3 ? " v6" : ""}">
      ${videos.map((v, n) => videoCard(v, pre, n)).join("\n      ")}
    </div>
    <p class="vid-more rv"><a class="btn btn-line" href="${TIKTOK}" target="_blank" rel="noopener">${ic("tiktok")}${t("Lagi video di TikTok", "More videos on TikTok")}</a></p>
  </div>
</section>`;

/** A sea wave between sections (the coast of Dungun & Paka). */
const WAVE = (cls) => `<svg class="wave ${cls}" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 70V38C120 18 240 8 360 14s240 30 360 30 240-26 360-30 240 8 360 24v32z"/></svg>`;

/* ─────────────────────────────── the page ─────────────────────────────── */

function page(s) {
  const g = GR[s.key];
  const head = readFileSync(join(HERE, s.head), "utf8").trim()
    .replaceAll("{{RATING}}", g.rating.toFixed(1)).replaceAll("{{COUNT}}", g.count.toLocaleString("en-US"))
    .replaceAll("{{COUNT_RAW}}", String(g.count));
  const SERVICES = [
    ["siren", "Rawatan Kecemasan", "Emergency Care", "Penjagaan kecemasan & am 24 jam", "24-hour emergency & general care", "red"],
    ["scan", "X-Ray & Ultrasound", "X-Ray & Ultrasound", "Pengimejan diagnostik di tempat", "On-site diagnostic imaging"],
    ["pulse", "ECG & Saringan", "ECG & Screening", "Pemeriksaan jantung & kesihatan", "Heart & health check-ups"],
    ["drop", "IV Drip & Nebuliser", "IV Drip & Nebuliser", "Rawatan cecair & pernafasan", "Fluid & respiratory treatment"],
    ["shieldplus", "Khatan", "Circumcision", "Khatan oleh doktor terlatih", "Circumcision by trained doctors"],
    ["home", "House Call", "House Call", "Rawatan doktor di rumah anda", "Doctor treatment at your home"],
    ["syringe", "Vaksinasi & Luka", "Vaccination & Wounds", "Imunisasi & rawatan luka", "Immunisation & wound care"],
    ["users", "Kesihatan Keluarga", "Family Health", s.familyDesc[0], s.familyDesc[1]],
  ];
  const ALSO = [["Pembedahan kecil", "Minor surgery"], ["Rawatan luka", "Wound care"], ["Saringan kesihatan", "Health screening"],
    ["Ujian alahan", "Allergy testing"], ["Pembersihan telinga", "Ear cleaning"], ["Perancang keluarga", "Family planning"],
    ["Saringan jaundis bayi", "Neonatal jaundice screening"], ...s.extraServices];
  const NAV = [["#services", "Perkhidmatan", "Services"], ["#doctors", "Doktor", "Doctors"], ["#komuniti", "Komuniti", "Community"],
    ["#panels", "Panel", "Panels"], ["#faq", "Soalan Lazim", "FAQ"], ["#location", "Lokasi", "Location"]];
  const logo = (cls, h) => `<img class="${cls}" src="logo-hijraa.png" width="${Math.round(h * 183 / 132)}" height="${h}" alt="${esc(s.name)}" />`;
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="ms" data-clinic="${s.key}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<!-- Generated by _build/build.mjs in the hijraadungun.github.io repo — edit there and rebuild. -->

${head}
${analytics()}
<meta name="theme-color" content="#ffffff" />
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png" />
<link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png" />
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png" />
<link rel="apple-touch-icon" href="apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<script>document.documentElement.classList.add('js')</script>
<style>${CSS}${SVC_CSS}</style>
</head>
<body>
<a class="skip" href="#main">${t("Langkau ke kandungan", "Skip to content")}</a>
${sprite}

<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    <a class="logo lockup" href="#top" aria-label="${esc(s.name)}">${logo("logo-img", 40)}<span class="lk" aria-hidden="true">${s.branch.toUpperCase()}</span></a>
    <nav class="nav" aria-label="Utama">
      ${NAV.map(([h, ms, en]) => t(ms, en, "a", `href="${h}"`)).join("\n      ")}
    </nav>
    <div class="hdr-act">
      <div class="lang" role="group" aria-label="Bahasa / Language">
        <button type="button" data-lang="ms" aria-pressed="true">BM</button><button type="button" data-lang="en" aria-pressed="false">EN</button>
      </div>
      <a class="btn btn-brand hdr-call" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
      <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${ic("menu")}</button>
    </div>
  </div>
</header>
<div class="sheet" id="menu" hidden>
  <nav aria-label="Menu">
    ${[["#about", "Tentang", "About"], ...NAV].map(([h, ms, en]) => `<a class="sheet-link" href="${h}">${t(ms, en)}${ic("arrow")}</a>`).join("\n    ")}
  </nav>
  <div class="sheet-cta">
    <a class="btn btn-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
    <a class="btn btn-line" href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
  </div>
</div>

<main id="main">

<!-- ═══ HERO ═══ -->
<section class="hero" id="top">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="status"><span class="dot"></span>${t("Buka sekarang · 24 jam, setiap hari", "Open now · 24 hours, every day")}</span>
      ${t(s.root[0], s.root[1], "p", 'class="kicker"')}
      <h1>${th("Klinik <em>24 Jam</em> di", "<em>24-Hour</em> Clinic in")} <span class="town">${s.town}</span></h1>
      ${t(`Klinik Perubatan Hijraa 24 Jam ${s.branch} — klinik 24/7 yang boleh diharap, dengan doktor sentiasa ada pada bila-bila masa, siang atau malam. Kecemasan, X-Ray, ultrasound, khatan, house call dan banyak lagi. Walk-in dialu-alukan.`,
        `Hijraa 24-Hour Medical Clinic, ${s.branch} — a reliable 24/7 clinic with doctors available at all times, day or night. Emergencies, X-Ray, ultrasound, circumcision, house calls and more. Walk-ins welcome.`, "p", 'class="lead"')}
      <div class="cta-row">
        <a class="btn btn-chat btn-lg" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
        <a class="btn btn-line btn-lg" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
      </div>
      <ul class="proof">
        <li><span class="stars" aria-hidden="true">${ic("star").repeat(5)}</span><a class="gr-link" href="#ulasan"><b>${grRating(s)}</b> · ${grCount(s)} ${t("ulasan Google", "Google reviews")}</a></li>
        <li>${ic("shield")}${t(`Panel ${s.topPanels.join(", ")}`, `${s.topPanels.join(", ")} panels`)}</li>
        <li>${ic("badge")}${t("7 doktor berdaftar MMC", "7 MMC-registered doctors")}</li>
      </ul>
    </div>

    <div class="hero-art">
      <figure class="arch">${s.heroImgs.map(([f, alt], n) => n === 0
        ? `<img class="on" src="media/${f}" width="576" height="690" fetchpriority="high" decoding="async" alt="${esc(alt)}" />`
        : `<img src="media/${f}" width="576" height="690" decoding="async" alt="${esc(alt)}" />`).join("")}</figure>
      <span class="float-badge fb-1">${ic("star")}<b>${grRating(s)}</b> · ${grCount(s)} Google</span>
      <span class="float-badge fb-2">${ic("users")}${t(s.stamp[0], s.stamp[1])}</span>
    </div>
  </div>
  <div class="band" aria-hidden="true"></div>
</section>

<!-- ═══ QUICK FACTS ═══ -->
<div class="wrap stats" aria-label="Ringkasan">
  <div class="stats-card">
    <div class="stat"><b>24/7</b>${t("Buka setiap hari, termasuk cuti umum", "Open every day, including public holidays")}</div>
    <div class="stat"><b>${grRating(s)}<small>★</small></b>${grCount(s)} ${t("ulasan Google", "Google reviews")}</div>
    <div class="stat"><b>30+</b>${t("Panel insurans & korporat", "Insurance & corporate panels")}</div>
    <div class="stat"><b>7</b>${t("Doktor berdaftar MMC", "MMC-registered doctors")}</div>
  </div>
</div>

<!-- ═══ ABOUT: the team, then the story ═══ -->
<section class="sec" id="about">
  <div class="wrap">
    <figure class="team-hero rv">
      <img src="media/team.webp" width="990" height="385" loading="lazy" decoding="async" alt="${esc("Pasukan Klinik Hijraa Dungun & Paka")}" />
      ${t("Pasukan Hijraa Dungun & Paka — jamuan akhir tahun, Disember 2026", "The Hijraa Dungun & Paka team — year-end gathering, December 2026", "figcaption")}
      ${t(s.stamp[0], s.stamp[1], "span", 'class="stamp" aria-hidden="true"')}
    </figure>
    <div class="about-grid">
      <div class="rv">
        ${t("Tentang Kami", "About Us", "span", 'class="eyebrow"')}
        ${th("Klinik 24/7 yang boleh diharap — <em>doktor sentiasa ada</em>", "A reliable 24/7 clinic — <em>doctors on duty at all times</em>", "h2", 'class="h2"')}
      </div>
      <div class="rv" style="--d:1">
        ${t(s.about[0], s.about[1], "p", 'class="intro"')}
        <ul class="checks">
          <li><span class="ck">${ic("check")}</span><p>${t("Buka 24 jam setiap hari.", "Open 24 hours, every day.", "b")} ${t("Termasuk hujung minggu & cuti umum — tiada temujanji diperlukan.", "Including weekends & public holidays — no appointment needed.")}</p></li>
          <li><span class="ck">${ic("check")}</span><p>${t("Kemudahan diagnostik di tempat.", "On-site diagnostics.", "b")} ${t("X-Ray, ultrasound dan ECG untuk diagnosis pantas & tepat.", "X-Ray, ultrasound and ECG for fast, accurate diagnosis.")}</p></li>
          <li><span class="ck">${ic("check")}</span><p>${t("Diterima oleh banyak panel.", "Accepted by many panels.", "b")} ${t(s.panelPoint[0], s.panelPoint[1])}</p></li>
          <li><span class="ck">${ic("check")}</span><p>${t("Turun padang bersama komuniti.", "Out in the community.", "b")} ${t("Saringan kesihatan, vaksinasi di sekolah dan program khatan untuk keluarga setempat.", "Health screenings, school vaccinations and circumcision days for local families.")}</p></li>
        </ul>
        <a class="text-link" href="#komuniti">${t("Lihat aktiviti komuniti kami", "See our community work")}${ic("arrow")}</a>
      </div>
    </div>
  </div>
</section>

<!-- ═══ SERVICES ═══ -->
<section class="sec sec-soft" id="services">
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Perkhidmatan", "Services", "span", 'class="eyebrow"')}
      ${th("Rawatan lengkap di bawah <em>satu bumbung</em>", "Complete care under <em>one roof</em>", "h2", 'class="h2"')}
      ${t("Daripada kecemasan hingga saringan kesihatan, kami menyediakan pelbagai perkhidmatan perubatan untuk seluruh keluarga.",
        "From emergencies to health screening, we offer a wide range of medical services for the whole family.", "p", 'class="intro"')}
    </div>
    <div class="svc-grid">
      ${SERVICES.map(([i, tm, te, dm, de, tone], n) => `<article class="svc${tone ? " " + tone : ""} rv" style="--d:${n % 4}">
        <span class="svc-ic">${ic(i)}</span>
        ${t(tm, te, "h3")}
        ${t(dm, de, "p")}
      </article>`).join("\n      ")}
    </div>
    <div class="also rv">
      ${t("Juga disediakan:", "Also available:", "span", 'class="also-l"')}
      ${ALSO.map(([m, e]) => t(m, e, "span", 'class="chip"')).join("\n      ")}
    </div>
    ${serviceLinks(s)}
  </div>
</section>

<!-- ═══ COMMUNITY ═══ -->
<section class="sec" id="komuniti">
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Bersama Komuniti", "In the Community", "span", 'class="eyebrow"')}
      ${th("Turun padang, <em>bukan sekadar</em> di klinik", "Out in town, <em>not just</em> in the clinic", "h2", 'class="h2"')}
      ${t("Kami membesar bersama Dungun dan Paka — di sekolah, di padang dan di majlis komuniti.",
        "We grow with Dungun and Paka — at schools, on the field and at community events.", "p", 'class="intro"')}
    </div>
    <div class="com-grid">
      ${EVENTS.map(([img, [dm, de], [hm, he], [pm, pe]], n) => `<article class="com rv" style="--d:${n % 3}">
        <div class="com-img"><img src="media/${img}" width="576" height="690" loading="lazy" decoding="async" alt="${esc(hm)}" /></div>
        <div class="com-body">${t(dm, de, "span", 'class="com-date"')}${t(hm, he, "h3")}${t(pm, pe, "p")}</div>
      </article>`).join("\n      ")}
    </div>
    <div class="follow rv">
      ${t("Ikuti aktiviti kami:", "Follow what we do:", "span", 'class="also-l"')}
      ${s.social.map(([i, label, url]) => `<a class="chip" href="${url}" target="_blank" rel="noopener">${ic(i)}${label}</a>`).join("\n      ")}
    </div>
  </div>
</section>

<!-- ═══ LATEST POSTS: live from social.json (the marketing team's Facebook / Instagram / TikTok) ═══ -->
<section class="sec sec-soft" id="terkini"${SOC.posts.some((p) => p.sites.includes(s.key)) ? "" : " hidden"}>
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Terkini", "Latest", "span", 'class="eyebrow"')}
      ${th("Apa <em>baru</em> di Hijraa", "What's <em>new</em> at Hijraa", "h2", 'class="h2"')}
      ${t("Hantaran terbaru kami di Facebook, Instagram dan TikTok.", "Our newest posts on Facebook, Instagram and TikTok.", "p", 'class="intro"')}
    </div>
    <div class="so-list" data-so="list">
      ${SOC.posts.filter((p) => p.sites.includes(s.key)).slice(0, 8).map(socCard).join("\n      ")}
    </div>
  </div>
</section>

<!-- ═══ VIDEO (deep-sea band) ═══ -->
<div class="sea">
  ${WAVE("wave-top")}
  ${videoSection(HOME_VIDEOS)}
  ${WAVE("wave-bot")}
</div>

<!-- ═══ DOCTORS ═══ -->
<section class="sec" id="doctors">
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Pasukan Kami", "Our Team", "span", 'class="eyebrow"')}
      ${th("Berjumpa <em>doktor</em> kami", "Meet our <em>doctors</em>", "h2", 'class="h2"')}
      ${t("Pasukan 7 doktor perubatan berdaftar dengan Majlis Perubatan Malaysia (MMC), bersedia membantu anda sepanjang masa.",
        "A team of 7 doctors registered with the Malaysian Medical Council (MMC), ready to help you around the clock.", "p", 'class="intro"')}
    </div>
    <div class="doc-grid">
      ${s.doctors.map(([ini, name, deg, mmc], n) => `<article class="doc rv" style="--d:${n % 4}">
        <span class="doc-av av${n % 4}" aria-hidden="true">${ini}</span>
        <div><h3>${name}</h3><p>${deg}</p><span class="mmc">${ic("badge")}${mmc}</span></div>
      </article>`).join("\n      ")}
      <article class="doc doc-more rv" style="--d:3">
        <span class="doc-av" aria-hidden="true">${ic("users")}</span>
        <div>${t("+ Pasukan jururawat & sokongan terlatih", "+ Trained nursing & support team", "h3")}</div>
      </article>
    </div>
  </div>
</section>
<!-- ═══ PANELS ═══ -->
<section class="sec sec-soft" id="panels">
  <div class="wrap">
    <div class="sec-head center rv">
      ${t("Panel Diterima", "Panels Accepted", "span", 'class="eyebrow"')}
      ${t("Kami terima lebih 30 panel insurans", "We accept 30+ insurance panels", "h2", 'class="h2"')}
      ${t(`Panel utama di Hijraa ${s.branch}: ${s.topPanels.join(", ")} — serta panel insurans, korporat dan kerajaan lain.`,
        `Our main panels at Hijraa ${s.branch}: ${s.topPanels.join(", ")} — plus other insurance, corporate and government panels.`, "p", 'class="intro"')}
    </div>
    <div class="panel-box rv">
      ${t("Paling kerap digunakan", "Most used by our patients", "p", 'class="panel-label"')}
      <div class="chips panel-top">
        ${s.topPanels.map((p) => panelTile(p, true)).join("\n        ")}
      </div>
      ${t("Panel lain yang diterima", "Other panels accepted", "p", 'class="panel-label panel-label-2"')}
      <div class="chips">
        ${[...PANELS.filter((p) => !s.topPanels.includes(p) && !/PERKESO|PEKA/.test(p)), ...PANELS.filter((p) => /PERKESO|PEKA/.test(p))]
          .map((p) => panelTile(p, false)).join("\n        ")}
        ${t("& banyak lagi…", "& many more…", "span", 'class="chip chip-more"')}
      </div>
      <p class="panel-note">${ic("card")}${t("Tunjukkan kad panel anda semasa pendaftaran.", "Show your panel card at registration.")}</p>
    </div>
  </div>
</section>

<!-- ═══ GOOGLE REVIEWS: figures and cards come live from reviews.json (synced daily from Google) ═══ -->
<section class="sec" id="ulasan">
  <div class="wrap">
    <div class="gr-head">
      <div class="sec-head">
        ${t("Ulasan Google", "Google Reviews", "span", 'class="eyebrow"')}
        ${t("Kata pesakit kami", "What our patients say", "h2", 'class="h2"')}
      </div>
      <a class="gr-score" href="${esc(GR[s.key].maps)}" data-gr="maps" target="_blank" rel="noopener">
        <b>${grRating(s)}</b>
        <span><span class="stars" aria-hidden="true">${ic("star").repeat(5)}</span><span>${grCount(s)} ${t("ulasan di Google", "reviews on Google")}</span></span>
      </a>
    </div>
    <div class="gr-list" data-gr="list" hidden></div>
    <div class="gr-cta">
      <a class="btn btn-line" href="${esc(GR[s.key].maps)}" data-gr="maps" target="_blank" rel="noopener">${ic("star")}${t("Lihat semua ulasan", "See all reviews")}</a>
      <a class="btn btn-brand" href="https://search.google.com/local/writereview?placeid=${GR[s.key].placeId}" data-gr="write" target="_blank" rel="noopener" hidden>${ic("chat")}${t("Tulis ulasan anda", "Write a review")}</a>
    </div>
  </div>
</section>

<!-- ═══ FAQ ═══ -->
<section class="sec" id="faq">
  <div class="wrap faq-grid">
    <div class="faq-side rv">
      ${t("Soalan Lazim", "FAQ", "span", 'class="eyebrow"')}
      ${t("Soalan yang kerap ditanya", "Frequently asked questions", "h2", 'class="h2"')}
      <div class="ask">
        ${t("Masih ada soalan?", "Still have a question?", "p", 'class="ask-t"')}
        ${t("Chat dengan kami atau telefon — kami di sini 24 jam.", "Chat with us or call — we're here 24 hours.", "p", 'class="ask-s"')}
        <div class="ask-cta">
          <a class="btn btn-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
          <a class="btn btn-ghost-light" href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
        </div>
      </div>
    </div>
    <div class="faq-list">
      ${s.faqs.map(([[qm, am], [qe, ae]], n) => `<details class="qa rv"${n === 0 ? " open" : ""}>
        <summary>${t(qm, qe)}<span class="pm" aria-hidden="true">${ic("plus")}</span></summary>
        ${t(am, ae, "div", 'class="faq-answer"')}
      </details>`).join("\n      ")}
    </div>
  </div>
</section>

<!-- ═══ LOCATION ═══ -->
<section class="sec sec-soft" id="location">
  <div class="wrap">
    <div class="sec-head rv">
      ${t("Lokasi & Hubungi", "Location & Contact", "span", 'class="eyebrow"')}
      ${t(`Cari kami di ${s.town}`, `Find us in ${s.town}`, "h2", 'class="h2"')}
    </div>
    <div class="loc-grid">
      <div class="loc-side">
        <div class="loc-card rv">
          <div class="loc-row"><span class="cc-ic">${ic("pin")}</span><div>${t("Alamat", "Address", "h3")}${t(s.address[0], s.address[1], "p")}</div></div>
          <div class="loc-row"><span class="cc-ic">${ic("clock")}</span><div>${t("Waktu operasi", "Opening hours", "h3")}${t("24 jam · 7 hari seminggu · termasuk cuti umum", "24 hours · 7 days a week · including public holidays", "p")}</div></div>
          <div class="loc-row"><span class="cc-ic">${ic("phone")}</span><div>${t("Telefon & e-mel", "Phone & email", "h3")}<p><a href="tel:${s.tel}">${s.phone}</a><br><a href="mailto:${s.email}">${s.email}</a></p></div></div>
          <div class="loc-actions">
            <a class="btn btn-brand" href="${s.directions}" target="_blank" rel="noopener">${ic("nav")}${t("Dapatkan arah", "Get directions")}</a>
            <a class="btn btn-line" href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
          </div>
        </div>
        ${s.areas ? `<div class="areas rv">
          ${t("Kawasan kami", "Areas we serve", "h3")}
          ${t(s.areas.text[0], s.areas.text[1], "p")}
          <div class="chips">${s.areas.list.map((a) => `<span class="chip">${ic("pin")}${a}</span>`).join("")}</div>
        </div>` : ""}
        <a class="sister rv" href="${s.sister.url}">
          <span class="cc-ic">${ic("hospital")}</span>
          <span class="sister-t">${t("Cawangan Hijraa lain", "Our other Hijraa branch", "small")}<b>${s.sister.name}</b><span>${s.sister.place}</span></span>
          ${ic("arrow")}
        </a>
      </div>
      <div class="map rv">
        <iframe title="${esc(`Peta ${s.name}`)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${s.mapEmbed}"></iframe>
      </div>
    </div>
  </div>
</section>

<!-- ═══ CTA ═══ -->
<section class="cta">
  <div class="wrap">
    <div class="cta-box rv">
      ${t("Perlukan rawatan sekarang?", "Need treatment now?", "h2")}
      ${t("Kami buka 24 jam. Hubungi kami atau datang terus ke klinik — tiada temujanji diperlukan.",
        "We're open 24 hours. Call us or walk in — no appointment needed.", "p")}
      <div class="cta-row">
        <a class="btn btn-chat btn-lg" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
        <a class="btn btn-white btn-lg" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
      </div>
    </div>
  </div>
</section>

</main>

<!-- ═══ FOOTER ═══ -->
<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <span class="foot-logo lockup">${logo("", 46)}<span class="lk">${s.branch.toUpperCase()}</span></span>
        <p class="tagline">Your Premium Care</p>
        ${t(s.footAbout[0], s.footAbout[1], "p", 'class="foot-about"')}
        <div class="social">
          ${s.social.map(([i, label, url]) => `<a href="${url}" target="_blank" rel="noopener" aria-label="${label}">${ic(i)}</a>`).join("\n          ")}
          <a href="${s.chat}" aria-label="Chat">${ic("chat")}</a>
          <a href="${s.maps}" target="_blank" rel="noopener" aria-label="Google Maps">${ic("pin")}</a>
        </div>
      </div>
      <div>
        ${t("Navigasi", "Navigation", "h4")}
        <ul>
          ${[["#about", "Tentang", "About"], ...NAV].map(([h, ms, en]) => `<li>${t(ms, en, "a", `href="${h}"`)}</li>`).join("\n          ")}
        </ul>
      </div>
      <div>
        ${t("Hubungi", "Contact", "h4")}
        <ul>
          <li><a href="tel:${s.tel}">${ic("phone")}${s.phone}</a></li>
          <li><a href="${s.chat}">${ic("chat")}${t("Chat 24 jam", "24-hour chat")}</a></li>
          <li><a href="mailto:${s.email}">${ic("mail")}${t("E-mel", "Email")}</a></li>
          <li><span>${ic("clock")}${t("Buka 24 jam setiap hari", "Open 24 hours every day")}</span></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>© <span id="yr">${year}</span> ${s.name}${s.legal ? ` · ${s.legal}` : ""}. ${t("Hak cipta terpelihara.", "All rights reserved.")}</span>
      ${t(s.address[0], s.address[1])}
    </div>
  </div>
</footer>

<!-- phones: the three things people come for, always one tap away -->
<nav class="mbar" aria-label="${esc("Tindakan pantas")}">
  <a href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
  <a class="mbar-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat")}</a>
  <a href="${s.directions}" target="_blank" rel="noopener">${ic("nav")}${t("Arah", "Directions")}</a>
</nav>
<a class="fab" href="${s.chat}"><span class="fab-ic">${ic("chat")}</span><span class="fab-tip">${t("Chat dengan kami", "Chat with us")}<small>${t("Doktor sedia 24/7", "Doctors ready 24/7")}</small></span></a>

<script>${JS}</script>
</body>
</html>
`;
}

/* ──────────────────────────────── styles ──────────────────────────────── */

// The whole design lives in site.css (inlined into every page).
const CSS = readFileSync(join(HERE, "site.css"), "utf8");

/* ──────────────────────────────── script ──────────────────────────────── */

const JS = `
(function(){
  var d=document, root=d.documentElement;
  var yr=d.getElementById('yr'); if(yr) yr.textContent=new Date().getFullYear();

  // header gets a hairline once the page scrolls
  var hdr=d.getElementById('hdr');
  function onScroll(){ hdr.classList.toggle('scrolled', window.scrollY>8); }
  onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

  // phone menu
  var btn=d.getElementById('menuBtn'), sheet=d.getElementById('menu');
  function setMenu(open){
    sheet.hidden=!open; btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
  }
  btn.addEventListener('click', function(){ setMenu(sheet.hidden); });
  sheet.addEventListener('click', function(e){ if(e.target.closest('a')) setMenu(false); });
  d.addEventListener('keydown', function(e){ if(e.key==='Escape') setMenu(false); });
  window.addEventListener('resize', function(){ if(window.innerWidth>=1080) setMenu(false); });

  // BM / EN — Bahasa Melayu is in the page; English comes from data-en
  var texts=[].slice.call(d.querySelectorAll('[data-en]'));
  var htmls=[].slice.call(d.querySelectorAll('[data-en-html]'));
  texts.forEach(function(el){ el._ms=el.textContent; });
  htmls.forEach(function(el){ el._ms=el.innerHTML; });
  var langBtns=[].slice.call(d.querySelectorAll('[data-lang]'));
  function setLang(l){
    var en=l==='en';
    texts.forEach(function(el){ el.textContent= en ? el.getAttribute('data-en') : el._ms; });
    htmls.forEach(function(el){ el.innerHTML= en ? el.getAttribute('data-en-html') : el._ms; });
    root.lang= en ? 'en' : 'ms';
    langBtns.forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-lang')===l)); });
    try{ localStorage.setItem('hij-lang', l); }catch(e){}
  }
  langBtns.forEach(function(b){ b.addEventListener('click', function(){ setLang(b.getAttribute('data-lang')); }); });
  try{ if(localStorage.getItem('hij-lang')==='en') setLang('en'); }catch(e){}

  // Google rating, review count and latest reviews, read fresh on every visit
  // from reviews.json (a daily job keeps it in step with Google). The figures
  // already in the page are the fallback if this file can't be reached.
  var clinic=root.getAttribute('data-clinic'), gr=null;
  function grAgo(iso){
    var en=root.lang==='en', days=(Date.now()-new Date(iso).getTime())/864e5, u;
    if(!(days>=0)) return '';
    if(days<1) return en?'today':'hari ini';
    u= days<7?[Math.floor(days),'hari','day']: days<30?[Math.floor(days/7),'minggu','week']: days<365?[Math.floor(days/30),'bulan','month']:[Math.floor(days/365),'tahun','year'];
    return en ? u[0]+' '+u[2]+(u[0]>1?'s':'')+' ago' : u[0]+' '+u[1]+' lalu';
  }
  function grEl(tag,cls,txt){ var e=d.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function grAll(sel,fn){ [].forEach.call(d.querySelectorAll(sel),fn); }
  function grRender(){
    if(!gr) return;
    grAll('[data-gr="rating"]',function(e){ e.textContent=Number(gr.rating).toFixed(1); });
    grAll('[data-gr="count"]',function(e){ e.textContent=Number(gr.count).toLocaleString('en-US'); });
    grAll('[data-gr="maps"]',function(e){ if(gr.maps) e.href=gr.maps; });
    var w=d.querySelector('[data-gr="write"]');
    if(w) w.hidden=!!(gr.writeFrom && Date.now()<new Date(gr.writeFrom).getTime());
    var list=d.querySelector('[data-gr="list"]'); if(!list) return;
    var en=root.lang==='en';
    var rs=(gr.reviews||[]).filter(function(r){ return r.rating>=4 && r.text; }).slice(0,6);
    list.textContent='';
    rs.forEach(function(r){
      var card=grEl('article','gr-card'), who=grEl('div','gr-who'), av;
      if(r.photo){ av=grEl('img','gr-av'); av.src=r.photo; av.alt=''; av.loading='lazy'; av.referrerPolicy='no-referrer'; av.width=40; av.height=40; }
      else av=grEl('span','gr-av',(r.name||'?').charAt(0).toUpperCase());
      var nm=grEl('span','gr-nm'); nm.appendChild(grEl('b',null,r.name)); nm.appendChild(grEl('small',null,grAgo(r.time)));
      who.appendChild(av); who.appendChild(nm);
      var st=grEl('span','stars gr-stars'); st.innerHTML=new Array(Math.round(r.rating)+1).join('${ic("star")}');
      st.setAttribute('aria-label', r.rating+(en?' out of 5 stars':' daripada 5 bintang'));
      card.appendChild(who); card.appendChild(st); card.appendChild(grEl('p','gr-text',r.text));
      if(r.link){ var a=grEl('a','gr-more',en?'Read on Google':'Baca di Google'); a.href=r.link; a.target='_blank'; a.rel='noopener'; card.appendChild(a); }
      list.appendChild(card);
    });
    list.hidden=!rs.length;
  }
  if(clinic && window.fetch){
    fetch('${REVIEWS_URL}?h='+Math.floor(Date.now()/36e5)).then(function(r){ return r.ok?r.json():null; })
      .then(function(j){ if(j && j[clinic] && j[clinic].count>0){ gr=j[clinic]; grRender(); } }).catch(function(){});
    langBtns.forEach(function(b){ b.addEventListener('click', grRender); });
  }

  // "Terkini": the newest social posts, read fresh from social.json (a daily
  // routine adds the marketing team's posts). Cards already in the page are the fallback.
  var soList=d.querySelector('[data-so="list"]'), so=null;
  var MON=[${JSON.stringify(MON[0])},${JSON.stringify(MON[1])}], SON=${JSON.stringify(SOC_NAME)};
  function soRender(){
    if(!so||!soList) return;
    var en=root.lang==='en';
    soList.textContent='';
    so.forEach(function(p){
      if(!SON[p.platform]) return;
      var a=grEl('a','so-card'); a.href=p.url; a.target='_blank'; a.rel='noopener';
      var fig=grEl('span','so-img'), img=grEl('img'); img.src='${SOCIAL_IMG}'+encodeURIComponent(p.image); img.alt=''; img.loading='lazy'; img.width=480; img.height=600;
      fig.appendChild(img);
      if(p.video){ var v=grEl('video','reel-prev'); v.setAttribute('data-src','${SOCIAL_IMG}'+encodeURIComponent(p.video)); v.muted=true; v.loop=true; v.playsInline=true; v.preload='none';
        v.setAttribute('muted',''); v.setAttribute('playsinline',''); v.setAttribute('aria-hidden','true'); v.tabIndex=-1; fig.appendChild(v); }
      var badge=grEl('span','so-badge'); badge.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-'+p.platform+'"/></svg>';
      badge.appendChild(d.createTextNode(SON[p.platform])); fig.appendChild(badge);
      var dt=new Date(new Date(p.date).getTime()+288e5);
      var body=grEl('span','so-body'), meta=grEl('span','so-meta');
      meta.appendChild(d.createTextNode(dt.getUTCDate()+' '+MON[en?1:0][dt.getUTCMonth()]+' '+dt.getUTCFullYear()));
      body.appendChild(meta); body.appendChild(grEl('span','so-text',p.text));
      a.appendChild(fig); a.appendChild(body); soList.appendChild(a);
    });
    var sec=d.getElementById('terkini'); if(sec) sec.hidden=!soList.children.length;
    reelWatch(soList);
  }

  // Reels feel: silent previews play by themselves while on screen, photos drift
  // slowly, and each row slides on to the next card every few seconds until the
  // visitor touches it. Off for "reduce motion" and data-saver visitors.
  var calm=(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || (navigator.connection && navigator.connection.saveData);
  var reelIO=(!calm && 'IntersectionObserver' in window) ? new IntersectionObserver(function(es){
    es.forEach(function(e){
      var card=e.target, v=card.querySelector('video.reel-prev');
      card.classList.toggle('live', e.isIntersecting);
      if(!v) return;
      if(e.isIntersecting){
        if(!v.src){ v.src=v.getAttribute('data-src'); v.addEventListener('playing', function(){ card.classList.add('playing'); }); }
        var p=v.play(); if(p&&p.catch) p.catch(function(){});
      } else v.pause();
    });
  }, {threshold:.55}) : null;
  function reelWatch(list){
    if(!reelIO||!list) return;
    [].forEach.call(list.querySelectorAll('.so-img,.vid-play'), function(c){ reelIO.observe(c); });
    if(list._slide) return;
    var held=0, seen=false;
    function hold(){ held=Date.now(); }
    ['pointerdown','touchstart','wheel','mouseenter','focusin'].forEach(function(ev){ list.addEventListener(ev, hold, {passive:true}); });
    new IntersectionObserver(function(es){ seen=es[0].isIntersecting; }, {threshold:.4}).observe(list);
    list._slide=setInterval(function(){
      if(!seen || d.hidden || Date.now()-held<8000 || list.scrollWidth<=list.clientWidth+4) return;
      var first=list.firstElementChild; if(!first) return;
      var step=first.getBoundingClientRect().width+parseFloat(getComputedStyle(list).columnGap||16);
      if(list.scrollLeft+list.clientWidth>=list.scrollWidth-8) list.scrollTo({left:0, behavior:'smooth'});
      else list.scrollBy({left:step, behavior:'smooth'});
    }, 3500);
  }
  reelWatch(soList);
  [].forEach.call(d.querySelectorAll('.vid-grid'), reelWatch);
  if(clinic && soList && window.fetch){
    fetch('${SOCIAL_URL}?h='+Math.floor(Date.now()/36e5)).then(function(r){ return r.ok?r.json():null; })
      .then(function(j){ if(j && j.posts){ so=j.posts.filter(function(p){ return (p.sites||[]).indexOf(clinic)>=0; }).slice(0,8); soRender(); } }).catch(function(){});
    langBtns.forEach(function(b){ b.addEventListener('click', soRender); });
  }

  // hero photos fade from one to the next (still for people who turn motion off)
  var slides=[].slice.call(d.querySelectorAll('.arch img'));
  if(slides.length>1 && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){
    var si=0;
    setInterval(function(){
      if(d.hidden) return;
      slides[si].classList.remove('on'); si=(si+1)%slides.length; slides[si].classList.add('on');
    }, 2000);
  }

  // clinic videos: tap the poster to play right here (one at a time)
  d.addEventListener('click', function(e){
    var a=e.target.closest&&e.target.closest('a[data-v]'); if(!a) return;
    e.preventDefault();
    var img=a.querySelector('img'), v=d.createElement('video');
    v.src=a.getAttribute('data-v'); v.poster=img.src; v.controls=true; v.playsInline=true; v.preload='auto';
    v.setAttribute('playsinline',''); v.setAttribute('aria-label',img.alt);
    a.parentNode.replaceChild(v,a);
    var p=v.play(); if(p&&p.catch) p.catch(function(){});
    if(window.gtag) gtag('event','video_play',{video:img.alt});
  });
  d.addEventListener('play', function(e){
    if(e.target.classList && e.target.classList.contains('reel-prev')) return; // silent previews never stop the others
    [].forEach.call(d.querySelectorAll('.vid video'), function(o){ if(o!==e.target) o.pause(); });
  }, true);

  // cards ease in as they scroll into view
  var items=[].slice.call(d.querySelectorAll('.rv'));
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -6% 0px', threshold:.06});
    items.forEach(function(el){ io.observe(el); });
  } else { items.forEach(function(el){ el.classList.add('in'); }); }
})();
`;

/* ───────────────────────────── service pages ─────────────────────────────
   One page per service the clinic is pushing (owner, 9 Nov 2026: "focus on
   weight loss, minor surgery"), so Google can rank each clinic for "turun
   berat badan Dungun", "buang ketuat Paka" and the like — a one-page site only
   ranks for the clinic's own name. Same design, header, footer, chat links
   and Google Analytics as the home page. Facts and price bands follow the
   bots' clinic facts (team-crm src/lib/ai/knowledge.ts): advertised package
   prices exact, every procedure an "anggaran" band. Patients say "cyst",
   never "sista" (owner, 10 Nov 2026). Add a page = add an entry here. */

const SERVICE_PAGES = (s) => [
  {
    slug: "turun-berat-badan",
    icon: "pulse",
    tone: "fl-warm",
    cardCta: ["Lihat pakej & harga", "See packages & prices"],
    label: ["Program Turun Berat Badan", "Weight-Loss Programme"],
    blurb: ["Dipantau doktor · Mounjaro & Wegovy", "Doctor-led · Mounjaro & Wegovy"],
    title: `Program Turun Berat Badan ${s.town} — Mounjaro & Wegovy | ${s.name}`,
    desc: `Program turun berat badan dipantau doktor di ${s.name}: pemeriksaan kesihatan, pelan pemakanan & senaman, dan suntikan Mounjaro atau Wegovy jika sesuai. Pakej bulanan & bayaran ansuran. Walk-in 24 jam.`,
    kicker: ["Program Turun Berat Badan", "Weight-Loss Programme"],
    h1: [`Turun berat badan dengan selamat, dipantau doktor di ${s.town}`, `Lose weight safely, with a doctor, in ${s.town}`],
    lead: ["Program berstruktur yang menggabungkan pemeriksaan perubatan, pelan pemakanan, panduan senaman dan — jika sesuai selepas penilaian doktor — suntikan mingguan Mounjaro atau Wegovy. Kemajuan anda dipantau melalui aplikasi Hijraa.",
      "A structured programme combining a medical check, a meal plan, exercise guidance and — when the doctor finds it suitable — a weekly Mounjaro or Wegovy injection. Your progress is tracked in the Hijraa app."],
    includesTitle: ["Apa yang termasuk", "What's included"],
    includes: [
      [["Pemeriksaan perubatan menyeluruh", "berat, BMI, tekanan darah dan ujian darah jika perlu"], ["A full medical check", "weight, BMI, blood pressure and blood tests if needed"]],
      [["Pelan pemakanan & senaman", "disesuaikan dengan gaya hidup anda"], ["A meal & exercise plan", "fitted to your daily life"]],
      [["Suntikan Mounjaro atau Wegovy", "seminggu sekali, jika doktor dapati sesuai"], ["Mounjaro or Wegovy injections", "once a week, if the doctor finds it suitable"]],
      [["Checkup berkala & pemantauan digital", "doktor laraskan dos ikut kemajuan anda"], ["Regular check-ups & digital tracking", "the doctor adjusts the dose to your progress"]],
    ],
    steps: [
      [["Jumpa doktor", "Datang bila-bila masa — buka 24 jam, tiada temujanji diperlukan."], ["See a doctor", "Come any time — we're open 24 hours, no appointment needed."]],
      [["Pelan peribadi", "Doktor nilai kesihatan anda dan pilih rawatan yang sesuai."], ["Your own plan", "The doctor assesses your health and picks the right treatment."]],
      [["Suntikan mingguan", "Di klinik (pakej 4x sebulan) atau pen untuk suntik sendiri di rumah."], ["Weekly injection", "At the clinic (4-a-month package) or a pen to use at home."]],
      [["Pantau & laras", "Checkup berkala; dos dinaikkan perlahan-lahan ikut keselesaan."], ["Track & adjust", "Regular check-ups; the dose rises slowly as you're comfortable."]],
    ],
    priceTitle: ["Harga", "Prices"],
    prices: [
      [["Mounjaro — sekali suntikan di klinik", "Mounjaro — single injection at the clinic"], ["dari RM250", "from RM250"]],
      [["Mounjaro — pakej 4 suntikan sebulan (di klinik)", "Mounjaro — 4-injection monthly package (at the clinic)"], ["dari RM888", "from RM888"]],
      [["Mounjaro Pen — 4 dos, suntik sendiri di rumah", "Mounjaro Pen — 4 doses, self-injected at home"], ["dari RM1,250", "from RM1,250"]],
      [["Wegovy — sekali suntikan di klinik", "Wegovy — single injection at the clinic"], ["dari RM120", "from RM120"]],
      [["Wegovy — pakej 4 suntikan sebulan (di klinik)", "Wegovy — 4-injection monthly package (at the clinic)"], ["dari RM450", "from RM450"]],
      [["Wegovy Pen — 4 dos, suntik sendiri di rumah", "Wegovy Pen — 4 doses, self-injected at home"], ["dari RM800", "from RM800"]],
    ],
    priceNote: ["Harga ikut dos; dos ditentukan doktor selepas penilaian. Keempat-empat suntikan pakej bulanan dibuat di klinik. Bayaran ansuran: Atome (3 bulan, tanpa kad kredit), Shopee PayLater (hingga 6 bulan) atau Maybank Ezy Payment Plan (hingga 12 bulan).",
      "Prices depend on the dose, which the doctor decides after assessing you. All four injections of a monthly package are given at the clinic. Instalments: Atome (3 months, no credit card), Shopee PayLater (up to 6 months) or Maybank Ezy Payment Plan (up to 12 months)."],
    faqs: [
      [["Perlukah temujanji?", "Tidak. Datang terus ke klinik bila-bila masa — kami buka 24 jam. Doktor akan menilai kesesuaian anda pada hari yang sama."],
        ["Do I need an appointment?", "No. Walk in any time — we're open 24 hours. The doctor assesses whether it suits you on the same day."]],
      [["Siapa yang sesuai untuk suntikan ini?", "Biasanya untuk dewasa yang berat badannya tinggi (BMI tinggi) atau ada masalah kesihatan berkaitan berat badan. Doktor akan menilai sejarah kesihatan anda dahulu. Ia tidak sesuai semasa hamil."],
        ["Who is the injection suitable for?", "Usually adults with a high weight (high BMI) or weight-related health problems. The doctor checks your health history first. It is not suitable during pregnancy."]],
      [["Ada kesan sampingan?", "Yang biasa ialah loya, cirit-birit, sembelit atau kembung perut, terutamanya pada minggu awal atau bila dos dinaikkan — biasanya berkurangan dalam beberapa hari. Jumpa doktor segera jika sakit perut teruk dan berterusan atau muntah teruk."],
        ["Are there side effects?", "The common ones are nausea, diarrhoea, constipation or bloating, mostly in the first weeks or when the dose goes up — they usually ease within days. See a doctor at once for severe, persistent stomach pain or heavy vomiting."]],
      [["Boleh suntik sendiri di rumah?", "Boleh, dengan Pen. Satu pen mengandungi 4 dos — bekalan sebulan, seminggu sekali. Pakej 4x sebulan pula disuntik di klinik."],
        ["Can I inject at home?", "Yes, with a Pen. One pen holds 4 doses — a month's supply, once a week. The 4-a-month package is injected at the clinic."]],
      [["Boleh bayar ansuran?", "Boleh — Atome, Shopee PayLater atau Maybank Ezy Payment Plan, dipilih semasa membayar di klinik."],
        ["Can I pay in instalments?", "Yes — Atome, Shopee PayLater or Maybank Ezy Payment Plan, chosen when you pay at the clinic."]],
    ],
    videos: [
      ["7678267325522480391", "Kuiz: mitos turun berat badan", "Quiz: weight-loss myths"],
      ["7664396063117282576", "Kesilapan biasa bila nak kurus", "Common weight-loss mistakes"],
      ["7665263525366910224", "Berdengkur? Berat badan boleh terjejas", "Snoring can hold your weight loss back"],
    ],
    videoHead: ["Tonton: tips turun berat badan", "Watch: weight-loss tips", "Video pendek daripada doktor dan staf kami.", "Short videos from our doctors and staff."],
    cta: [["Mula hari ini", "Start today"], ["Chat dengan kami untuk tanya harga, kesesuaian atau masa terbaik untuk datang.", "Chat with us about prices, suitability or the best time to come in."]],
  },
  {
    slug: "pembedahan-kecil",
    icon: "shieldplus",
    tone: "fl-blue",
    cardCta: ["Lihat prosedur & harga", "See procedures & prices"],
    label: ["Pembedahan Kecil", "Minor Surgery"],
    blurb: ["Ketuat, cyst, lipoma, bisul & lain-lain", "Warts, cysts, lipomas, boils & more"],
    title: `Pembedahan Kecil ${s.town} — Buang Ketuat, Cyst, Lipoma | ${s.name}`,
    desc: `Buang ketuat, tahi lalat, skin tag, cyst, lipoma, toreh bisul, kuku masuk isi dan chalazion oleh doktor di ${s.name}. Anggaran harga, tempah slot melalui chat, siap & balik hari yang sama.`,
    kicker: ["Pembedahan Kecil", "Minor Surgery"],
    h1: [`Buang ketuat, cyst & lipoma di ${s.town}`, `Wart, cyst & lipoma removal in ${s.town}`],
    lead: ["Prosedur kecil oleh doktor kami dengan bius setempat — kebanyakannya siap dalam masa kurang sejam dan anda boleh pulang pada hari yang sama. Hantar gambar melalui chat untuk anggaran harga, kemudian tempah slot.",
      "Small procedures by our doctors under local anaesthetic — most are done in under an hour and you go home the same day. Send a photo by chat for a price estimate, then book a slot."],
    includesTitle: ["Prosedur yang kami buat", "Procedures we do"],
    includes: [
      [["Ketuat, tahi lalat & skin tag", "laser, rawatan beku (cryo) atau dibuang"], ["Warts, moles & skin tags", "laser, freezing (cryo) or removal"]],
      [["Cyst, lipoma & ketumbuhan kecil", "dibuang dan dijahit kemas"], ["Cysts, lipomas & small lumps", "removed and neatly stitched"]],
      [["Bisul / abses", "ditoreh dan nanah dikeluarkan"], ["Boils / abscesses", "opened and drained"]],
      [["Kuku masuk isi", "cabut kuku penuh atau separa"], ["Ingrown toenails", "full or partial nail removal"]],
      [["Chalazion & bintit (mata)", "dibuang oleh doktor"], ["Chalazion & stye (eyelid)", "removed by the doctor"]],
      [["Ganglion & suntikan sendi", "sedut atau buang; suntikan lutut, bahu, tumit"], ["Ganglion & joint injections", "drained or removed; knee, shoulder, heel injections"]],
    ],
    steps: [
      [["Chat & hantar gambar", "Ceritakan masalah dan hantar gambar — kami beri anggaran harga."], ["Chat & send a photo", "Tell us the problem and send a photo — we'll give a price estimate."]],
      [["Tempah slot", "Prosedur dibuat pada slot doktor, jadi perlu ditempah dahulu."], ["Book a slot", "Procedures are done on a doctor's slot, so they need booking."]],
      [["Prosedur", "Bius setempat; kebanyakannya siap kurang sejam."], ["The procedure", "Local anaesthetic; most take under an hour."]],
      [["Rawatan susulan", "Cuci luka atau buka jahitan bila perlu."], ["Follow-up", "Wound dressing or stitch removal when needed."]],
    ],
    priceTitle: ["Anggaran harga", "Estimated prices"],
    prices: [
      [["Buang ketuat / tahi lalat (laser)", "Wart / mole removal (laser)"], ["~RM150 satu", "~RM150 each"]],
      [["Rawatan beku ketuat (cryo)", "Wart freezing (cryo)"], ["~RM100 satu", "~RM100 each"]],
      [["Buang cyst / ketumbuhan kecil", "Cyst / small lump removal"], ["~RM150–250", "~RM150–250"]],
      [["Toreh bisul / abses", "Boil / abscess drainage"], ["~RM150–180", "~RM150–180"]],
      [["Kuku masuk isi (buang kuku)", "Ingrown toenail (nail removal)"], ["~RM100–150", "~RM100–150"]],
      [["Chalazion (ketumbuhan kelopak mata)", "Chalazion (eyelid lump)"], ["~RM280 semata", "~RM280 per eye"]],
      [["Suntikan sendi / urat", "Joint / tendon injection"], ["~RM100–250", "~RM100–250"]],
    ],
    priceNote: ["Ini anggaran — harga sebenar disahkan doktor selepas melihat saiz dan jenis masalah. Lipoma dan skin tag ikut saiz dan bilangan. Bayaran tunai, kad, QR, ShopeePay atau Atome.",
      "These are estimates — the doctor confirms the real price after seeing the size and type of the problem. Lipomas and skin tags depend on size and number. Pay by cash, card, QR, ShopeePay or Atome."],
    faqs: [
      [["Perlukah temujanji?", "Ya. Prosedur dibuat pada slot doktor, jadi chat dengan kami dahulu untuk menempah tarikh dan masa yang sesuai."],
        ["Do I need an appointment?", "Yes. Procedures are done on a doctor's slot, so chat with us first to book a date and time that suits you."]],
      [["Sakit tak?", "Kawasan itu dibius dahulu (bius setempat), jadi anda hanya rasa sedikit semasa suntikan bius. Doktor akan beri ubat tahan sakit jika perlu selepas prosedur."],
        ["Does it hurt?", "The area is numbed first (local anaesthetic), so you only feel the numbing injection. The doctor gives painkillers afterwards if needed."]],
      [["Berapa lama prosedur?", "Kebanyakan prosedur siap dalam masa kurang sejam dan anda boleh pulang pada hari yang sama."],
        ["How long does it take?", "Most procedures are done in under an hour and you go home the same day."]],
      [["Perlu buka jahitan?", "Kadang-kadang. Jika dijahit, anda kembali dalam 7–14 hari untuk buka jahitan (~RM4–7 sejahitan)."],
        ["Will stitches need removing?", "Sometimes. If stitched, you come back in 7–14 days to have them removed (~RM4–7 per stitch)."]],
      [["Boleh guna panel?", "Bergantung kepada panel anda. Hantar nama panel melalui chat dan staf kami akan sahkan."],
        ["Can I use my panel?", "It depends on your panel. Send its name by chat and our staff will confirm."]],
    ],
    videos: [
      ["7704252907083943189", "Doktor terangkan prosedur buang cyst", "A doctor explains cyst removal"],
      ["7685586820255599879", "Rawatan kuku masuk isi", "Ingrown toenail treatment"],
      ["7678274940574960904", "Keluarkan Implanon dengan selamat", "Safe Implanon removal"],
    ],
    videoHead: ["Tonton prosedur kami", "Watch our procedures", "Doktor kami terangkan setiap langkah. Sesetengah video menunjukkan prosedur sebenar.", "Our doctors explain each step. Some videos show real procedures."],
    cta: [["Tempah slot anda", "Book your slot"], ["Chat dengan kami dan hantar gambar — kami beri anggaran harga dan tarikh yang sesuai.", "Chat with us and send a photo — we'll give a price estimate and a suitable date."]],
  },
];

const SVC_CSS = `
.svc-hero{padding:34px 0 8px;background:linear-gradient(180deg,var(--brand-50),#fff)}
.crumbs{font-size:.85rem;color:var(--muted)}
.crumbs a{color:var(--brand);font-weight:700}
.svc-h1{margin-top:12px;font-size:clamp(1.9rem,6vw,3rem);font-weight:800;line-height:1.12;letter-spacing:-.02em;color:var(--navy)}
.svc-lead{margin-top:14px;max-width:46rem;font-size:1.06rem;color:var(--body)}
.svc-grid2{display:grid;gap:12px;margin-top:28px}
@media(min-width:768px){.svc-grid2{grid-template-columns:1fr 1fr}}
.inc{display:flex;gap:14px;align-items:flex-start;background:#fff;border:1px solid var(--line);border-radius:18px;padding:16px 18px}
.inc b{display:block;color:var(--navy)}
.inc small{display:block;margin-top:2px;color:var(--muted);font-size:.9rem}
.steps{display:grid;gap:12px;margin-top:28px;counter-reset:st}
@media(min-width:768px){.steps{grid-template-columns:repeat(4,1fr)}}
.step{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px}
.step::before{counter-increment:st;content:counter(st);display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--brand);color:#fff;font-weight:800;margin-bottom:10px}
.step h3{font-size:1rem;font-weight:800}
.step p{margin-top:4px;font-size:.9rem;color:var(--muted);line-height:1.45}
.price-list{display:grid;gap:10px;margin-top:28px}
.price-row{display:flex;justify-content:space-between;gap:16px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 18px}
.price-row span:first-child{color:var(--navy);font-weight:600}
.price-row .pr{font-weight:800;color:var(--brand);white-space:nowrap}
.price-note{margin-top:16px;font-size:.92rem;color:var(--body)}
.svc-links{display:grid;gap:12px;margin-top:22px}
@media(min-width:768px){.svc-links{grid-template-columns:1fr 1fr}}
.feat-link{position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;gap:16px;border-radius:22px;padding:22px 20px;color:#fff;box-shadow:0 18px 36px -20px var(--fl-glow);transition:transform .25s,box-shadow .25s}
.feat-link:hover{transform:translateY(-3px);box-shadow:0 24px 44px -18px var(--fl-glow)}
.fl-warm{--fl-glow:rgba(244,63,94,.75);--fl-ink:#e11d48;background:linear-gradient(125deg,#ff9a1f 0%,#ff5a3c 52%,#f43f5e 100%)}
.fl-blue{--fl-glow:rgba(0,23,228,.7);--fl-ink:#0017e4;background:linear-gradient(125deg,#2d7bff 0%,#0017e4 50%,#0d004c 100%)}
.feat-link .svc-ic{flex:none;width:58px;height:58px;border-radius:18px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.35);color:#fff;display:grid;place-items:center}
.feat-link .svc-ic .ic{width:30px;height:30px}
.fl-txt{display:block;min-width:0}
.fl-txt b{display:block;font-size:1.14rem;font-weight:800;line-height:1.25}
.fl-txt small{display:block;margin-top:3px;font-weight:600;font-size:.9rem;color:rgba(255,255,255,.88)}
.fl-cta{display:inline-flex;align-items:center;gap:6px;margin-top:12px;padding:7px 14px;border-radius:999px;background:#fff;color:var(--fl-ink);font-size:.86rem;font-weight:800;box-shadow:0 6px 14px -8px rgba(0,0,0,.4)}
.fl-cta .ic{width:16px;height:16px;transition:transform .25s}
.feat-link:hover .fl-cta .ic{transform:translateX(4px)}
.fl-bg{position:absolute;right:-18px;bottom:-26px;z-index:-1;color:rgba(255,255,255,.14)}
.fl-bg .ic{width:150px;height:150px;stroke-width:1.4}
.feat-link::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);transform:translateX(-100%);animation:fl-shine 4.5s ease-in-out infinite}
.fl-blue::after{animation-delay:2.2s}
@keyframes fl-shine{0%,62%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
@media(min-width:960px){.feat-link{padding:26px 26px}.fl-txt b{font-size:1.25rem}}
@media(prefers-reduced-motion:reduce){.feat-link::after{animation:none;display:none}}
`;

/** Links to the service pages, for the home page's Services section. */
/* owner, 20 Dec 2026: "make both cards more attractive, different colour so people want to
   click" — each page has its own colourful card (p.tone), a big faded icon and a CTA pill. */
const serviceLinks = (s, prefix = "") => `<div class="svc-links rv">
      ${SERVICE_PAGES(s).map((p) => `<a class="feat-link ${p.tone}" href="${prefix}${p.slug}/">
        <span class="fl-bg">${ic(p.icon)}</span>
        <span class="svc-ic">${ic(p.icon)}</span>
        <span class="fl-txt">${t(p.label[0], p.label[1], "b")}${t(p.blurb[0], p.blurb[1], "small")}
          <span class="fl-cta">${t(p.cardCta[0], p.cardCta[1])}${ic("arrow")}</span></span>
      </a>`).join("\n      ")}
    </div>`;

function servicePage(s, p) {
  const url = `${s.url}${p.slug}/`;
  const logo = (cls, h) => `<img class="${cls}" src="../logo-hijraa.png" width="${Math.round(h * 183 / 132)}" height="${h}" alt="${esc(s.name)}" />`;
  const NAV = [["#services", "Perkhidmatan", "Services"], ["#doctors", "Doktor", "Doctors"], ["#komuniti", "Komuniti", "Community"],
    ["#panels", "Panel", "Panels"], ["#faq", "Soalan Lazim", "FAQ"], ["#location", "Lokasi", "Location"]];
  const year = new Date().getFullYear();
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "MedicalWebPage", "@id": `${url}#page`, url, name: p.title, description: p.desc, inLanguage: "ms",
        isPartOf: { "@id": `${s.url}#website` }, about: { "@type": "MedicalProcedure", name: p.label[0], alternateName: p.label[1] },
        provider: { "@id": `${s.url}#clinic` } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: s.name, item: s.url },
        { "@type": "ListItem", position: 2, name: p.label[0], item: url } ] },
      { "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: p.faqs.map(([[q, a]]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };
  return `<!DOCTYPE html>
<html lang="ms" data-clinic="${s.key}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<!-- Generated by _build/build.mjs in the hijraadungun.github.io repo — edit there and rebuild. -->
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="ms" href="${url}" />
<link rel="alternate" hreflang="en" href="${url}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Hijraa ${s.branch}" />
<meta property="og:title" content="${esc(p.title)}" />
<meta property="og:description" content="${esc(p.desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:locale" content="ms_MY" />
<meta property="og:image" content="${s.url}og-image.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${analytics()}
<meta name="theme-color" content="#ffffff" />
<link rel="icon" type="image/png" sizes="32x32" href="../favicon-32.png" />
<link rel="icon" type="image/png" sizes="48x48" href="../favicon-48.png" />
<link rel="icon" type="image/png" sizes="192x192" href="../icon-192.png" />
<link rel="apple-touch-icon" href="../apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<script>document.documentElement.classList.add('js')</script>
<style>${CSS}${SVC_CSS}</style>
</head>
<body>
<a class="skip" href="#main">${t("Langkau ke kandungan", "Skip to content")}</a>
${sprite}

<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    <a class="logo lockup" href="${s.url}" aria-label="${esc(s.name)}">${logo("logo-img", 40)}<span class="lk" aria-hidden="true">${s.branch.toUpperCase()}</span></a>
    <nav class="nav" aria-label="Utama">
      ${NAV.map(([h, ms, en]) => t(ms, en, "a", `href="${s.url}${h}"`)).join("\n      ")}
    </nav>
    <div class="hdr-act">
      <div class="lang" role="group" aria-label="Bahasa / Language">
        <button type="button" data-lang="ms" aria-pressed="true">BM</button><button type="button" data-lang="en" aria-pressed="false">EN</button>
      </div>
      <a class="btn btn-brand hdr-call" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
      <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${ic("menu")}</button>
    </div>
  </div>
</header>
<div class="sheet" id="menu" hidden>
  <nav aria-label="Menu">
    <a class="sheet-link" href="${s.url}">${t("Laman utama", "Home")}${ic("arrow")}</a>
    ${NAV.map(([h, ms, en]) => `<a class="sheet-link" href="${s.url}${h}">${t(ms, en)}${ic("arrow")}</a>`).join("\n    ")}
  </nav>
  <div class="sheet-cta">
    <a class="btn btn-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
    <a class="btn btn-line" href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
  </div>
</div>

<main id="main">

<section class="svc-hero">
  <div class="wrap">
    <p class="crumbs"><a href="${s.url}">${esc(s.name)}</a> › ${t(p.label[0], p.label[1])}</p>
    ${t(p.kicker[0], p.kicker[1], "span", 'class="eyebrow" style="margin-top:18px"')}
    ${t(p.h1[0], p.h1[1], "h1", 'class="svc-h1"')}
    ${t(p.lead[0], p.lead[1], "p", 'class="svc-lead"')}
    <div class="cta-row" style="margin-top:22px">
      <a class="btn btn-chat btn-lg" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
      <a class="btn btn-line btn-lg" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
    </div>
    <ul class="proof" style="margin-top:22px">
      <li><span class="stars" aria-hidden="true">${ic("star").repeat(5)}</span><a class="gr-link" href="${s.url}#ulasan"><b>${grRating(s)}</b> · ${grCount(s)} ${t("ulasan Google", "Google reviews")}</a></li>
      <li>${ic("badge")}${t("Doktor berdaftar MMC", "MMC-registered doctors")}</li>
      <li>${ic("clock")}${t("Buka 24 jam", "Open 24 hours")}</li>
    </ul>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-head rv">${t(p.includesTitle[0], p.includesTitle[1], "h2", 'class="h2"')}</div>
    <div class="svc-grid2">
      ${p.includes.map(([[bm, sm], [be, se]], n) => `<div class="inc rv" style="--d:${n % 4}"><span class="ck">${ic("check")}</span><span>${t(bm, be, "b")}${t(sm, se, "small")}</span></div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="sec sec-soft">
  <div class="wrap">
    <div class="sec-head rv">${t("Bagaimana ia berjalan", "How it works", "h2", 'class="h2"')}</div>
    <div class="steps">
      ${p.steps.map(([[hm, pm], [he, pe]]) => `<div class="step rv">${t(hm, he, "h3")}${t(pm, pe, "p")}</div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-head rv">${t(p.priceTitle[0], p.priceTitle[1], "h2", 'class="h2"')}</div>
    <div class="price-list">
      ${p.prices.map(([[lm, le], [pm, pe]]) => `<div class="price-row rv">${t(lm, le)}${t(pm, pe, "span", 'class="pr"')}</div>`).join("\n      ")}
    </div>
    ${t(p.priceNote[0], p.priceNote[1], "p", 'class="price-note rv"')}
  </div>
</section>

${p.videos ? videoSection(p.videos, "../", true, p.videoHead) : ""}

<section class="sec${p.videos ? "" : " sec-soft"}" id="faq">
  <div class="wrap faq-grid">
    <div class="faq-side rv">
      ${t("Soalan Lazim", "FAQ", "span", 'class="eyebrow"')}
      ${t("Soalan yang kerap ditanya", "Frequently asked questions", "h2", 'class="h2"')}
      <div class="ask">
        ${t("Masih ada soalan?", "Still have a question?", "p", 'class="ask-t"')}
        ${t("Chat dengan kami atau telefon — kami di sini 24 jam.", "Chat with us or call — we're here 24 hours.", "p", 'class="ask-s"')}
        <div class="ask-cta">
          <a class="btn btn-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
          <a class="btn btn-ghost-light" href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
        </div>
      </div>
    </div>
    <div class="faq-list">
      ${p.faqs.map(([[qm, am], [qe, ae]], n) => `<details class="qa rv"${n === 0 ? " open" : ""}>
        <summary>${t(qm, qe)}<span class="pm" aria-hidden="true">${ic("plus")}</span></summary>
        ${t(am, ae, "div", 'class="faq-answer"')}
      </details>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="cta">
  <div class="wrap">
    <div class="cta-box rv">
      ${t(p.cta[0][0], p.cta[0][1], "h2")}
      ${t(p.cta[1][0], p.cta[1][1], "p")}
      <div class="cta-row">
        <a class="btn btn-chat btn-lg" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat With Us")}</a>
        <a class="btn btn-white btn-lg" href="tel:${s.tel}">${ic("phone")}${s.phone}</a>
      </div>
    </div>
  </div>
</section>

</main>

<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <span class="foot-logo lockup">${logo("", 46)}<span class="lk">${s.branch.toUpperCase()}</span></span>
        <p class="tagline">Your Premium Care</p>
        ${t(s.footAbout[0], s.footAbout[1], "p", 'class="foot-about"')}
        <div class="social">
          ${s.social.map(([i, label, u]) => `<a href="${u}" target="_blank" rel="noopener" aria-label="${label}">${ic(i)}</a>`).join("\n          ")}
          <a href="${s.chat}" aria-label="Chat">${ic("chat")}</a>
          <a href="${s.maps}" target="_blank" rel="noopener" aria-label="Google Maps">${ic("pin")}</a>
        </div>
      </div>
      <div>
        ${t("Perkhidmatan", "Services", "h4")}
        <ul>
          ${SERVICE_PAGES(s).map((x) => `<li>${t(x.label[0], x.label[1], "a", `href="${s.url}${x.slug}/"`)}</li>`).join("\n          ")}
          <li>${t("Semua perkhidmatan", "All services", "a", `href="${s.url}#services"`)}</li>
        </ul>
      </div>
      <div>
        ${t("Hubungi", "Contact", "h4")}
        <ul>
          <li><a href="tel:${s.tel}">${ic("phone")}${s.phone}</a></li>
          <li><a href="${s.chat}">${ic("chat")}${t("Chat 24 jam", "24-hour chat")}</a></li>
          <li><a href="${s.directions}" target="_blank" rel="noopener">${ic("nav")}${t("Arah ke klinik", "Directions")}</a></li>
          <li><span>${ic("clock")}${t("Buka 24 jam setiap hari", "Open 24 hours every day")}</span></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>© <span id="yr">${year}</span> ${s.name}${s.legal ? ` · ${s.legal}` : ""}. ${t("Hak cipta terpelihara.", "All rights reserved.")}</span>
      ${t(s.address[0], s.address[1])}
    </div>
  </div>
</footer>

<nav class="mbar" aria-label="${esc("Tindakan pantas")}">
  <a href="tel:${s.tel}">${ic("phone")}${t("Telefon", "Call")}</a>
  <a class="mbar-chat" href="${s.chat}">${ic("chat")}${t("Chat Kami", "Chat")}</a>
  <a href="${s.directions}" target="_blank" rel="noopener">${ic("nav")}${t("Arah", "Directions")}</a>
</nav>
<a class="fab" href="${s.chat}"><span class="fab-ic">${ic("chat")}</span><span class="fab-tip">${t("Chat dengan kami", "Chat with us")}<small>${t("Doktor sedia 24/7", "Doctors ready 24/7")}</small></span></a>

<script>${JS}</script>
</body>
</html>
`;
}

function sitemap(s) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = (loc, priority) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
    <xhtml:link rel="alternate" hreflang="ms" href="${loc}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${loc}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${loc}"/>
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[entry(s.url, "1.0"), ...SERVICE_PAGES(s).map((p) => entry(`${s.url}${p.slug}/`, "0.8"))].join("\n")}
</urlset>
`;
}

/* ──────────────────────────────── build ──────────────────────────────── */

for (const [key, s] of Object.entries(SITES)) {
  const html = page(s);
  writeFileSync(s.out, html);
  console.log(`${key}: ${s.out} (${(html.length / 1024).toFixed(1)} KB)`);
  const root = dirname(s.out);
  for (const p of SERVICE_PAGES(s)) {
    mkdirSync(join(root, p.slug), { recursive: true });
    const sp = servicePage(s, p);
    writeFileSync(join(root, p.slug, "index.html"), sp);
    console.log(`${key}: /${p.slug}/ (${(sp.length / 1024).toFixed(1)} KB)`);
  }
  writeFileSync(join(root, "sitemap.xml"), sitemap(s));
  // photos & video posters: one copy in this repo's ./media, mirrored to the other site
  const media = join(HERE, "..", "media");
  if (join(root, "media") !== media) {
    mkdirSync(join(root, "media"), { recursive: true });
    for (const f of readdirSync(media)) copyFileSync(join(media, f), join(root, "media", f));
  }
}
