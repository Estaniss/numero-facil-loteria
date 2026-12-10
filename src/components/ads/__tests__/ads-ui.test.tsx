import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { act, render, screen } from '@testing-library/react-native';
import { BannerAd } from 'react-native-google-mobile-ads';

import { AdBanner } from '../AdBanner';
import { AdTabBar } from '../AdTabBar';

import { AdsProvider } from '@/contexts/AdsContext';
import { FakeGateway } from '@/test-utils/fakeAds';

jest.mock('@react-navigation/bottom-tabs', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return { BottomTabBar: () => React.createElement(Text, null, 'barra de abas') };
});

const renderWithAds = async (ui: React.ReactElement, gateway = new FakeGateway()) => {
  render(<AdsProvider gateway={gateway}>{ui}</AdsProvider>);
  await act(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
  });
  return gateway;
};

const tabBarProps = {} as BottomTabBarProps;
const bannerProps = () => screen.UNSAFE_getByType(BannerAd).props;

describe('AdBanner', () => {
  it('só aparece depois de o SDK estar pronto', async () => {
    const gateway = new FakeGateway();
    gateway.initializeError = new Error('x');
    await renderWithAds(<AdBanner />, gateway);
    expect(screen.queryByTestId('banner-ad')).toBeNull();
  });

  it('usa o ID de teste e o tamanho adaptativo', async () => {
    await renderWithAds(<AdBanner />);
    expect(bannerProps().unitId).toBe('test-banner');
    expect(bannerProps().size).toBe('ANCHORED_ADAPTIVE_BANNER');
  });

  it('some quando falha e tenta de novo depois de 1 minuto', async () => {
    jest.useFakeTimers();
    render(
      <AdsProvider gateway={new FakeGateway()}>
        <AdBanner />
      </AdsProvider>,
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId('banner-ad')).toBeTruthy();

    act(() => bannerProps().onAdFailedToLoad(new Error('sem rede')));
    expect(screen.queryByTestId('banner-ad')).toBeNull();

    act(() => {
      jest.advanceTimersByTime(59_000);
    });
    expect(screen.queryByTestId('banner-ad')).toBeNull();
    act(() => {
      jest.advanceTimersByTime(1_000);
    });
    expect(screen.getByTestId('banner-ad')).toBeTruthy();
    jest.useRealTimers();
  });

  it('aceita o evento de carregado sem erro', async () => {
    await renderWithAds(<AdBanner />);
    act(() => bannerProps().onAdLoaded({ width: 320, height: 50 }));
    expect(screen.getByTestId('banner-ad')).toBeTruthy();
  });
});

describe('AdTabBar', () => {
  it('mostra o banner acima da barra de abas', async () => {
    await renderWithAds(<AdTabBar {...tabBarProps} />);
    expect(screen.getByText('barra de abas')).toBeTruthy();
    expect(screen.getByTestId('banner-ad')).toBeTruthy();
  });

  it('sem SDK mostra só a barra de abas', async () => {
    const gateway = new FakeGateway();
    gateway.initializeError = new Error('x');
    await renderWithAds(<AdTabBar {...tabBarProps} />, gateway);
    expect(screen.getByText('barra de abas')).toBeTruthy();
    expect(screen.queryByTestId('banner-ad')).toBeNull();
  });
});
