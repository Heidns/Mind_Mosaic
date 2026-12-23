import { hash } from '../mosaic/mosaicUtils';

const SUBJECTS = ['Physics', 'History', 'Maths', 'Biology', 'German', 'French'];

/**
 * A made-up term for the public page, always labelled as sample data there. The findings shown
 * beside it are worked out from these records by the same code the app uses.
 */
export function sampleTerm(today = new Date()) {
  const sessions = [];
  for (let day = 90; day >= 0; day -= 1) {
    const count = Math.floor(hash(day, 1) * 3.6);
    for (let i = 0; i < count; i += 1) {
      const seed = hash(day, i + 11);
      const hour = [8, 9, 9, 10, 10, 11, 11, 12, 13, 14, 15, 15, 16, 17, 18, 19, 20, 20, 21, 22][
        Math.floor(hash(day, i + 23) * 20)
      ];
      const date = new Date(today);
      date.setDate(date.getDate() - day);
      date.setHours(hour, Math.floor(seed * 59), 0, 0);
      const subject = SUBJECTS[Math.floor(hash(day, i + 41) * SUBJECTS.length)];
      const lowChance =
        (hour < 12 ? 0.08 : hour < 17 ? 0.28 : 0.55) + (subject === 'Maths' ? 0.4 : 0);
      sessions.push({
        docId: `sample-${day}-${i}`,
        date: date.toISOString(),
        duration: (18 + Math.floor(hash(day, i + 37) ** 1.6 * 72)) * 60,
        subject,
        focusLevel: hash(day, i + 53) < lowChance ? 'low' : 'high',
      });
    }
  }
  return sessions;
}
