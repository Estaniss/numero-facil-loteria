import { buildConfig } from '../../app.config';

const REAL_IDS = {
  APP_ENV: 'production',
  ADMOB_ANDROID_APP_ID: 'ca-app-pub-1234567890123456~1234567890',
  ADMOB_BANNER_ID: 'ca-app-pub-1234567890123456/1111111111',
  ADMOB_INTERSTITIAL_ID: 'ca-app-pub-1234567890123456/2222222222',
  ADMOB_REWARDED_ID: 'ca-app-pub-1234567890123456/3333333333',
};

const base = {
  name: 'Número Fácil Loteria',
  slug: 'numero-facil-loteria',
  android: { package: 'com.estanis.numerofacilloteria' },
  plugins: ['expo-router', ['expo-splash-screen', { backgroundColor: '#10182B' }]],
} as never;

const never = () => false;
const exists = () => true;

const pluginNames = (config: ReturnType<typeof buildConfig>) =>
  (config.plugins ?? []).map((p) => (Array.isArray(p) ? p[0] : p));
const adsOptions = (config: ReturnType<typeof buildConfig>) =>
  (config.plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads');

describe('buildConfig: desenvolvimento e preview', () => {
  it('usa os IDs de teste do AdMob e não liga o Firebase sem google-services.json', () => {
    const config = buildConfig(base, {}, never);
    expect(adsOptions(config)).toEqual([
      'react-native-google-mobile-ads',
      {
        androidAppId: 'ca-app-pub-3940256099942544~3347511713',
        iosAppId: 'ca-app-pub-3940256099942544~1458002511',
      },
    ]);
    expect(pluginNames(config)).not.toContain('@react-native-firebase/app');
    expect(config.android?.googleServicesFile).toBeUndefined();
    expect(config.extra).toMatchObject({ appEnv: 'development', admob: { banner: '' } });
  });

  it('mantém os plugins e as chaves do app.json', () => {
    const config = buildConfig(base, { APP_ENV: 'staging' }, never);
    expect(pluginNames(config)).toEqual(
      expect.arrayContaining(['expo-router', 'expo-splash-screen']),
    );
    expect(config.android?.package).toBe('com.estanis.numerofacilloteria');
    expect(config.extra?.appEnv).toBe('staging');
  });

  it('liga o Firebase sozinho quando o google-services.json existe', () => {
    const config = buildConfig(base, {}, exists);
    expect(pluginNames(config)).toEqual(
      expect.arrayContaining(['@react-native-firebase/app', '@react-native-firebase/crashlytics']),
    );
    expect(config.android?.googleServicesFile).toBe('./google-services.json');
  });

  it('prefere o arquivo informado por variável (EAS) ao do repositório', () => {
    const config = buildConfig(base, { GOOGLE_SERVICES_JSON: '/eas/tmp/gs.json' }, exists);
    expect(config.android?.googleServicesFile).toBe('/eas/tmp/gs.json');
  });

  it('substitui, sem duplicar, plugins de anúncios e Firebase que já estavam no app.json', () => {
    const withOld = {
      ...(base as object),
      android: { package: 'x', googleServicesFile: './antigo.json' },
      plugins: [
        'expo-router',
        '@react-native-firebase/app',
        [
          'react-native-google-mobile-ads',
          { androidAppId: 'ca-app-pub-0000000000000000~0000000000' },
        ],
      ],
    } as never;
    const config = buildConfig(withOld, {}, never);
    const names = pluginNames(config);
    expect(names.filter((n) => n === 'react-native-google-mobile-ads')).toHaveLength(1);
    expect(names).not.toContain('@react-native-firebase/app');
    expect(config.android?.googleServicesFile).toBeUndefined(); // sem arquivo, sem referência
  });

  it('IDs reais são aceitos fora de produção (para testar com anúncios reais em um preview)', () => {
    const config = buildConfig(base, { ...REAL_IDS, APP_ENV: 'staging' }, never);
    expect((adsOptions(config) as [string, { androidAppId: string }])[1].androidAppId).toBe(
      REAL_IDS.ADMOB_ANDROID_APP_ID,
    );
  });
});

describe('buildConfig: produção', () => {
  it('falha listando cada ID do AdMob que não foi configurado', () => {
    expect(() => buildConfig(base, { APP_ENV: 'production' }, never)).toThrow(
      /ADMOB_ANDROID_APP_ID: não definido[\s\S]*ADMOB_BANNER_ID[\s\S]*ADMOB_INTERSTITIAL_ID[\s\S]*ADMOB_REWARDED_ID/,
    );
  });

  it('recusa IDs de teste do Google e formatos inválidos', () => {
    expect(() =>
      buildConfig(
        base,
        {
          ...REAL_IDS,
          ADMOB_BANNER_ID: 'ca-app-pub-3940256099942544/6300978111',
          ADMOB_REWARDED_ID: 'qualquer-coisa',
        },
        never,
      ),
    ).toThrow(
      /ADMOB_BANNER_ID: é um ID de teste do Google[\s\S]*ADMOB_REWARDED_ID: formato inválido/,
    );
  });

  it('troca o ID de aplicativo de teste: unidade com ~ no lugar de / também é recusada', () => {
    expect(() =>
      buildConfig(
        base,
        { ...REAL_IDS, ADMOB_BANNER_ID: 'ca-app-pub-1234567890123456~1111111111' },
        never,
      ),
    ).toThrow(/ADMOB_BANNER_ID: formato inválido/);
  });

  it('com os quatro IDs reais, monta o plugin e expõe os blocos em extra.admob', () => {
    const config = buildConfig(base, REAL_IDS, exists);
    expect((adsOptions(config) as [string, { androidAppId: string }])[1].androidAppId).toBe(
      REAL_IDS.ADMOB_ANDROID_APP_ID,
    );
    expect(config.extra).toMatchObject({
      appEnv: 'production',
      admob: {
        banner: REAL_IDS.ADMOB_BANNER_ID,
        interstitial: REAL_IDS.ADMOB_INTERSTITIAL_ID,
        rewarded: REAL_IDS.ADMOB_REWARDED_ID,
      },
    });
  });

  it('avisa (sem falhar) quando falta o google-services.json', () => {
    const warn = jest.fn();
    buildConfig(base, REAL_IDS, never, warn);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Analytics e Crashlytics'));
    warn.mockClear();
    buildConfig(base, REAL_IDS, exists, warn);
    expect(warn).not.toHaveBeenCalled();
  });
});
