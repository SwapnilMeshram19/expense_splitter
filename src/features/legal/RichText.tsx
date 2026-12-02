import { router, type Href } from 'expo-router';
import { Linking, type StyleProp, type TextStyle } from 'react-native';

import { AppText } from '@/ui/AppText';
import { useTheme } from '@/ui/theme';

import { parseInline } from './inline';

/**
 * Text with **bold** and [links](…) (see ./inline.ts). In-app paths open the screen; mailto: and
 * https: open the mail app or browser. Unsafe links never reach here: the parser drops them.
 */
export function RichText({
  text,
  color,
  style,
}: {
  text: string;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  const theme = useTheme();
  return (
    <AppText color={color} style={style}>
      {parseInline(text).map((part, i) => {
        if (part.kind === 'bold') {
          return (
            <AppText key={i} color={color} style={{ fontWeight: '700' }}>
              {part.text}
            </AppText>
          );
        }
        if (part.kind === 'link') {
          const href = part.href;
          return (
            <AppText
              key={i}
              color={theme.primary}
              style={{ textDecorationLine: 'underline' }}
              accessibilityRole="link"
              onPress={() =>
                href.startsWith('/') ? router.push(href as Href) : void Linking.openURL(href)
              }
            >
              {part.text}
            </AppText>
          );
        }
        return part.text;
      })}
    </AppText>
  );
}
