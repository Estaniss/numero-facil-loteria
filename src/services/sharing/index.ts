import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

export { APP_NAME, formatClosure, formatSingleGame } from './formatGame';

export type ShareOutcome = 'shared' | 'dismissed' | 'error';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareText(text: string): Promise<ShareOutcome> {
  try {
    const result = await Share.share({ message: text });
    return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
  } catch {
    return 'error';
  }
}
