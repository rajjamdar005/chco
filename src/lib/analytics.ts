'use client';

import { track } from '@vercel/analytics';

export type StageMode = 'normal' | 'hot' | 'dark' | 'slam';
export type ToyAction = 'toss_ball' | 'drop_bone' | 'bark' | 'pet' | 'wake_house';

export function trackDmgDownload(source: 'header' | 'hero' | 'download_card') {
  track('dmg_download', {
    version: '0.1.0',
    artifact: 'MacPet-0.1.0.dmg',
    source,
  });
}

export function trackStageMode(mode: StageMode) {
  track('stage_mode_change', { mode });
}

export function trackToyAction(action: ToyAction) {
  track('toy_action', { action });
}

export function trackCommandCopy(command: string) {
  track('command_copy', { command });
}

export function trackSoundToggle(muted: boolean) {
  track('sound_toggle', { muted });
}
