import { LOTTERY_IDS } from '@/core/loteria/configs';
import type { LotteryId } from '@/core/loteria/types';

export type GenerationMode = 'single' | 'closure';

type Param = string | string[] | undefined;

const first = (value: Param): string | undefined => (Array.isArray(value) ? value[0] : value);

export function parseLottery(value: Param): LotteryId | undefined {
  const v = first(value);
  return LOTTERY_IDS.find((id) => id === v);
}

export function parseMode(value: Param): GenerationMode | undefined {
  const v = first(value);
  return v === 'single' || v === 'closure' ? v : undefined;
}
