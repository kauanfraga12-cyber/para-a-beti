import { PROPS } from '../../world/villageData';

const VILLAGE_ECHO_PROP_IDS = new Set(['well_main', 'campfire_nevoa', 'bench_plaza']);
export const MIN_VILLAGE_ECHOES_FOR_ALTAR = 2;

export function getNextVillageEchoTarget(discovered: Set<string>): { id: string; x: number; y: number } | null {
  const prop = PROPS.find((candidate) => VILLAGE_ECHO_PROP_IDS.has(candidate.id) && !discovered.has(candidate.id));
  return prop ? { id: prop.id, x: prop.x, y: prop.y } : null;
}

export interface VillageEchoProgress {
  found: number;
  total: number;
  complete: boolean;
}

/** Register one optional, session-only environmental discovery. */
export function discoverVillageEcho(
  propId: string,
  discovered: Set<string>
): VillageEchoProgress | null {
  if (!VILLAGE_ECHO_PROP_IDS.has(propId) || discovered.has(propId)) return null;

  discovered.add(propId);
  const found = discovered.size;
  const total = VILLAGE_ECHO_PROP_IDS.size;
  return { found, total, complete: found === total };
}

export function getVillageEchoBanner(progress: VillageEchoProgress): string {
  if (progress.complete) {
    return 'Três lembranças reunidas — por um instante, a Vila da Névoa parece mais acolhedora.';
  }
  if (progress.found === 1) {
    return 'Lembrança da vila 1/3 • examine o poço, a fogueira e o banco da praça.';
  }
  return `Lembrança da vila ${progress.found}/${progress.total} • a névoa parece menos silenciosa.`;
}
