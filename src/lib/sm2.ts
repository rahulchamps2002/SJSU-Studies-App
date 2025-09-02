// Simple SM-2 update (quality: 0-5)
// Returns next intervalDays, repetitions, easeFactor
export function sm2Update(
  quality: number,
  prevInterval: number,
  prevReps: number,
  prevEF: number
) {
  let repetitions = quality < 3 ? 0 : prevReps + 1;
  let easeFactor = Math.max(1.3, prevEF + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  let intervalDays = 1;

  if (quality < 3) {
    intervalDays = 1;
  } else if (repetitions === 1) {
    intervalDays = 1;
  } else if (repetitions === 2) {
    intervalDays = 6;
  } else {
    intervalDays = Math.round(prevInterval * easeFactor);
  }

  const now = new Date();
  const nextReviewDue = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return { intervalDays, repetitions, easeFactor, nextReviewDue };
}
