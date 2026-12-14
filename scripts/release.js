#!/usr/bin/env node
'use strict';

/**
 * Gera a versão de loja (AAB) do Android: sobe a versão, valida o código, faz commit e tag,
 * compila no EAS e baixa o arquivo para ./dist. Veja `node scripts/release.js --help`.
 */

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { spawnSync } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const lib = require('./lib/release');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const FILES = ['app.json', 'package.json', 'package-lock.json'];

const HELP = `
Uso: npm run release -- <patch|minor|major|X.Y.Z> [opções]

Sobe a versão, valida, faz commit/tag, compila o AAB de produção no EAS e baixa o arquivo para ./dist.
O versionCode do Android é incrementado pelo próprio EAS (appVersionSource: remote + autoIncrement).

Opções:
  --yes, -y          não pede confirmação
  --dry-run          mostra o que seria feito, sem alterar nada
  --skip-checks      pula typecheck, lint e testes
  --no-wait          só enfileira o build no EAS (não baixa nem envia à loja)
  --no-download      não baixa o AAB depois do build
  --submit           envia o build à Play Store (faixa e status do eas.json)
  --push             faz push do commit e da tag ao final
  --profile <nome>   perfil do eas.json (padrão: production)
  --keep-on-failure  se o build falhar, mantém o commit e a tag da versão
  --allow-dirty      não bloqueia por alterações não commitadas (o EAS pode recusar o build)
  --help, -h         esta ajuda

Exemplos:
  npm run release -- patch
  npm run release -- minor --submit --push
  npm run release -- 2.0.0 --dry-run
`;

const log = (message = '') => console.log(message);
const step = (message) => console.log(`\n▶ ${message}`);

class ReleaseError extends Error {}

function readJson(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

/** Executa um comando no projeto. Em --dry-run, só mostra (comandos de leitura sempre rodam). */
function createRunner(dryRun) {
  const exec = (command, stdio) =>
    spawnSync(command, {
      cwd: ROOT,
      shell: true,
      encoding: 'utf8',
      stdio,
      maxBuffer: 256 * 1024 * 1024,
    });

  return {
    /** Mostra a saída no terminal; lança erro se falhar. */
    run(command) {
      if (dryRun) return log(`  [dry-run] ${command}`);
      log(`  $ ${command}`);
      if (exec(command, 'inherit').status !== 0) {
        throw new ReleaseError(`Falhou: ${command}`);
      }
    },
    /** Lê a saída de um comando sem alterar nada (roda também em --dry-run). */
    read(command) {
      const result = exec(command, ['ignore', 'pipe', 'ignore']);
      return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
    },
    /** Roda mostrando o progresso e devolvendo a saída padrão (usado no `eas build --json`). */
    capture(command) {
      if (dryRun) {
        log(`  [dry-run] ${command}`);
        return { ok: true, out: '' };
      }
      log(`  $ ${command}`);
      const result = exec(command, ['inherit', 'pipe', 'inherit']);
      return { ok: result.status === 0, out: result.stdout ?? '' };
    },
  };
}

/**
 * O EAS esconde a mensagem quando a configuração do app (app.config.ts) falha e mostra só
 * "expo config exited with non-zero code". Esta dica aponta como ver o motivo real.
 */
function printBuildHint(profile) {
  log(
    '\nDica: se o erro citar "expo config ... non-zero code", a configuração do app foi recusada.',
  );
  if (profile === 'production') {
    log(
      '  No perfil production o app.config.ts exige os 4 IDs reais do AdMob nas variáveis do EAS.',
    );
    log('  Veja a mensagem completa:   APP_ENV=production npx expo config --type public');
    log('  Cadastre as variáveis:      eas env:create   (ambiente production; veja o README)');
    log('  Para testar só o fluxo:     npm run release -- patch --profile preview');
  } else {
    log('  Veja a mensagem completa:   npx expo config --type public');
  }
}

function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(`${question} (s/N) `, (answer) => {
      rl.close();
      resolve(/^(s|sim|y|yes)$/i.test(answer.trim()));
    }),
  );
}

