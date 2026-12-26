import {
  formatIemDriverType,
  formatIemRating,
  formatIemSoundSignature,
  getIemFullName,
} from "@/lib/iems";
import type { Iem } from "@/types/iem";

type RatingKey = keyof Pick<
  Iem["ratings"],
  "fragbasic" | "fps" | "imaging" | "clarity" | "soundstage" | "comfort" | "value" | "music"
>;

const ratingRows: Array<{ key: RatingKey; label: string }> = [
  { key: "fragbasic", label: "FragBasic score" },
  { key: "fps", label: "FPS" },
  { key: "imaging", label: "Imaging" },
  { key: "clarity", label: "Clarity" },
  { key: "soundstage", label: "Soundstage" },
  { key: "comfort", label: "Comfort" },
  { key: "value", label: "Value" },
  { key: "music", label: "Music" },
];

function winner(left: Iem, right: Iem, key: RatingKey) {
  const gap = Math.round((left.ratings[key] - right.ratings[key]) * 10) / 10;
  if (gap === 0) return { label: "Tied", leader: null as Iem | null, gap: 0 };
  return {
    label: gap > 0 ? getIemFullName(left) : getIemFullName(right),
    leader: gap > 0 ? left : right,
    gap: Math.abs(gap),
  };
}

export function getIemHeadToHeadRows(left: Iem, right: Iem) {
  return ratingRows.map((row) => ({
    ...row,
    left: left.ratings[row.key],
    right: right.ratings[row.key],
    result: winner(left, right, row.key),
  }));
}

export function getIemHeadToHeadFaqs(left: Iem, right: Iem) {
  const a = getIemFullName(left);
  const b = getIemFullName(right);
  const fps = winner(left, right, "fps");
  const imaging = winner(left, right, "imaging");
  const value = winner(left, right, "value");
  const overall = winner(left, right, "fragbasic");

  return [
    {
      q: `${a} vs ${b} — which is better for FPS?`,
      a:
        fps.leader
          ? `${getIemFullName(fps.leader)} leads FPS usefulness (${formatIemRating(fps.leader.ratings.fps)} vs ${formatIemRating((fps.leader.slug === left.slug ? right : left).ratings.fps)}). Imaging still matters: ${a} is ${formatIemRating(left.ratings.imaging)} and ${b} is ${formatIemRating(right.ratings.imaging)}.`
          : `${a} and ${b} are tied on FPS score at ${formatIemRating(left.ratings.fps)}. Choose by imaging, comfort, and tuning instead.`,
    },
    {
      q: `Which has better imaging, ${a} or ${b}?`,
      a:
        imaging.leader
          ? `${getIemFullName(imaging.leader)} has the imaging edge for footsteps and directional cues.`
          : `${a} and ${b} are tied on imaging.`,
    },
    {
      q: `Which is the better value, ${a} or ${b}?`,
      a:
        value.leader
          ? `${getIemFullName(value.leader)} scores higher for value.`
          : `${a} and ${b} are tied on value.`,
    },
    {
      q: `How do ${a} and ${b} differ in tuning?`,
      a: `${a} is ${formatIemSoundSignature(left.soundSignature)} with a ${formatIemDriverType(left.driverType)} driver. ${b} is ${formatIemSoundSignature(right.soundSignature)} with a ${formatIemDriverType(right.driverType)} driver.`,
    },
    {
      q: `Should I buy ${a} or ${b}?`,
      a:
        overall.leader
          ? `${getIemFullName(overall.leader)} has the higher FragBasic score. ${left.officialReview.verdict} ${right.officialReview.verdict}`
          : `${a} and ${b} share the same FragBasic score. Pick the tuning and fit that match your games and budget.`,
    },
  ];
}
