import { getAdUnitIds } from '../adUnits';

const mockConstants: { expoConfig: { extra?: { admob?: Record<string, string> } } } = {
  expoConfig: {},
};
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));

const original = (globalThis as unknown as { __DEV__: boolean }).__DEV__;
afterEach(() => {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = original;
  mockConstants.expoConfig = {};
});

describe('getAdUnitIds', () => {
  it('em desenvolvimento usa sempre os IDs de teste', () => {
    mockConstants.expoConfig = { extra: { admob: { banner: 'ca-app-pub-1/1' } } };
    expect(getAdUnitIds()).toEqual({
      banner: 'test-banner',
      interstitial: 'test-interstitial',
      rewarded: 'test-rewarded',
    });
  });

  it('em produção usa os IDs configurados e cai no teste para os que faltam', () => {
    (globalThis as unknown as { __DEV__: boolean }).__DEV__ = false;
    mockConstants.expoConfig = { extra: { admob: { banner: 'ca-app-pub-1/1', rewarded: '' } } };
    expect(getAdUnitIds()).toEqual({
      banner: 'ca-app-pub-1/1',
      interstitial: 'test-interstitial',
      rewarded: 'test-rewarded',
    });
  });

  it('sem configuração extra, tudo cai no ID de teste', () => {
    (globalThis as unknown as { __DEV__: boolean }).__DEV__ = false;
    expect(getAdUnitIds().banner).toBe('test-banner');
  });
});
