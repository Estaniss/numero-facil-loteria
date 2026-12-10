import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ClosurePanel } from '../ClosurePanel';

import { AdsProvider } from '@/contexts/AdsContext';
import { LOTTERIES } from '@/core/loteria/configs';
import { FREE_CLOSURE_GAMES } from '@/services/ads';
import { FakeGateway } from '@/test-utils/fakeAds';

const press = (label: string | RegExp) => fireEvent.press(screen.getByLabelText(label));
const tick = () =>
  act(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
  });

async function setup(gateway = new FakeGateway()) {
  render(
    <AdsProvider gateway={gateway}>
      <ClosurePanel lottery={LOTTERIES.lotofacil} />
    </AdsProvider>,
  );
  await tick();
  return gateway;
}

const raiseGamesAboveFreeLimit = () => press('Aumentar jogos'); // 5 -> 6

describe('Fechamento: limite gratuito e anúncio recompensado', () => {
  it('até o limite gratuito não pede anúncio', async () => {
    const gateway = await setup();
    expect(screen.queryByText(/assista a um anúncio/)).toBeNull();
    press('Gerar fechamento');
    expect(screen.getByText('Seu fechamento')).toBeTruthy();
    expect(gateway.rewardeds[0].showCalls).toBe(0);
  });

  it('acima do limite explica a regra e troca o botão', async () => {
    await setup();
    raiseGamesAboveFreeLimit();
    expect(screen.getByText(new RegExp(`Acima de ${FREE_CLOSURE_GAMES} jogos`))).toBeTruthy();
    expect(screen.getByLabelText('Assistir anúncio e gerar')).toBeTruthy();
  });

  it('gera somente depois da recompensa confirmada e passa a mostrar a liberação', async () => {
    const gateway = await setup();
    raiseGamesAboveFreeLimit();
    gateway.rewardeds[0].finishLoading();

    press('Assistir anúncio e gerar');
    await tick();
    expect(gateway.rewardeds[0].showCalls).toBe(1);
    expect(screen.queryByText('Seu fechamento')).toBeNull(); // ainda assistindo

    gateway.rewardeds[0].emit('earnedReward');
    expect(screen.queryByText('Seu fechamento')).toBeNull(); // só ao fechar o anúncio
    await act(async () => {
      gateway.rewardeds[0].emit('closed');
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    expect(screen.getByText('6 jogos · pool de 18 dezenas')).toBeTruthy();
    expect(screen.getByText(/Fechamentos maiores liberados até \d\d:\d\d\./)).toBeTruthy();
    expect(screen.getByLabelText('Gerar novamente')).toBeTruthy(); // liberado: sem novo anúncio
  });

  it('fechar o anúncio antes do fim não gera e orienta o usuário', async () => {
    const gateway = await setup();
    raiseGamesAboveFreeLimit();
    gateway.rewardeds[0].finishLoading();
    press('Assistir anúncio e gerar');
    await tick();
    await act(async () => {
      gateway.rewardeds[0].emit('closed');
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    expect(screen.queryByText('Seu fechamento')).toBeNull();
    expect(screen.getByText(/Assista ao anúncio até o final/)).toBeTruthy();
    expect(screen.getByLabelText('Assistir anúncio e gerar')).toBeTruthy(); // continua bloqueado
  });

  it('sem anúncio disponível (erro ao carregar) libera este fechamento', async () => {
    const gateway = await setup();
    raiseGamesAboveFreeLimit();
    press('Assistir anúncio e gerar');
    await tick();
    await act(async () => {
      gateway.rewardeds[0].emit('error');
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    expect(screen.getByText('6 jogos · pool de 18 dezenas')).toBeTruthy();
    expect(
      screen.getByText('Anúncio indisponível no momento. Liberamos este fechamento.'),
    ).toBeTruthy();
  });

  it('SDK indisponível: nunca bloqueia a geração', async () => {
    const gateway = new FakeGateway();
    gateway.initializeError = new Error('x');
    await setup(gateway);
    raiseGamesAboveFreeLimit();
    press('Assistir anúncio e gerar');
    await tick();
    expect(screen.getByText('6 jogos · pool de 18 dezenas')).toBeTruthy();
  });

  it('o botão fica em carregamento enquanto o anúncio é aguardado', async () => {
    const gateway = await setup();
    raiseGamesAboveFreeLimit();
    press('Assistir anúncio e gerar');
    await tick();
    expect(screen.getByLabelText('Assistir anúncio e gerar')).toBeDisabled();
    gateway.rewardeds[0].emit('error');
    await tick();
  });
});
