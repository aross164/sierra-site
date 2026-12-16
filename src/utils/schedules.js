// "What if every team played every other team's schedule" record, computed by replaying
// each week's actual points-for against each *other* team's actual points-against.
export function getRecord(scores, lastCompletedWeek, rowRosterId, columnRosterId){
    let i = 1;
    let wins = 0;
    let losses = 0;
    let ties = 0;
    while (i <= lastCompletedWeek) {
        const forPoints = scores[rowRosterId][i].pf;
        // column's points against unless it's the row user, then it's points for
        const againstPoints = parseInt(scores[columnRosterId][i].opponent) !== parseInt(rowRosterId) ? scores[columnRosterId][i].pa : scores[columnRosterId][i].pf;

        if(forPoints > againstPoints){
            wins++;
        } else if(forPoints < againstPoints){
            losses++;
        } else{
            ties++;
        }

        i++;
    }

    return {wins, losses, ties};
}

// Schedules.js's own `scores` fetch and the app-level `lastCompletedWeek` are populated by
// separate async effects that can settle out of order (e.g. switching leagues quickly) - so
// `scores` may not yet cover every week `lastCompletedWeek` expects. Checked before
// computeWhatIfScores runs, since getRecord assumes every roster has an entry for every
// week <= lastCompletedWeek.
export function scoresCoverWeeks(scores, lastCompletedWeek){
    const rosterScores = Object.values(scores);
    if(!rosterScores.length){
        return false;
    }

    return rosterScores.every(teamScores => {
        for(let week = 1; week <= lastCompletedWeek; week++){
            if(!teamScores[week]){
                return false;
            }
        }
        return true;
    });
}

// Builds the "Grid" (head-to-head what-if records), "True Records" (average record across
// every other team's schedule), and "Hardest Schedules" (average record playing this team's
// own schedule) tables in one pass.
export function computeWhatIfScores(scores, lastCompletedWeek, totalRosters){
    const newWhatIfScores = {};
    Object.keys(scores).forEach(rowRosterId => {
        newWhatIfScores[rowRosterId] = {};
        newWhatIfScores[rowRosterId].actualWins = getRecord(scores, lastCompletedWeek, rowRosterId, rowRosterId).wins;
        newWhatIfScores[rowRosterId].records = {};

        let totalWins = 0;
        let totalLosses = 0;
        let totalTies = 0;
        Object.keys(scores).forEach(columnRosterId => {
            const {wins, losses, ties} = getRecord(scores, lastCompletedWeek, rowRosterId, columnRosterId);
            newWhatIfScores[rowRosterId].records[columnRosterId] = {wins, losses, ties};

            totalWins += wins;
            totalLosses += losses;
            totalTies += ties;
        });
        newWhatIfScores[rowRosterId].trueRecord = {
            wins: (totalWins / totalRosters).toFixed(1),
            losses: (totalLosses / totalRosters).toFixed(1),
            ties: (totalTies / totalRosters).toFixed(1),
        };
    });

    Object.entries(newWhatIfScores).forEach(([teamRosterId, teamData]) => {
        let totalWins = 0;
        let totalLosses = 0;
        let totalTies = 0;
        Object.keys(teamData.records).forEach(otherRosterId => {
            totalWins += newWhatIfScores[otherRosterId].records[teamRosterId].wins;
            totalLosses += newWhatIfScores[otherRosterId].records[teamRosterId].losses;
            totalTies += newWhatIfScores[otherRosterId].records[teamRosterId].ties;
        });
        const wins = (totalWins / totalRosters).toFixed(1);
        const losses = (totalLosses / totalRosters).toFixed(1);
        let ties = (totalTies / totalRosters).toFixed(1);
        if(ties === '0.0'){
            ties = null;
        }
        newWhatIfScores[teamRosterId].avgRecord = {wins, losses, ties};
    });

    return newWhatIfScores;
}

const POSITION_ORDER = ['QB', 'RB', 'WR', 'TE', 'IDP', 'DEF', 'K'];

export function sortPositions(positions){
    return [...positions].sort((a, b) => {
        const indexA = POSITION_ORDER.indexOf(a);
        const indexB = POSITION_ORDER.indexOf(b);
        if(indexA > indexB){
            return 1;
        }
        if(indexB > indexA){
            return -1;
        }
        return 0;
    });
}

// Sleeper's matchup `starters` array lines up 1:1 with the league's `roster_positions`
// (minus bench/IR slots), so a fixed slot like 'WR' tells us the starter's position without a
// player lookup. Flex-style slots (FLEX, SUPER_FLEX, REC_FLEX, IDP_FLEX, ...) can hold several
// positions, so those return null and need a real player lookup.
const FIXED_SLOT_POSITIONS = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF', 'DL', 'LB', 'DB'];

export function positionForRosterSlot(slot){
    return FIXED_SLOT_POSITIONS.includes(slot) ? slot : null;
}

// Any position outside the standard fantasy set (e.g. a flex slot's actual player position)
// gets bucketed as IDP for display purposes.
export function normalizePosition(position){
    return ['QB', 'RB', 'WR', 'TE', 'DEF', 'K'].includes(position) ? position : 'IDP';
}
