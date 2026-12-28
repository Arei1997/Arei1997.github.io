/**
 * Quiet background music. If public/music/prologue.mp3 exists at build time, that file plays. The recording is
 * copyrighted, so the file is git-ignored and the public site streams the label's own YouTube upload instead.
 * YouTube's terms need its player to be visible while it plays, so it opens in the corner. Nothing loads from
 * YouTube until the music is started.
 */
declare const __LOCAL_TRACK__: boolean;

interface Player {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number): void;
  setVolume(percent: number): void;
}
interface YouTube {
  Player: new (el: HTMLElement, options: object) => Player;
}
declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const VIDEO = 'DLp_PxJHFak';
/** Out of 100. */
const VOLUME = 15;
const PLAYING = 1;
const ENDED = 0;

const button = document.querySelector<HTMLButtonElement>('#music')!;
const box = document.querySelector<HTMLElement>('#player')!;
const audio = __LOCAL_TRACK__ ? new Audio() : undefined;
let player: Player | undefined;
let ready = false;
let wanted = false;

const remember = (on: boolean) => {
  try {
    localStorage.setItem('music', on ? '1' : '0');
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
};
const paused = () => {
  try {
    return localStorage.getItem('music') === '0';
  } catch {
    return false;
  }
};

function set(on: boolean) {
  wanted = on;
  box.hidden = !on || !!audio;
  button.classList.toggle('playing', on);
  button.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  button.title = on ? 'Pause music' : 'Play music: Jasmine Myra, Prologue';
  if (audio) {
    if (!on) return audio.pause();
    audio.src ||= `${import.meta.env.BASE_URL}music/prologue.mp3`;
    audio.loop = true;
    audio.volume = VOLUME / 100;
    audio.play().catch(() => wanted && set(false));
    return;
  }
  if (on && !player) return load();
  if (ready) on ? player!.playVideo() : player!.pauseVideo();
}

function load() {
  if (window.YT || window.onYouTubeIframeAPIReady) return;
  window.onYouTubeIframeAPIReady = () => {
    player = new window.YT!.Player(box.firstElementChild as HTMLElement, {
      host: 'https://www.youtube-nocookie.com',
      videoId: VIDEO,
      width: 200,
      height: 200,
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          ready = true;
          player!.setVolume(VOLUME);
          if (wanted) player!.playVideo();
        },
        onStateChange: ({ data }: { data: number }) => {
          if (data === ENDED && wanted) player!.seekTo(0);
          if (data === PLAYING && !wanted) player!.pauseVideo();
        },
        onError: () => set(false),
      },
    });
  };
  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  script.onerror = () => {
    window.onYouTubeIframeAPIReady = undefined;
    set(false);
  };
  document.head.append(script);
}

/** Browsers block sound until the visitor clicks, so the music starts with their first click, unless they
    paused it on an earlier visit. On narrow windows the player would cover the text, so there it waits for the button. */
export function startMusic() {
  set(false);
  button.addEventListener('click', () => {
    set(!wanted);
    remember(wanted);
  });
  if (paused() || (!audio && innerWidth < 1240)) return;
  addEventListener(
    'click',
    (e) => {
      const target = e.target as Element;
      if (!target.closest('#music') && !wanted) set(true);
    },
    { once: true },
  );
}
