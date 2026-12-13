const {
  artifactFileName,
  bumpVersion,
  compareVersions,
  parseArgs,
  parseBuildOutput,
  pickFinishedBuild,
  updateAppJson,
  updatePackageJson,
  updatePackageLock,
} = require('../lib/release');

describe('bumpVersion', () => {
  it.each([
    ['1.2.3', 'patch', '1.2.4'],
    ['1.2.3', 'minor', '1.3.0'],
    ['1.2.3', 'major', '2.0.0'],
    ['1.9.9', 'patch', '1.9.10'],
    ['0.0.0', 'minor', '0.1.0'],
    ['1.2.3', '1.3.0', '1.3.0'],
    ['1.2.3', '10.0.0', '10.0.0'],
  ])('%s + %s = %s', (current, bump, expected) => {
    expect(bumpVersion(current, bump)).toBe(expected);
  });

  it('recusa versões inválidas, iguais ou menores que a atual', () => {
    expect(() => bumpVersion('1.2', 'patch')).toThrow(/Versão atual inválida/);
    expect(() => bumpVersion('1.2.3', 'grande')).toThrow(/Tipo de versão inválido/);
    expect(() => bumpVersion('1.2.3', '1.2.3')).toThrow(/maior que a atual/);
    expect(() => bumpVersion('1.2.3', '1.2.2')).toThrow(/maior que a atual/);
    expect(() => bumpVersion('1.2.3', '1.2.3-beta')).toThrow(/Tipo de versão inválido/);
  });

  it('compara versões numericamente, não como texto', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBe(1);
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('0.9.9', '1.0.0')).toBe(-1);
  });
});

describe('parseArgs', () => {
  it('lê o tipo de versão e usa os padrões seguros', () => {
    expect(parseArgs(['patch'])).toMatchObject({
      bump: 'patch',
      profile: 'production',
      yes: false,
      dryRun: false,
      wait: true,
      download: true,
      submit: false,
      push: false,
    });
  });

  it('lê as opções em qualquer ordem', () => {
    const options = parseArgs([
      '--yes',
      'minor',
      '--submit',
      '--push',
      '--profile',
      'preview',
      '--dry-run',
    ]);
    expect(options).toMatchObject({
      bump: 'minor',
      yes: true,
      submit: true,
      push: true,
      profile: 'preview',
      dryRun: true,
    });
  });

  it('--no-wait não baixa nem envia à loja (não há arquivo ainda)', () => {
    expect(parseArgs(['patch', '--no-wait', '--submit'])).toMatchObject({
      wait: false,
      download: false,
      submit: false,
    });
  });

  it('recusa opção desconhecida, argumento sobrando e --profile sem valor', () => {
    expect(() => parseArgs(['patch', '--rapido'])).toThrow(/Opção desconhecida: --rapido/);
    expect(() => parseArgs(['patch', 'minor'])).toThrow(/Argumento a mais: minor/);
    expect(() => parseArgs(['patch', '--profile'])).toThrow(/--profile precisa de um valor/);
  });

  it('--help não exige tipo de versão', () => {
    expect(parseArgs(['-h']).help).toBe(true);
    expect(parseArgs([]).bump).toBeUndefined();
  });
});

describe('atualização dos arquivos de versão', () => {
  const appJson = `{\n  "expo": {\n    "name": "Número Fácil Loteria",\n    "version": "1.0.0",\n    "android": { "package": "com.estanis.numerofacilloteria" }\n  }\n}\n`;
  const packageJson = `{\n  "name": "numero-facil-loteria",\n  "version": "1.0.0",\n  "dependencies": { "expo": "~54.0.0" }\n}\n`;

  it('troca só a versão e preserva o resto do arquivo', () => {
    const updated = updateAppJson(appJson, '1.1.0');
    expect(JSON.parse(updated).expo.version).toBe('1.1.0');
    expect(updated).toBe(appJson.replace('"version": "1.0.0"', '"version": "1.1.0"'));

    const pkg = updatePackageJson(packageJson, '1.1.0');
    expect(pkg).toBe(packageJson.replace('"version": "1.0.0"', '"version": "1.1.0"'));
  });

  it('falha se o campo não existir ou não puder ser lido de volta', () => {
    expect(() => updateAppJson('{ "expo": {} }', '1.1.0')).toThrow(/não encontrado/);
    expect(() => updateAppJson('{ "version": "1.0.0", "expo": {} }', '1.1.0')).toThrow(
      /com segurança/,
    );
  });

  it('atualiza a versão do projeto no package-lock, sem tocar nas dependências', () => {
    const lock = JSON.stringify({
      name: 'numero-facil-loteria',
      version: '1.0.0',
      packages: {
        '': { name: 'numero-facil-loteria', version: '1.0.0' },
        'node_modules/x': { version: '9.9.9' },
      },
    });
    const updated = JSON.parse(updatePackageLock(lock, '1.1.0'));
    expect(updated.version).toBe('1.1.0');
    expect(updated.packages[''].version).toBe('1.1.0');
    expect(updated.packages['node_modules/x'].version).toBe('9.9.9');
  });
});

describe('saída do EAS', () => {
  const finished = {
    id: 'b1',
    status: 'FINISHED',
    appBuildVersion: '12',
    artifacts: { buildUrl: 'https://expo.dev/artifacts/eas/abc.aab' },
  };

  it('extrai a lista de builds mesmo com texto ao redor', () => {
    const output = `Carregando...\n${JSON.stringify([finished])}\n`;
    expect(parseBuildOutput(output)).toEqual([finished]);
  });

  it('devolve null para saída sem JSON ou quebrada', () => {
    expect(parseBuildOutput('sem json')).toBeNull();
    expect(parseBuildOutput('[ {quebrado ]')).toBeNull();
    expect(parseBuildOutput('{"a":1}')).toBeNull();
  });

  it('só aceita build concluído e com arquivo', () => {
    expect(pickFinishedBuild([finished])).toBe(finished);
    expect(pickFinishedBuild([{ ...finished, status: 'ERRORED' }])).toBeNull();
    expect(pickFinishedBuild([{ ...finished, artifacts: {} }])).toBeNull();
    expect(pickFinishedBuild(null)).toBeNull();
    expect(pickFinishedBuild([])).toBeNull();
  });

  it('nomeia o arquivo com versão e versionCode', () => {
    expect(artifactFileName('app', '1.2.0', '12', 'https://x/y.aab')).toBe('app-1.2.0-12.aab');
    expect(artifactFileName('app', '1.2.0', '12', 'https://x/y.apk?token=1')).toBe(
      'app-1.2.0-12.apk',
    );
    expect(artifactFileName('app', '1.2.0', undefined, 'https://x/download')).toBe('app-1.2.0.aab');
  });
});