async function downloadFile(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(destination));
}

function megabytes(file) {
  return `${(fs.statSync(file).size / 1024 / 1024).toFixed(1)} MB`;
}

async function main() {
  const options = lib.parseArgs(process.argv.slice(2));
  if (options.help || !options.bump) {
    log(HELP);
    return options.help ? 0 : 1;
  }

  const sh = createRunner(options.dryRun);
  const appText = readJson('app.json');
  const slug = JSON.parse(appText).expo.slug;
  const current = JSON.parse(appText).expo.version;
  const next = lib.bumpVersion(current, options.bump);
  const tag = `v${next}`;
  const eas = sh.read('eas --version').ok ? 'eas' : 'npx --yes eas-cli';

  step(`Versão ${current} → ${next} (${options.profile})${options.dryRun ? ' [dry-run]' : ''}`);

  // 1) Pré-requisitos
  if (!sh.read('git rev-parse --is-inside-work-tree').ok)
    throw new ReleaseError('Não é um repositório git.');
  if (!options.allowDirty && sh.read('git status --porcelain').out !== '') {
    throw new ReleaseError(
      'Há alterações não commitadas. Faça commit (ou use --allow-dirty) e tente de novo.',
    );
  }
  if (sh.read(`git rev-parse -q --verify refs/tags/${tag}`).ok) {
    throw new ReleaseError(`A tag ${tag} já existe.`);
  }
  if (options.download && Number(process.versions.node.split('.')[0]) < 18) {
    throw new ReleaseError(
      'Baixar o AAB exige Node 18 ou superior (use --no-download ou atualize o Node).',
    );
  }
  if (!options.dryRun && !sh.read(`${eas} whoami`).ok) {
    throw new ReleaseError('Você não está logado no EAS. Rode: eas login');
  }
  log(`  branch: ${sh.read('git branch --show-current').out || '(desanexada)'}`);

  if (!options.yes && !options.dryRun && !(await confirm(`Gerar a versão ${next}?`))) {
    log('Cancelado.');
    return 1;
  }

  // 2) Validação do código
  if (options.skipChecks) {
    log('\n(checagens puladas: --skip-checks)');
  } else {
    step('Validando o código (typecheck, lint e testes)');
    sh.run('npm run typecheck');
    sh.run('npm run lint');
    sh.run('npm test -- --ci');
  }

  // 3) Versão, commit e tag
  step(`Atualizando a versão para ${next} e criando o commit e a tag ${tag}`);
  const originals = {};
  let releaseCommit = null;
  const restoreFiles = () => {
    for (const [file, text] of Object.entries(originals))
      fs.writeFileSync(path.join(ROOT, file), text);
  };

  if (options.dryRun) {
    log(
      `  [dry-run] atualizaria ${FILES.filter((f) => fs.existsSync(path.join(ROOT, f))).join(', ')}`,
    );
    log(`  [dry-run] git commit -m "chore(release): ${tag}" && git tag -a ${tag}`);
  } else {
    const updaters = {
      'app.json': lib.updateAppJson,
      'package.json': lib.updatePackageJson,
      'package-lock.json': lib.updatePackageLock,
    };
    for (const file of FILES) {
      if (!fs.existsSync(path.join(ROOT, file))) continue;
      originals[file] = readJson(file);
      fs.writeFileSync(path.join(ROOT, file), updaters[file](originals[file], next));
    }
    try {
      const staged = Object.keys(originals).join(' ');
      sh.run(`git add ${staged}`);
      sh.run(`git commit -m "chore(release): ${tag}"`);
      releaseCommit = sh.read('git rev-parse HEAD').out;
      sh.run(`git tag -a ${tag} -m "Versão ${next}"`);
    } catch (error) {
      restoreFiles();
      throw error;
    }
  }

  /** Desfaz o commit e a tag da versão (sem apagar nenhuma outra alteração do usuário). */
  const rollback = () => {
    if (options.keepOnFailure || !releaseCommit) {
      log(
        `\nMantido o commit e a tag ${tag}. Para desfazer: git tag -d ${tag} && git reset --mixed HEAD~1`,
      );
      return;
    }
    if (sh.read('git rev-parse HEAD').out !== releaseCommit) {
      log('\nO HEAD mudou depois da versão; não desfiz nada automaticamente.');
      return;
    }
    sh.read(`git tag -d ${tag}`);
    sh.read('git reset --mixed HEAD~1');
    restoreFiles();
    log(`\n↩ Desfeito o commit e a tag ${tag}: a versão volta a ser ${current}.`);
  };

  // 4) Build no EAS
  step(`Compilando no EAS (${options.wait ? 'aguardando o término' : 'só enfileirando'})`);
  let build = null;
  try {
   const easEnvironment =
  options.profile === 'production' ? 'production' : options.profile;

const appEnv =
  options.profile === 'production' ? 'production' : 'preview';

const buildCommand =
  `${eas} env:exec ${easEnvironment} ` +
  `"npx cross-env APP_ENV=${appEnv} ${eas} build ` +
  `--platform android --profile ${options.profile} ` +
  `--non-interactive --json${options.wait ? '' : ' --no-wait'}"`;

const result = sh.capture(buildCommand);
    if (!result.ok) throw new ReleaseError('O EAS retornou erro no build.');
    if (!options.dryRun) {
      const builds = lib.parseBuildOutput(result.out);
      if (options.wait) {
        build = lib.pickFinishedBuild(builds);
        if (!build)
          throw new ReleaseError('O build não terminou com sucesso (veja o link do EAS acima).');
      } else {
        build = builds?.[0] ?? null;
      }
    }
  } catch (error) {
    rollback();
    printBuildHint(options.profile);
    throw error;
  }

  if (!options.dryRun && build) {
    log(`\n✔ Build ${options.wait ? 'concluído' : 'enfileirado'}`);
    log(
      `  versão ${next}${build.appBuildVersion ? ` (versionCode ${build.appBuildVersion})` : ''}`,
    );
    if (build.buildDetailsPageUrl) log(`  ${build.buildDetailsPageUrl}`);
  }

  // 5) Download do arquivo
  if (options.download) {
    step('Baixando o AAB');
    if (options.dryRun) {
      log(`  [dry-run] baixaria o arquivo para dist/${slug}-${next}-<versionCode>.aab`);
    } else {
      fs.mkdirSync(DIST, { recursive: true });
      const target = path.join(
        DIST,
        lib.artifactFileName(slug, next, build.appBuildVersion, build.artifacts.buildUrl),
      );
      try {
        await downloadFile(build.artifacts.buildUrl, target);
        log(`  ✔ ${path.relative(ROOT, target)} (${megabytes(target)})`);
      } catch (error) {
        log(
          `  ⚠ Não consegui baixar (${error.message}). O link continua no EAS: ${build.artifacts.buildUrl}`,
        );
      }
    }
  }

  // 6) Envio à Play Store (opcional). O build já existe: falhar aqui não desfaz a versão.
  if (options.submit) {
    step('Enviando à Play Store');
    try {
      sh.run(
        `${eas} submit --platform android --profile production --id ${build?.id ?? '<id>'} --non-interactive`,
      );
    } catch {
      log(`  ⚠ O envio falhou. Para tentar de novo: ${eas} submit --platform android --latest`);
    }
  }

  // 7) Push (opcional)
  if (options.push) {
    step('Enviando o commit e a tag ao repositório');
    // Em branch nova (sem upstream) cria o vínculo com o origin; senão, push normal.
    const hasUpstream = sh.read('git rev-parse --abbrev-ref --symbolic-full-name @{u}').ok;
    const pushCommand = hasUpstream
      ? 'git push --follow-tags'
      : 'git push --follow-tags -u origin HEAD';
    try {
      sh.run(pushCommand);
    } catch {
      log(`  ⚠ O push falhou. Faça manualmente: ${pushCommand}`);
    }
  }

  log(`\n✔ Versão ${next} pronta.${options.dryRun ? ' (simulação: nada foi alterado)' : ''}`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(`\n✖ ${error.message}`);
    process.exit(1);
  },
);
