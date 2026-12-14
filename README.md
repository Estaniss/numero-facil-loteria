# Número Fácil Loteria

Aplicativo Android (React Native + Expo SDK 54 + TypeScript) para gerar, organizar e compartilhar jogos
da Lotofácil, Mega-Sena, Quina e Lotomania. Tudo funciona no aparelho, sem backend.

## Desenvolvimento

```bash
npm install            # o .npmrc ativa legacy-peer-deps (peers opcionais do Expo 54 conflitam no npm)
npm run android        # compila e abre no aparelho/emulador (dev build; não roda no Expo Go)
npm run typecheck && npm run lint && npm test
```

Estrutura: `src/core/loteria` (regras e matemática, TypeScript puro), `src/services` (anúncios, histórico,
telemetria, compartilhamento), `src/contexts`, `src/components`, `src/app` (rotas do Expo Router).

## Desempenho e tamanho

- Fontes e ícones se importam por caminho específico (`@expo/vector-icons/Ionicons`,
  `@expo-google-fonts/inter/400Regular`). O Metro não elimina código morto: importar o pacote inteiro leva
  dezenas de `.ttf` ao app (eram 37 fontes / 10 MB; hoje são 6 / 2 MB). `bundleGuards.test.ts` impede a regressão.
- A grade de dezenas usa células memoizadas e um callback estável: tocar numa dezena renderiza só ela
  (`performance.test.tsx` mede isso). Os painéis de jogo avulso e de fechamento são montados na primeira vez que
  são usados, e a lista de jogos salvos aparece de 20 em 20.
- Contas pesadas (probabilidades do conjunto) rodam em blocos curtos, sem travar a tela.

## Variáveis de ambiente (EAS)

`app.config.ts` lê estas variáveis. Fora de produção, os anúncios usam IDs de teste do Google.

| Variável | Uso |
|---|---|
| `APP_ENV` | Definida em cada perfil do `eas.json` (`development`, `staging`, `production`). |
| `ADMOB_ANDROID_APP_ID` | ID do aplicativo no AdMob (`ca-app-pub-…~…`). |
| `ADMOB_BANNER_ID`, `ADMOB_INTERSTITIAL_ID`, `ADMOB_REWARDED_ID` | IDs dos blocos (`ca-app-pub-…/…`). |
| `GOOGLE_SERVICES_JSON` | Arquivo `google-services.json` (variável do tipo arquivo no EAS). |

Cadastre as variáveis do ambiente `production` do EAS (uma vez; o comando pergunta nome, valor e visibilidade):

```bash
eas env:create          # ADMOB_ANDROID_APP_ID, ADMOB_BANNER_ID, ADMOB_INTERSTITIAL_ID, ADMOB_REWARDED_ID
eas env:list production # confere o que está cadastrado
```

Se o build de produção falhar com `expo config ... exited with non-zero code: 1`, é o `app.config.ts` recusando a
configuração (o EAS esconde a mensagem). Veja o motivo com `APP_ENV=production npx expo config --type public`.
Para validar o fluxo de release antes de ter os IDs reais, use `npm run release -- patch --profile preview`
(APK com anúncios de teste).

**Em produção os quatro IDs do AdMob são obrigatórios**: o build falha se faltar algum ou se for ID de teste.
Sem `google-services.json` o app compila sem Analytics/Crashlytics (e o build de produção avisa).
Localmente, um `google-services.json` na raiz liga o Firebase automaticamente (o arquivo fica no `.gitignore`).

## Build e publicação

```bash
eas login && eas init                       # uma vez
eas env:create --environment production     # ADMOB_*, e GOOGLE_SERVICES_JSON como arquivo
eas build --profile preview --platform android      # APK para testar (npm run build:preview)
eas build --profile production --platform android   # AAB para a Play Store (npm run build:production)
eas submit --platform android                        # envia ao teste interno como rascunho
```

O `versionCode` é incrementado pelo EAS (`appVersionSource: remote` + `autoIncrement`). Para uma nova
versão visível ao usuário, altere `version` no `app.json`.

### Gerar a versão da loja (script)

```bash
npm run release -- patch          # 1.0.0 -> 1.0.1   (ou: minor, major, ou uma versão como 1.4.0)
npm run release -- minor --submit --push
npm run release -- patch --dry-run   # mostra o que seria feito, sem alterar nada
```

O script (`scripts/release.js`): confere que o git está limpo e que você está logado no EAS, roda
`typecheck`, `lint` e testes, sobe a versão em `app.json`, `package.json` e `package-lock.json`, cria o
commit `chore(release): vX.Y.Z` e a tag `vX.Y.Z`, compila o AAB de produção no EAS e baixa o arquivo para
`dist/numero-facil-loteria-<versão>-<versionCode>.aab`. Se o build falhar, o commit e a tag são desfeitos e a
versão volta ao que era (use `--keep-on-failure` para mantê-los).

- `--submit` envia o build à Play Store (faixa e status definidos no `eas.json`); `--push` envia commit e tag ao git;
  `--no-wait` só enfileira o build; `--no-download` não baixa o arquivo; `--skip-checks` pula as validações.
- O `versionCode` é do EAS (`appVersionSource: remote` + `autoIncrement`). Se o app já estiver na Play Store com
  um `versionCode` maior que o do EAS, alinhe uma vez com `eas build:version:set -p android`.
- Atalhos: `npm run release:patch`, `release:minor`, `release:major` e `release:dry`.

### Checklist antes de publicar
- [ ] App e 3 blocos de anúncio criados no AdMob; variáveis `ADMOB_*` no ambiente `production` do EAS.
- [ ] Projeto Firebase com o package `com.estanis.numerofacilloteria`; `google-services.json` no EAS.
- [ ] Política de privacidade publicada e formulário de segurança de dados da Play Store preenchido
      (anúncios com ID de publicidade, Analytics e Crashlytics).
- [ ] Revisão das políticas do AdMob e da Play Store para apps ligados a loterias e classificação etária.
- [ ] Teste do APK de preview em aparelho: anúncios, compartilhar, histórico e modo avião.
