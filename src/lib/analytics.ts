'use client';

import { track } from '@vercel/analytics';

export type StageMode = 'normal' | 'hot' | 'dark' | 'slam';
export type ToyAction =
  | 'toss_ball'
  | 'drop_bone'
  | 'bark'
  | 'pet'
  | 'wake_house'
  | 'orbit_stage';
export type SectionId = 'hero' | 'features' | 'sensors' | 'controls' | 'download';
export type ScrollMilestone = 25 | 50 | 75 | 100;

type EventParams = Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (command: 'event' | 'config' | 'js', target: string | Date, params?: EventParams) => void;
  }
}

function trackEvent(eventName: string, params: EventParams) {
  track(eventName, params);
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

export function trackDmgDownload(source: 'header' | 'hero' | 'download_card') {
  trackEvent('dmg_download', {
    version: '0.1.0',
    artifact: 'MacPet-0.1.0.dmg',
    source,
  });
}

export function trackStageMode(mode: StageMode) {
  trackEvent('stage_mode_change', { mode });
}

export function trackToyAction(action: ToyAction) {
  trackEvent('toy_action', { action });
}

export function trackCommandCopy(command: string) {
  trackEvent('command_copy', { command });
}

export function trackSoundToggle(muted: boolean) {
  trackEvent('sound_toggle', { muted });
}

export function trackNavigationClick(label: string, target: string) {
  trackEvent('nav_click', { label, target });
}

export function trackSectionView(section: SectionId) {
  trackEvent('section_view', { section });
}

export function trackScrollDepth(percent: ScrollMilestone) {
  trackEvent('scroll_depth', { percent });
}
