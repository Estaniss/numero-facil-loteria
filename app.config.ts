import type { ConfigContext, ExpoConfig } from 'expo/config';
import fs from 'node:fs';
import path from 'node:path';

type Plugin = NonNullable<ExpoConfig['plugins']>[number];

/** Plugins que este arquivo controla de acordo com o ambiente (qualquer versão vinda do app.json é substituída). */
const MANAGED_PLUGINS = [
  'react-native-google-mobile-ads',
  '@react-native-firebase/app',
  '@react-native-firebase/crashlytics',
];

const GOOGLE_TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const TEST_ANDROID_APP_ID = `${GOOGLE_TEST_PUBLISHER}~3347511713`;
const TEST_IOS_APP_ID = `${GOOGLE_TEST_PUBLISHER}~1458002511`;
const DEFAULT_GOOGLE_SERVICES = './google-services.json';

const APP_ID_PATTERN = /^ca-app-pub-\d{16}~\d{10}$/;
const UNIT_ID_PATTERN = /^ca-app-pub-\d{16}\/\d{10}$/;

/**
 * Variáveis lidas do ambiente: APP_ENV, ADMOB_ANDROID_APP_ID, ADMOB_BANNER_ID,
 * ADMOB_INTERSTITIAL_ID, ADMOB_REWARDED_ID e GOOGLE_SERVICES_JSON
 * (caminho do arquivo; no EAS, uma variável de ambiente do tipo arquivo).
 */
export type BuildEnv = Readonly<Record<string, string | undefined>>;

const pluginName = (plugin: Plugin): string =>
  typeof plugin === 'string' ? plugin : Array.isArray(plugin) ? String(plugin[0]) : '';

/** Em produção os IDs reais do AdMob são obrigatórios: impede publicar com anúncios de teste. */
function assertProductionAdIds(env: BuildEnv): void {
  const checks: [string, RegExp][] = [
    ['ADMOB_ANDROID_APP_ID', APP_ID_PATTERN],
    ['ADMOB_BANNER_ID', UNIT_ID_PATTERN],
    ['ADMOB_INTERSTITIAL_ID', UNIT_ID_PATTERN],
    ['ADMOB_REWARDED_ID', UNIT_ID_PATTERN],
  ];
  const problems = checks.flatMap(([key, pattern]) => {
    const value = env[key];
    if (!value) return [`${key}: não definido`];
    if (value.startsWith(GOOGLE_TEST_PUBLISHER)) return [`${key}: é um ID de teste do Google`];
    if (!pattern.test(value)) return [`${key}: formato inválido`];
    return [];
  });
  if (problems.length > 0) {
    throw new Error(
      `Build de produção sem IDs reais do AdMob. Configure as variáveis de ambiente do EAS:\n- ${problems.join('\n- ')}`,
    );
  }
}

/**
 * Monta a configuração final do app a partir do app.json:
 * - AdMob: IDs de teste fora de produção; em produção, só IDs reais (ou o build falha);
 * - Firebase: ligado automaticamente quando existe um google-services.json.
 */
export function buildConfig(
  config: Partial<ExpoConfig>,
  env: BuildEnv,
  fileExists: (file: string) => boolean,
  warn: (message: string) => void = () => undefined,
): ExpoConfig {
  const isProduction = env.APP_ENV === 'production';
  if (isProduction) assertProductionAdIds(env);

  const googleServicesFile =
    env.GOOGLE_SERVICES_JSON ||
    (fileExists(DEFAULT_GOOGLE_SERVICES) ? DEFAULT_GOOGLE_SERVICES : undefined);
  if (!googleServicesFile && isProduction) {
    warn(
      'google-services.json não encontrado: o build de produção ficará sem Analytics e Crashlytics.',
    );
  }

  const plugins: Plugin[] = [
    ...(config.plugins ?? []).filter((plugin) => !MANAGED_PLUGINS.includes(pluginName(plugin))),
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: env.ADMOB_ANDROID_APP_ID || TEST_ANDROID_APP_ID,
        iosAppId: TEST_IOS_APP_ID,
      },
    ],
    ...(googleServicesFile
      ? (['@react-native-firebase/app', '@react-native-firebase/crashlytics'] as Plugin[])
      : []),
  ];

  const { googleServicesFile: _ignored, ...android } = config.android ?? {};

  return {
    name: config.name ?? 'Número Fácil Loteria',
    slug: config.slug ?? 'numero-facil-loteria',
    ...config,
    android: { ...android, ...(googleServicesFile ? { googleServicesFile } : {}) },
    plugins,
    extra: {
      ...config.extra,
      appEnv: env.APP_ENV ?? 'development',
      admob: {
        banner: env.ADMOB_BANNER_ID ?? '',
        interstitial: env.ADMOB_INTERSTITIAL_ID ?? '',
        rewarded: env.ADMOB_REWARDED_ID ?? '',
      },
    },
  } as ExpoConfig;
}

export default ({ config }: ConfigContext): ExpoConfig =>
  buildConfig(
    config,
    process.env,
    (file) => fs.existsSync(path.resolve(__dirname, file)),
    (message) => console.warn(`[app.config] ${message}`),
  );
