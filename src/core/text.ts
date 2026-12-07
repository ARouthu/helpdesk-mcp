/**
 * Tokenizer shared by indexing and querying. Both sides must use the same
 * function, or the same word ends up as two different tokens.
 */

const STOPWORDS = new Set(
  (
    "a an and are as at be been but by can cant could did do does dont for from get got " +
    "has have having how i im in into is it its ive just keep keeps me my need needs " +
    "no not of on or our please should so some still that the their them then there " +
    "this to trying try up use using was we what when where which while who why will " +
    "with won wont work working would you your yours help anyone hi hello thanks " +
    "something anything know want"
  ).split(" "),
);

/** Words that mean the same thing for search purposes. Applied before stemming. */
const SYNONYMS: Record<string, string> = {
  wireless: "wifi",
  internet: "wifi",
  "2fa": "mfa",
  "two-factor": "mfa",
  authenticator: "mfa",
  mail: "email",
  "e-mail": "email",
  inbox: "email",
  pw: "password",
  passcode: "password",
  screen: "display",
  monitors: "monitor",
  laptop: "computer",
  pc: "computer",
  mac: "computer",
  macbook: "computer",
  sluggish: "slow",
  laggy: "slow",
  mic: "microphone",
  headphones: "headset",
  vacation: "out-of-office",
  download: "install",
  spilled: "liquid",
  spill: "liquid",
  ooo: "out-of-office",
};

/** A light suffix stripper. It only has to be consistent, not linguistically correct. */
export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  for (const suffix of ["ing", "ed", "er"]) {
    if (w.length - suffix.length >= 3 && w.endsWith(suffix)) {
      w = w.slice(0, -suffix.length);
      // "dropping" -> "dropp" -> "drop", so it matches "drops". Keeps ll/ss/zz/ff ("installed" -> "install").
      if (/([bdgmnprt])\1$/.test(w)) w = w.slice(0, -1);
      break;
    }
  }
  if (w.length > 4 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/wi-fi/g, "wifi")
    .replace(/out of office/g, "out-of-office")
    .replace(/[’']/g, "");
  const raw = normalized.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];
  const tokens: string[] = [];
  for (const r of raw) {
    const mapped = SYNONYMS[r] ?? r;
    // Split hyphenated words into parts, but keep known compounds whole.
    const parts = mapped === "out-of-office" ? [mapped] : mapped.split("-");
    for (const p of parts) {
      if (p.length < 2 || STOPWORDS.has(p)) continue;
      tokens.push(stem(SYNONYMS[p] ?? p));
    }
  }
  return tokens;
}
