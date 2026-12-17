// Upload rules for one post. Enforce the same rules again on the Go/Gin server —
// anything checked only in the browser can be bypassed.

export const MAX_VIDEOS = 2;
export const MAX_PHOTOS = 5;
export const MAX_VIDEO_SECONDS = 40;

export function maxFilesFor(kind) {
  return kind === "video" ? MAX_VIDEOS : MAX_PHOTOS;
}

// Reads a video file's length in the browser. Resolves NaN when the browser cannot read it.
export function readVideoDuration(url) {
  return new Promise((resolve) => {
    try {
      const el = document.createElement("video");
      el.preload = "metadata";
      el.onloadedmetadata = () => resolve(el.duration);
      el.onerror = () => resolve(NaN);
      el.src = url;
    } catch {
      resolve(NaN);
    }
  });
}

// A length the browser cannot read (e.g. a phone format this browser can't decode) does not block the post;
// the server must check it.
export function isVideoTooLong(file) {
  return file.kind === "video" && Number.isFinite(file.duration) && file.duration > MAX_VIDEO_SECONDS;
}

/** Why an administrator cannot accept a post ("" when it meets the rule): at most 2 videos (40 s each when
 *  the length is known) and at most 5 photos, with at least one of them. Same rule as the Go server. */
export function trendingRuleProblem(videos = [], photos = []) {
  const v = videos.length, p = photos.length;
  const long = videos.filter((x) => x && x.duration !== null && x.duration !== undefined && Number(x.duration) > MAX_VIDEO_SECONDS).length;
  if (v + p === 0) return "Cannot accept: the post has no videos or photos";
  if (v > MAX_VIDEOS) return `Cannot accept: ${v} videos (maximum ${MAX_VIDEOS})`;
  if (p > MAX_PHOTOS) return `Cannot accept: ${p} photos (maximum ${MAX_PHOTOS})`;
  if (long > 0) return `Cannot accept: a video is longer than ${MAX_VIDEO_SECONDS} seconds`;
  return "";
}
