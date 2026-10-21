export type RecapVideo = {
  video_id: string;
  title: string;
  channel: string;
  published_at: string;
  source_kind?: "organizer" | "broadcaster";
  alternatives?: RecapVideo[];
};
export const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;

/** Only fixture-verified API candidates may replace a rejected video. */
export function availableRecap(
  primary: RecapVideo | null | undefined, rejected: readonly string[],
): RecapVideo | null {
  if (!primary) return null;
  const candidates = [primary, ...(primary.alternatives || [])];
  return candidates.find(video => VIDEO_ID.test(video.video_id) &&
    !rejected.includes(video.video_id)) || null;
}
