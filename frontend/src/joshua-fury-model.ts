export type Round = { number: number; score?: [number, number] };

// Only sum one reporter's consecutive scores, in Joshua/Fury order.
// No score is implied by a reported round or by the official result.
export function runningTotal(rounds: Round[], through: number): [number, number] | null {
  if (!Number.isInteger(through) || through < 1 || through > 12) return null;
  const points: [number, number] = [0, 0];
  for (let i = 0; i < through; i++) {
    const row = rounds[i];
    if (row?.number !== i + 1 || row.score?.length !== 2 ||
        !row.score.every(n => Number.isInteger(n) && n > 0 && n <= 10)) return null;
    points[0] += row.score[0];
    points[1] += row.score[1];
  }
  return points;
}
