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

### Checklist antes de publicar
- [ ] App e 3 blocos de anúncio criados no AdMob; variáveis `ADMOB_*` no ambiente `production` do EAS.
- [ ] Projeto Firebase com o package `com.estanis.numerofacilloteria`; `google-services.json` no EAS.
- [ ] Política de privacidade publicada e formulário de segurança de dados da Play Store preenchido
      (anúncios com ID de publicidade, Analytics e Crashlytics).
- [ ] Revisão das políticas do AdMob e da Play Store para apps ligados a loterias e classificação etária.
- [ ] Teste do APK de preview em aparelho: anúncios, compartilhar, histórico e modo avião.
