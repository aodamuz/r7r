import { memo } from 'preact/compat';

export type IconName =
  | 'activity'
  | 'ad'
  | 'audio'
  | 'audio-off'
  | 'brand'
  | 'cable'
  | 'check'
  | 'chevron-down'
  | 'chevron-up'
  | 'close'
  | 'duck'
  | 'emergency'
  | 'fade'
  | 'grip'
  | 'headers'
  | 'headphones'
  | 'hold'
  | 'jingle'
  | 'layout'
  | 'link'
  | 'lock'
  | 'magnet'
  | 'mic'
  | 'minus'
  | 'music'
  | 'news'
  | 'next'
  | 'pause'
  | 'play'
  | 'plus'
  | 'power'
  | 'promo'
  | 'refresh'
  | 'reset'
  | 'resize'
  | 'settings'
  | 'sliders'
  | 'speaker'
  | 'stop'
  | 'time'
  | 'user';

function IconSpriteInner() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="0"
      height="0"
      class="absolute overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <symbol id="icon-brand" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M2 10.5V5.5M5.5 13V3M9 11V5M12.5 9.5V6.5" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M3.5 8.5l3 3 6-6.5" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-close" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M4 4l8 8M12 4l-8 8" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="3.5" y="7" width="9" height="6" rx="1" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-grip" viewBox="0 0 16 16" fill="currentColor">
          <circle cx="5.5" cy="4.5" r="1" />
          <circle cx="10.5" cy="4.5" r="1" />
          <circle cx="5.5" cy="8" r="1" />
          <circle cx="10.5" cy="8" r="1" />
          <circle cx="5.5" cy="11.5" r="1" />
          <circle cx="10.5" cy="11.5" r="1" />
        </symbol>
        <symbol id="icon-resize" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
          <path d="M6 13L13 6M9.5 13L13 9.5" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-layout" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="2.5" width="12" height="4" rx="0.8" />
          <rect x="2" y="8.5" width="7" height="5" rx="0.8" />
          <rect x="10.5" y="8.5" width="3.5" height="5" rx="0.8" />
        </symbol>
        <symbol id="icon-reset" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3L3 6.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M3 3.2v3.3h3.3" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-refresh" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M13 8a5 5 0 1 1-1.3-3.4" stroke-linecap="round" />
          <path d="M13 3v2.5h-2.5" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-magnet" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M4 3v5a4 4 0 0 0 8 0V3" stroke-linecap="round" />
          <path d="M4 5.5h2.5M9.5 5.5H12" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-play" viewBox="0 0 16 16" fill="currentColor">
          <path d="M4.5 3.2l8.3 4.8-8.3 4.8V3.2z" />
        </symbol>
        <symbol id="icon-pause" viewBox="0 0 16 16" fill="currentColor">
          <rect x="4" y="3" width="2.8" height="10" rx="0.6" />
          <rect x="9.2" y="3" width="2.8" height="10" rx="0.6" />
        </symbol>
        <symbol id="icon-next" viewBox="0 0 16 16" fill="currentColor">
          <path d="M3 3.5l6.5 4.5L3 12.5V3.5z" />
          <rect x="10.5" y="3.5" width="2.2" height="9" rx="0.5" />
        </symbol>
        <symbol id="icon-stop" viewBox="0 0 16 16" fill="currentColor">
          <rect x="4" y="4" width="8" height="8" rx="0.8" />
        </symbol>
        <symbol id="icon-fade" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2.5 12L13.5 4v8h-11z" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-hold" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />
          <path d="M6.5 8h3" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-mic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="6" y="2.5" width="4" height="6.5" rx="2" />
          <path d="M4 7.5a4 4 0 0 0 8 0M8 11.5v2.2M6 13.7h4" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-audio" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 6.3h2.4L8.8 3.5v9l-3.4-2.8H3V6.3z" stroke-linejoin="round" />
          <path d="M11 5.6a3.5 3.5 0 0 1 0 4.8M12.8 4a5.8 5.8 0 0 1 0 8" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-audio-off" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 6.3h2.4L8.8 3.5v9l-3.4-2.8H3V6.3z" stroke-linejoin="round" />
          <path d="M11 6l3 4M14 6l-3 4" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-minus" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7">
          <path d="M3.2 8h9.6" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-plus" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7">
          <path d="M8 3.2v9.6M3.2 8h9.6" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-chevron-up" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M4 10l4-4 4 4" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-chevron-down" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-user" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="8" cy="5.5" r="2.5" />
          <path d="M3.2 13a4.8 4.8 0 0 1 9.6 0" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-headers" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="2.5" width="12" height="11" rx="1" />
          <path d="M2 6h12" />
        </symbol>
        <symbol id="icon-music" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M6.5 11.5V4.2L13 3v7.3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="4.8" cy="11.5" r="1.7" />
          <circle cx="11.3" cy="10.3" r="1.7" />
        </symbol>
        <symbol id="icon-jingle" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2 8h2l1.5-4 2.2 8 2.2-6 1.6 2H14" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-ad" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 6.5h2.2l5.8-3v9l-5.8-3H3a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1z" stroke-linejoin="round" />
          <path d="M5.2 9.5l.8 3.5" stroke-linecap="round" />
          <path d="M13 6.2a2.8 2.8 0 0 1 0 3.6" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-promo" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 2.3l1.7 3.5 3.8.5-2.8 2.7.7 3.8L8 11l-3.4 1.8.7-3.8-2.8-2.7 3.8-.5L8 2.3z" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-time" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 4.8V8l2.4 1.5" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-news" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2.5" y="3" width="11" height="10" rx="1" />
          <path d="M5 6h6M5 8.5h6M5 11h3.5" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-emergency" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 2.6l5.8 10.4H2.2L8 2.6z" stroke-linejoin="round" />
          <path d="M8 6.5v3M8 11.4v.2" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-headphones" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 9V8a5 5 0 0 1 10 0v1" stroke-linecap="round" />
          <rect x="2.2" y="8.6" width="2.6" height="4.4" rx="1" />
          <rect x="11.2" y="8.6" width="2.6" height="4.4" rx="1" />
        </symbol>
        <symbol id="icon-duck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2.5 6.3h2.3L8.3 3.5v9l-3.5-2.8H2.5V6.3z" stroke-linejoin="round" />
          <path d="M12.2 4.5v6.5m0 0l-2-2m2 2l2-2" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-settings" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
          <circle cx="8" cy="8" r="2.2" />
          <path
            d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1"
            stroke-linecap="round"
          />
        </symbol>
        <symbol id="icon-sliders" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 3v10M8 3v10M13 3v10" stroke-linecap="round" />
          <circle cx="3" cy="6" r="1.4" fill="currentColor" />
          <circle cx="8" cy="10" r="1.4" fill="currentColor" />
          <circle cx="13" cy="5" r="1.4" fill="currentColor" />
        </symbol>
        <symbol id="icon-power" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 2.2v5.3" stroke-linecap="round" />
          <path d="M4.6 4.4a5 5 0 1 0 6.8 0" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-link" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M6.8 9.2l2.4-2.4" stroke-linecap="round" />
          <path d="M6.2 11.8l-1 1a2.2 2.2 0 0 1-3.1-3.1l1.8-1.8a2.2 2.2 0 0 1 3.1 0" stroke-linecap="round" />
          <path d="M9.8 4.2l1-1a2.2 2.2 0 0 1 3.1 3.1l-1.8 1.8a2.2 2.2 0 0 1-3.1 0" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-cable" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="6" width="3" height="4" rx="0.6" />
          <rect x="11" y="6" width="3" height="4" rx="0.6" />
          <path d="M5 8c2 0 1.5-3.2 3-3.2S9 8 11 8" stroke-linecap="round" />
        </symbol>
        <symbol id="icon-activity" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M1.8 8h2.5l1.6-4.5 2.4 9 1.9-5.5 1.3 1H14.2" stroke-linecap="round" stroke-linejoin="round" />
        </symbol>
        <symbol id="icon-speaker" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3.5" y="2" width="9" height="12" rx="1.2" />
          <circle cx="8" cy="5.2" r="1" />
          <circle cx="8" cy="10.2" r="2.2" />
        </symbol>
      </defs>
    </svg>
  );
}

export const IconSprite = memo(IconSpriteInner);
