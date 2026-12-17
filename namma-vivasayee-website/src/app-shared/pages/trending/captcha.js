// Captcha checked in the browser (Trending upload, enquiry form, admin sign-in).
// Sign-in, registration and ID recovery use the server's captcha instead.
// It is case-sensitive: capital and small letters must be typed exactly as shown.

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O
const LOWER = "abdefghjmnqrty"; // no small letters that look like their capital (c k o p s u v w x z) and no l
const DIGITS = "23456789"; // no 0 or 1
const ALL = UPPER + LOWER + DIGITS;

const pickFrom = (set) => set.charAt(Math.floor(Math.random() * set.length));

export function makeCaptcha(length = 5) {
  // At least one capital, one small letter and one number, in random order.
  const chars = [pickFrom(UPPER), pickFrom(LOWER), pickFrom(DIGITS)];
  while (chars.length < length) chars.push(pickFrom(ALL));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function captchaMatches(typed, expected) {
  return String(typed || "").trim() === String(expected || "");
}
