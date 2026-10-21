/** Load YouTube's official player API only after a visitor opens a recap. */
type Player = {destroy(): void; cueVideoById(videoId: string): void};
type PlayerEvent = {target: Player};
type PlayerAPI = {
  Player: new (element: HTMLIFrameElement, options: {
    events: {onReady(event: PlayerEvent): void; onError(event: {data: number}): void};
  }) => Player;
};
declare global {
  interface Window {
    YT?: PlayerAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}
let ready: Promise<PlayerAPI> | undefined;

function playerAPI(): Promise<PlayerAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ready) return ready;
  ready = new Promise<PlayerAPI>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const script = document.createElement("script");
    const timer = window.setTimeout(() => fail(), 20000);
    function fail() {
      window.clearTimeout(timer);
      script.remove();
      if (window.onYouTubeIframeAPIReady === complete) {
        window.onYouTubeIframeAPIReady = previous;
      }
      reject(new Error("youtube_player_api_unavailable"));
    }
    function complete() {
      window.clearTimeout(timer);
      if (window.YT?.Player) resolve(window.YT);
      else fail();
      previous?.();
    }
    window.onYouTubeIframeAPIReady = complete;
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }).catch(error => { ready = undefined; throw error; });
  return ready;
}

/** API errors include removed videos, regional restrictions and embed denials. */
export function observeYoutubePlayback(
  frame: HTMLIFrameElement, videoId: string, onError: (code: number) => void,
): () => void {
  let active = true;
  let player: Player | undefined;
  void playerAPI().then(api => {
    if (!active || !frame.isConnected) return;
    player = new api.Player(frame, {events: {
      // Cue without playing: register our listener before evaluating the video
      // again, even when the iframe finished loading before the API script.
      onReady: event => { if (active) event.target.cueVideoById(videoId); },
      onError: event => { if (active) onError(event.data); },
    }});
  }).catch(() => {
    // A blocked API script must not disable the native player or source link.
  });
  return () => {
    active = false;
    try { player?.destroy(); } catch { /* Frame was already removed by Preact. */ }
  };
}
