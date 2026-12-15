// Sleeper reports the *current* NFL week even for a preseason state that hasn't started
// the regular season's week 1 yet - treat preseason as week 1 rather than whatever
// leftover week number the state endpoint reports.
export function resolveNflWeek(weekInfo){
    if(weekInfo.season_type === 'pre'){
        return 1;
    }
    return weekInfo.week || 18;
}

// Clamps the "newest week with data" to the last regular-season week (playoffs aren't
// ranked), and treats a league whose season is already marked complete as fully played
// out regardless of what the live NFL week currently is (relevant for past seasons,
// since the live NFL week reflects the *current* season, not the one being viewed).
export function computeNewestWeek(nflWeek, playoffStart, status){
    const effectiveNflWeek = status === 'complete' ? 18 : nflWeek;
    return effectiveNflWeek > playoffStart - 1 ? playoffStart - 1 : effectiveNflWeek;
}

// The last regular-season week whose games are fully played, for pages that only want
// finished results (Schedules). The live NFL week is still in progress, so it's the week
// before that - but never past the last regular-season week, and a completed league counts
// every regular-season week as done. 0 means nothing has finished yet (preseason/week 1).
export function computeLastCompletedWeek(nflWeek, playoffStart, status){
    const lastRegularSeasonWeek = playoffStart - 1;
    if(status === 'complete'){
        return lastRegularSeasonWeek;
    }
    return Math.min(nflWeek - 1, lastRegularSeasonWeek);
}
