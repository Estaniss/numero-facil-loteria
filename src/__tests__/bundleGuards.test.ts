
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      return sourceFiles(full);
    }

    return /\.(ts|tsx)$/.test(entry.name) && !full.includes('__tests__')
      ? [full]
      : [];
  });
}

const sources = sourceFiles(ROOT).map((file) => ({
  file: path.relative(ROOT, file).replace(/\\/g, '/'),
  text: fs.readFileSync(file, 'utf8'),
}));

/**
 * O Metro não elimina código morto: importar o "barril" de um pacote de fontes ou de ícones
 * leva todos os arquivos .ttf para o aplicativo (eram 37 fontes / 10 MB; hoje são 6 / 2 MB).
 */
describe('tamanho do aplicativo', () => {
  it.each([
    ['@expo/vector-icons', "use '@expo/vector-icons/Ionicons'"],
    [
      '@expo-google-fonts/inter',
      "importe cada peso: '@expo-google-fonts/inter/400Regular'",
    ],
  ])('ninguém importa o pacote inteiro %s', (pkg, hint) => {
    const offenders = sources
      .filter(({ text }) => new RegExp(`from ['"]${pkg}['"]`).test(text))
      .map(({ file }) => file);

    expect({ pkg, hint, offenders }).toEqual({
      pkg,
      hint,
      offenders: [],
    });
  });

  it('as fontes carregadas são só os cinco pesos usados no tema', () => {
    const layout = sources.find(({ file }) =>
      file.endsWith('app/_layout.tsx')
    );

    expect(layout).toBeDefined();

    if (!layout) {
      throw new Error(
        `Arquivo app/_layout.tsx não encontrado em ${ROOT}`
      );
    }

    const weights =
      layout.text.match(/@expo-google-fonts\/inter\/\w+/g) ?? [];

    expect(weights.sort()).toEqual([
      '@expo-google-fonts/inter/400Regular',
      '@expo-google-fonts/inter/500Medium',
      '@expo-google-fonts/inter/600SemiBold',
      '@expo-google-fonts/inter/700Bold',
      '@expo-google-fonts/inter/800ExtraBold',
    ]);
  });
});
