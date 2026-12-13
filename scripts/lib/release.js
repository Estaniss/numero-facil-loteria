'use strict';

/**
 * Lógica pura do script de release (sem rede, sem git, sem processos): fica aqui para ser testada.
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const BUMPS = ['major', 'minor', 'patch'];

/** "1.2.3" + "patch" -> "1.2.4"; também aceita uma versão explícita maior que a atual. */
function bumpVersion(current, bump) {
  const match = SEMVER.exec(current);
  if (!match) throw new Error(`Versão atual inválida: "${current}" (esperado X.Y.Z).`);
  const [major, minor, patch] = match.slice(1).map(Number);

  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  if (bump === 'patch') return `${major}.${minor}.${patch + 1}`;

  if (!SEMVER.test(bump)) {
    throw new Error(`Tipo de versão inválido: "${bump}". Use patch, minor, major ou X.Y.Z.`);
  }
  if (compareVersions(bump, current) <= 0) {
    throw new Error(`A nova versão (${bump}) precisa ser maior que a atual (${current}).`);
  }
  return bump;
}

function compareVersions(a, b) {
  const pa = SEMVER.exec(a).slice(1).map(Number);
  const pb = SEMVER.exec(b).slice(1).map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

const DEFAULT_OPTIONS = {
  bump: undefined,
  profile: 'production',
  yes: false,
  dryRun: false,
  skipChecks: false,
  allowDirty: false,
  wait: true,
  download: true,
  submit: false,
  push: false,
  keepOnFailure: false,
  help: false,
};

const FLAGS = {
  '--yes': ['yes', true],
  '-y': ['yes', true],
  '--dry-run': ['dryRun', true],
  '--skip-checks': ['skipChecks', true],
  '--allow-dirty': ['allowDirty', true],
  '--no-wait': ['wait', false],
  '--no-download': ['download', false],
  '--submit': ['submit', true],
  '--push': ['push', true],
  '--keep-on-failure': ['keepOnFailure', true],
  '--help': ['help', true],
  '-h': ['help', true],
};

function parseArgs(argv) {
  const options = { ...DEFAULT_OPTIONS };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--profile') {
      options.profile = argv[++i];
      if (!options.profile)
        throw new Error('--profile precisa de um valor (ex.: --profile production).');
    } else if (FLAGS[arg]) {
      const [key, value] = FLAGS[arg];
      options[key] = value;
    } else if (arg.startsWith('-')) {
      throw new Error(`Opção desconhecida: ${arg}`);
    } else if (options.bump === undefined) {
      options.bump = arg;
    } else {
      throw new Error(`Argumento a mais: ${arg}`);
    }
  }
  // Sem esperar o build terminar não há arquivo para baixar nem para enviar à loja.
  if (!options.wait) {
    options.download = false;
    options.submit = false;
  }
  return options;
}

/** Troca o valor de "version" mantendo o restante do arquivo igual (poucas linhas no diff). */
function replaceJsonVersion(text, version, readBack) {
  const pattern = /("version"\s*:\s*")[^"]*(")/;
  if (!pattern.test(text)) throw new Error('Campo "version" não encontrado.');
  const updated = text.replace(pattern, `$1${version}$2`);
  if (readBack(JSON.parse(updated)) !== version) {
    throw new Error('Não foi possível atualizar a versão com segurança.');
  }
  return updated;
}

const readAppVersion = (appJson) => appJson?.expo?.version;
const readPackageVersion = (pkg) => pkg?.version;

function updateAppJson(text, version) {
  return replaceJsonVersion(text, version, readAppVersion);
}

function updatePackageJson(text, version) {
  return replaceJsonVersion(text, version, readPackageVersion);
}

/** O package-lock repete a versão do projeto na raiz e em packages[""]. */
function updatePackageLock(text, version) {
  const lock = JSON.parse(text);
  lock.version = version;
  if (lock.packages && lock.packages['']) lock.packages[''].version = version;
  return `${JSON.stringify(lock, null, 2)}\n`;
}

/** Extrai a lista de builds da saída do `eas build --json` (ignora qualquer texto ao redor). */
function parseBuildOutput(output) {
  const start = output.indexOf('[');
  const end = output.lastIndexOf(']');
  if (start < 0 || end < start) return null;
  try {
    const parsed = JSON.parse(output.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Primeiro build concluído com arquivo para baixar. */
function pickFinishedBuild(builds) {
  return (builds ?? []).find((b) => b && b.status === 'FINISHED' && b.artifacts?.buildUrl) ?? null;
}

function artifactFileName(slug, version, buildVersion, url) {
  const extension = /\.(aab|apk)(\?|$)/i.exec(url)?.[1]?.toLowerCase() ?? 'aab';
  const code = buildVersion ? `-${buildVersion}` : '';
  return `${slug}-${version}${code}.${extension}`;
}

module.exports = {
  BUMPS,
  artifactFileName,
  bumpVersion,
  compareVersions,
  parseArgs,
  parseBuildOutput,
  pickFinishedBuild,
  updateAppJson,
  updatePackageJson,
  updatePackageLock,
};
