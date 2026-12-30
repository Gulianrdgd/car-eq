import { afterEach, expect, it, vi } from 'vitest';
import { bandsOf, session, type Iteration } from './session.svelte';
import { REAL_BANDS, SLIDER_GROUPS, isShared } from './shared';
import { GRID } from './dsp';

const TEXT =
	'16, 32, 40, 50, 64, 70, 75, 80, 90, 95, 100, 110, 120, 125, 150, 175, 200, 250, 300, 400, 450, 500, 600, 650, 700, 800, 850, 900, 1k, 1.25k, 1.5k, 2k, 2.5k, 3k, 4k, 4.5k, 5k, 6k, 6.5k, 7k, 8k, 9k, 10k, 12.5k, 13.5k, 14k, 15k, 16k';
// the values of a real tuning, set from low to high
const CUR = [0, 2, 3, 4, 0, 0, 0, 0, -1, -2, -4, -6, -7, -8, -7, -6, -7, -7, -8, -7, -2, 1, 2, 2, 0, -4, -4, -3, -2, 4, 4, 4, 4, 1, -6, -8, -9, -9, -8, -8, -6, -4, -4, -3, -3, -2, -1, 0];
const KEPT = [3, 0, -1, -6, -7, -7, -2, 2, -4, 4, 4, -8, -8, -4, -3, 0];
const rec = (v: number) => ({ name: 'mic', dur: 5, sr: 48000, peak: -6, rms: -20, clip: 0, resp: GRID.map((f) => (f > 1000 ? v : 0)) });

afterEach(() => vi.unstubAllGlobals());

it('recognises the 48 sliders, also with 1.25k rounded to 1.3k, and nothing else', () => {
	expect(isShared(bandsOf(TEXT))).toBe(true);
	expect(isShared(bandsOf(TEXT.replace('1.25k', '1.3k')))).toBe(true);
	expect(isShared(bandsOf(TEXT.replace('450', '480')))).toBe(false);
	expect(isShared(REAL_BANDS)).toBe(false);
	expect(SLIDER_GROUPS[6]).toEqual(['300', '400', '450']);
});

const setup = { car: 'Junsun', bandsText: TEXT, range: 12, step: 1, earUse: 'bass', preset: 'harman' } as const;

it('keeps all 48 bands unless the setting is on', () => {
	session.newCar();
	session.saveSetup(setup);
	expect(session.shared).toBe(false);
	expect(session.bands).toHaveLength(48);
	expect(session.cur).toHaveLength(48);
	expect(session.suggestion).toHaveLength(48);
});

it('opens a car saved before the setting existed unchanged', () => {
	const saved = { id: 'old', car: 'Old', bandsText: TEXT, cur: CUR, it: 2, setupDone: true, history: [], recs: { driver: [rec(3)], passenger: [] }, updated: 1 };
	vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ old: saved }), setItem: () => {} });
	session.newCar();
	session.saveSetup({ ...setup, shared: true });
	session.openCar('old');
	expect(session.shared).toBe(false);
	expect(session.cur).toEqual(CUR);
	expect(session.measured).toBe(true);
});

it('switching the setting on and off converts the values and keeps the history', () => {
	const history: Iteration[] = [{ it: 1, ts: 1, cur: CUR, preset: 'harman', bass: 0, treble: 0, fit: 3.7, resp: null, note: '' }];
	session.newCar();
	session.saveSetup(setup);
	session.cur = [...CUR];
	session.history = history;
	session.setRecs('driver', [rec(3)]);

	session.saveSetup({ ...setup, shared: true });
	expect(session.bands).toEqual(REAL_BANDS);
	expect(session.cur).toEqual(KEPT);
	expect(session.history[0]).toMatchObject({ fit: 3.7, cur: KEPT });
	expect(session.measured).toBe(false);

	// saving again without switching leaves the measurement alone
	session.setRecs('driver', [rec(3)]);
	session.saveSetup({ ...setup, shared: true, range: 10 });
	expect(session.measured).toBe(true);
	expect(session.cur).toEqual(KEPT);

	session.saveSetup({ ...setup, shared: false });
	expect(session.bands).toHaveLength(48);
	expect(session.cur.slice(18, 21)).toEqual([-2, -2, -2]);
});

it('starts at 0 when a 12 band EQ is switched to 16 bands', () => {
	session.newCar();
	session.saveSetup({ ...setup, bandsText: '25, 40, 63, 100, 160, 250, 400, 630, 1k, 2.5k, 6.3k, 16k' });
	session.cur = session.cur.map(() => 5);
	session.saveSetup({ ...setup, shared: true });
	expect(session.cur).toEqual(REAL_BANDS.map(() => 0));
});

it('flags a fit that suddenly gets much worse', () => {
	session.newCar();
	session.saveSetup({ car: '', bandsText: '100, 1k, 10k', range: 12, step: 1, earUse: 'bass', preset: 'flat' });
	session.setRecs('driver', [rec(4)]);
	session.applySuggestion();
	session.setRecs('driver', [rec(5)]);
	expect(session.suspect).toBe(false);
	session.setRecs('driver', [rec(20)]);
	expect(session.suspect).toBe(true);
});
