/* La Meza de Oy: the almanac's calendar and its rule for choosing the dish of the day.
   Shared by index.html (the full almanac) and today.html (the homepage card). */
const DAY = 86400000;
/* whole days, counted in UTC so they never drift */
const now = new Date();
const TODAY = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
const dateOf = dn => new Date(dn * DAY + 12 * 3600000);
const iso = dn => dateOf(dn).toISOString().slice(0, 10);
const fromIso = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null; };

const HE_MONTH = { tishri: "תשרי", heshvan: "חשוון", kislev: "כסלו", tevet: "טבת", shevat: "שבט", adar: "אדר", "adar i": "אדר א׳", "adar ii": "אדר ב׳",
  nisan: "ניסן", iyar: "אייר", sivan: "סיוון", tamuz: "תמוז", av: "אב", elul: "אלול" };
function gematria(n) {   // Hebrew-letter numerals, as printed in calendars: 27 → כ״ז, 787 → תשפ״ז
  const H = ["", "ק", "ר", "ש", "ת", "תק", "תר", "תש", "תת", "תתק"], T10 = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"], O = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
  let s = H[Math.floor(n / 100)] || "", r = n % 100;
  if (r === 15) s += "טו"; else if (r === 16) s += "טז"; else s += T10[Math.floor(r / 10)] + O[r % 10];
  return s.length > 1 ? s.slice(0, -1) + "״" + s.slice(-1) : s + "׳";
}
let hebFmt = null;
try { hebFmt = new Intl.DateTimeFormat("en-u-ca-hebrew", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }); } catch (e) {}
const hebCache = new Map();
function heb(dn) {
  if (hebCache.has(dn)) return hebCache.get(dn);
  let r = { m: "", d: 0, text: "", he: "" };
  if (hebFmt) {
    const parts = hebFmt.formatToParts(dateOf(dn));
    const get = ty => (parts.find(p => p.type === ty) || {}).value || "";
    let m = get("month").toLowerCase().replace("cheshvan", "heshvan").replace("tishrei", "tishri").replace("tammuz", "tamuz");
    const d = parseInt(get("day"), 10), y = parseInt(get("year"), 10);
    r = { m, d, text: hebFmt.format(dateOf(dn)), he: HE_MONTH[m] ? `${gematria(d)} ב${HE_MONTH[m]} ${gematria(y % 1000)}` : "" };
  }
  hebCache.set(dn, r); return r;
}

/* ---------- the almanac's rule for choosing a dish ---------- */
const ROT = {
  weekday: ["almodrote", "fijones", "fritada", "keftikas", "yaprakes", "borekas", "sutlach", "agristada", "pandespanya", "lentejas", "bimbriyo"],
  friday: ["borekas", "peshkadofrito", "agristada"],
  shabat: ["haminados", "dafina"]
};
function hanukkahNight(dn) {
  for (let k = 0; k < 9; k++) { const h = heb(dn - k); if (h.m === "kislev" && h.d === 25) return k + 1; }
  return 0;
}
function choose(dn) {
  const h = heb(dn), wd = dateOf(dn).getUTCDay(), week = Math.floor((dn + 4) / 7);
  const hol = (occ, dish, extra) => ({ kind: "holiday", occ, dish, extra: extra || "" });
  const m = h.m, d = h.d;
  if ((m === "elul" && d >= 27) || (m === "tishri" && d <= 2)) return hol("rosh", d % 2 ? "rodanchas" : "keftikas");
  if (m === "tishri" && d === 10) return hol("kippur", "pepitada");
  if (m === "tishri" && d >= 15 && d <= 22) return hol("sukkot", d % 2 ? "yaprakes" : "rodanchas");
  const hn = hanukkahNight(dn); if (hn >= 1 && hn <= 8) return hol("hanukkah", "bimuelos", String(hn));
  if (m === "shevat" && d === 15) return hol("tubishvat", "bimbriyo");
  if ((m === "adar" || m === "adar ii") && (d === 14 || d === 15)) return hol("purim", "fazuelos");
  if (m === "nisan" && d === 14) return hol("erevpesach", "haroset");
  if (m === "nisan" && d >= 15 && d <= 21) return hol("pesach", ["mina", "pandespanya", "haroset"][d % 3]);
  if (m === "nisan" && d === 22) return hol("mimouna", "mufleta");
  if (m === "sivan" && d >= 5 && d <= 7) return hol("shavuot", "sutlach");
  if (m === "av" && (d === 8 || d === 9)) return hol("tishabeav", "lentejas");
  if (wd === 6) return { kind: "shabat", occ: "shabat", dish: ROT.shabat[week % ROT.shabat.length] };
  if (wd === 5) return { kind: "friday", occ: "friday", dish: ROT.friday[week % ROT.friday.length] };
  return { kind: "weekday", occ: "", dish: ROT.weekday[((dn % ROT.weekday.length) + ROT.weekday.length) % ROT.weekday.length] };
}

