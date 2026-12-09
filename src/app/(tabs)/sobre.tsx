import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { AppText, Ball, Card, Screen, SectionHeader } from '@/components/ui';
import { DISCLAIMER } from '@/constants/texts';
import { colors } from '@/theme';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen>
      <View style={styles.brand}>
        <Ball label="N" size={56} />
        <View>
          <AppText variant="title">Número Fácil Loteria</AppText>
          <AppText variant="caption" color={colors.gray}>
            Versão {version}
          </AppText>
        </View>
      </View>

      <SectionHeader title="Aviso importante" />
      <Card borderColor="rgba(245,196,81,0.35)">
        <AppText variant="body">{DISCLAIMER}</AppText>
      </Card>

      <SectionHeader title="Seus dados" />
      <Card>
        <AppText variant="body" color={colors.gray}>
          Tudo funciona neste aparelho, sem cadastro e sem internet. Seus jogos ficam salvos apenas
          no seu celular.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
