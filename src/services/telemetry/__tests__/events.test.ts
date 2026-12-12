import { toLogEvent, type TelemetryEvent } from '..';

describe('toLogEvent', () => {
  const cases: [TelemetryEvent, { name: string; params?: Record<string, string | number> }][] = [
    [{ name: 'app_open' }, { name: 'app_open' }],
    [{ name: 'rewarded_ad_completed' }, { name: 'rewarded_ad_completed' }],
    [
      { name: 'lottery_selected', lottery: 'quina' },
      { name: 'lottery_selected', params: { lottery: 'quina' } },
    ],
    [
      { name: 'single_game_generated', lottery: 'megasena', fixedCount: 2, excludedCount: 5 },
      {
        name: 'single_game_generated',
        params: { lottery: 'megasena', fixed_count: 2, excluded_count: 5 },
      },
    ],
    [
      {
        name: 'closure_generated',
        lottery: 'lotofacil',
        poolSize: 18,
        gamesCount: 5,
        fixedCount: 0,
        excludedCount: 1,
        balanceOptimal: true,
      },
      {
        name: 'closure_generated',
        params: {
          lottery: 'lotofacil',
          pool_size: 18,
          games_count: 5,
          fixed_count: 0,
          excluded_count: 1,
          balance_optimal: 1,
        },
      },
    ],
    [
      { name: 'game_saved', lottery: 'lotomania', mode: 'closure' },
      { name: 'game_saved', params: { lottery: 'lotomania', mode: 'closure' } },
    ],
    [
      { name: 'game_shared', lottery: 'quina', mode: 'single' },
      { name: 'game_shared', params: { lottery: 'quina', mode: 'single' } },
    ],
  ];

  it.each(cases)('%j', (event, expected) => {
    expect(toLogEvent(event)).toEqual(expected);
  });

  it('usa nomes válidos no Firebase (até 40 caracteres, letras minúsculas e _) e só valores simples', () => {
    for (const [event] of cases) {
      const { name, params } = toLogEvent(event);
      expect(name).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
      for (const [key, value] of Object.entries(params ?? {})) {
        expect(key).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
        expect(['string', 'number']).toContain(typeof value);
      }
    }
  });

  it('balance_optimal falso vira 0', () => {
    const { params } = toLogEvent({
      name: 'closure_generated',
      lottery: 'quina',
      poolSize: 8,
      gamesCount: 5,
      fixedCount: 0,
      excludedCount: 0,
      balanceOptimal: false,
    });
    expect(params?.balance_optimal).toBe(0);
  });
});
