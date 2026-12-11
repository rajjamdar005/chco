import { promises as fs } from 'node:fs';
import path from 'node:path';

export const DOWNLOAD_SOURCES = ['header', 'hero', 'download_card', 'direct'] as const;
export type DownloadSource = (typeof DOWNLOAD_SOURCES)[number];

export interface DownloadStats {
  total: number;
  bySource: Record<DownloadSource, number>;
  persistent: boolean;
  storage: 'upstash-redis' | 'local-tmp';
}

const KEY_TOTAL = 'macpet:downloads:total';
const keyForSource = (source: DownloadSource) => `macpet:downloads:source:${source}`;
const LOCAL_STATS_FILE = path.join('/tmp', 'macpet-download-stats.json');

let memoryCounts: { total: number; bySource: Record<DownloadSource, number> } = {
  total: 0,
  bySource: { header: 0, hero: 0, download_card: 0, direct: 0 },
};

export function normalizeDownloadSource(value: string | null | undefined): DownloadSource {
  if (value && (DOWNLOAD_SOURCES as readonly string[]).includes(value)) {
    return value as DownloadSource;
  }
  return 'direct';
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)?.trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function runRedisPipeline(
  config: { url: string; token: string },
  commands: string[][]
): Promise<Array<{ result: unknown }>> {
  const res = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis request failed with status ${res.status}`);
  }
  return (await res.json()) as Array<{ result: unknown }>;
}

async function readLocalStats(): Promise<{ total: number; bySource: Record<DownloadSource, number> }> {
  try {
    const raw = await fs.readFile(LOCAL_STATS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<typeof memoryCounts>;
    return {
      total: Number(parsed.total) || 0,
      bySource: {
        header: Number(parsed.bySource?.header) || 0,
        hero: Number(parsed.bySource?.hero) || 0,
        download_card: Number(parsed.bySource?.download_card) || 0,
        direct: Number(parsed.bySource?.direct) || 0,
      },
    };
  } catch {
    return memoryCounts;
  }
}

export async function incrementDownloadCount(source: DownloadSource): Promise<void> {
  const redis = getRedisConfig();
  if (redis) {
    await runRedisPipeline(redis, [
      ['INCR', KEY_TOTAL],
      ['INCR', keyForSource(source)],
    ]);
    return;
  }

  const current = await readLocalStats();
  current.total += 1;
  current.bySource[source] += 1;
  memoryCounts = current;
  try {
    await fs.writeFile(LOCAL_STATS_FILE, JSON.stringify(current), 'utf8');
  } catch {
    // Keep in-memory counts if /tmp is unavailable.
  }
}

export async function getDownloadStats(): Promise<DownloadStats> {
  const redis = getRedisConfig();
  if (redis) {
    const keys = [KEY_TOTAL, ...DOWNLOAD_SOURCES.map(keyForSource)];
    const [res] = await runRedisPipeline(redis, [['MGET', ...keys]]);
    const values = Array.isArray(res?.result) ? res.result : [];
    const toCount = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    return {
      total: toCount(values[0]),
      bySource: {
        header: toCount(values[1]),
        hero: toCount(values[2]),
        download_card: toCount(values[3]),
        direct: toCount(values[4]),
      },
      persistent: true,
      storage: 'upstash-redis',
    };
  }

  const local = await readLocalStats();
  return {
    total: local.total,
    bySource: local.bySource,
    persistent: false,
    storage: 'local-tmp',
  };
}
