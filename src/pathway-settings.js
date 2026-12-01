import { hatch, studio } from '../content/microschool.json';

export const HATCH_LAST_AGE = hatch.lastAge ?? 6;
export const PATHS = {
  hatch: { name: hatch.name || 'The Hatch', ages: `2–${HATCH_LAST_AGE}`, status: hatch.comingSoon ? 'coming soon' : '' },
  studio: { name: studio.name || 'The Studio', ages: `${HATCH_LAST_AGE + 1}–12` },
};
