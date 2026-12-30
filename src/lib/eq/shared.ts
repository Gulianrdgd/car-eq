// Some cheap Android car radios (HCN software, e.g. Junsun V1 Plus) show 48 EQ sliders for 16 real bands.
// Three neighbours set the same band, and the one moved last wins. Off unless chosen in Setup:
// the frequencies alone do not prove that a radio works this way.

import { parseList } from './dsp';

/** The sliders of each band; the band's real centre is the key. */
const GROUPS: [centre: number, sliders: string[]][] = [
	[32, ['16', '32', '40']],
	[64, ['50', '64', '70']],
	[80, ['75', '80', '90']],
	[100, ['95', '100', '110']],
	[125, ['120', '125', '150']],
	[200, ['175', '200', '250']],
	[400, ['300', '400', '450']],
	[600, ['500', '600', '650']],
	[800, ['700', '800', '850']],
	[1000, ['900', '1k', '1.25k']],
	[2000, ['1.5k', '2k', '2.5k']],
	[4000, ['3k', '4k', '4.5k']],
	[6000, ['5k', '6k', '6.5k']],
	[8000, ['7k', '8k', '9k']],
	[12500, ['10k', '12.5k', '13.5k']],
	[16000, ['14k', '15k', '16k']]
];
const SLIDERS = GROUPS.flatMap(([, s]) => parseList(s.join()));

export const REAL_BANDS = GROUPS.map(([c]) => c);

/** True for the 48 slider frequencies, also when 1.25k was typed as the rounded 1.3k. */
export const isShared = (bands: number[]) =>
	bands.length === SLIDERS.length && bands.every((b, i) => Math.abs(b / SLIDERS[i] - 1) < 0.045);

/** The sliders to set together, per band. */
export const SLIDER_GROUPS = GROUPS.map(([, s]) => s);

/** 48 slider values to one per band: the last of each three, which the unit kept if they were set from low to high. */
export const perBand = (cur: number[]) => (cur.length === SLIDERS.length ? cur.filter((_, i) => i % 3 === 2) : cur);
/** One value per band back to 48 sliders. */
export const perSlider = (cur: number[]) => (cur.length === GROUPS.length ? cur.flatMap((v) => [v, v, v]) : cur);
