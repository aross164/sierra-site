import {resolveNflWeek, computeNewestWeek, computeLastCompletedWeek} from './week';

describe('resolveNflWeek', () => {
    test('returns week 1 during preseason regardless of the reported week', () => {
        expect(resolveNflWeek({season_type: 'pre', week: 4})).toBe(1);
    });

    test('returns the reported week during the regular season', () => {
        expect(resolveNflWeek({season_type: 'regular', week: 7})).toBe(7);
    });

    test('defaults to 18 when no week is reported', () => {
        expect(resolveNflWeek({season_type: 'regular', week: 0})).toBe(18);
        expect(resolveNflWeek({season_type: 'post'})).toBe(18);
    });
});

describe('computeNewestWeek', () => {
    test('returns the live NFL week when the league is active and before playoffs', () => {
        expect(computeNewestWeek(5, 15, 'in_season')).toBe(5);
    });

    test('clamps to the last regular-season week once playoffs have started', () => {
        expect(computeNewestWeek(16, 15, 'in_season')).toBe(14);
    });

    test('treats a completed league as fully played out regardless of the live NFL week', () => {
        // A past season's league is "complete" even though the live NFL week reflects the current season.
        expect(computeNewestWeek(3, 15, 'complete')).toBe(14);
    });
});

describe('computeLastCompletedWeek', () => {
    test('excludes the in-progress NFL week during the regular season', () => {
        expect(computeLastCompletedWeek(8, 15, 'in_season')).toBe(7);
    });

    test('includes the final regular-season week once the first playoff week is live', () => {
        expect(computeLastCompletedWeek(15, 15, 'in_season')).toBe(14);
    });

    test('excludes the final regular-season week while it is still being played', () => {
        expect(computeLastCompletedWeek(14, 15, 'in_season')).toBe(13);
    });

    test('clamps to the last regular-season week later in the playoffs', () => {
        expect(computeLastCompletedWeek(17, 15, 'in_season')).toBe(14);
    });

    test('treats a completed league as having every regular-season week finished', () => {
        expect(computeLastCompletedWeek(3, 15, 'complete')).toBe(14);
    });

    test('returns 0 when no week has finished yet', () => {
        expect(computeLastCompletedWeek(1, 15, 'pre_draft')).toBe(0);
    });
});
