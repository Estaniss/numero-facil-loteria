import { Card, EmptyState, Screen, SectionHeader } from '@/components/ui';

export default function MyGamesScreen() {
  return (
    <Screen>
      <SectionHeader title="Meus jogos" caption="Jogos salvos neste aparelho." />
      <Card>
        <EmptyState
          icon="albums-outline"
          title="Nenhum jogo salvo ainda"
          description="Os jogos que você gerar ficam guardados aqui, mesmo sem internet."
        />
      </Card>
    </Screen>
  );
}
