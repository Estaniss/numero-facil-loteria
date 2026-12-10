import { router } from 'expo-router';

import type { GenerationMode } from './params';

import type { LotteryId } from '@/core/loteria/types';

/**
 * Abre a aba Gerar já com modalidade e/ou tipo escolhidos. O `ts` garante que a tela
 * reaplique os parâmetros mesmo quando o usuário repete a mesma escolha.
 */
export function goToGenerate(options: { lottery?: LotteryId; mode?: GenerationMode } = {}): void {
  router.navigate({
    pathname: '/gerar',
    params: { ...options, ts: String(Date.now()) },
  });
}

export function openSavedGame(id: string): void {
  router.push({ pathname: '/jogo/[id]', params: { id } });
}

export function goToMyGames(): void {
  router.navigate('/meus-jogos');
}
