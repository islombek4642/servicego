import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { THEME } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Service Go' }} />
      <View style={styles.container}>
        <Text style={styles.title}>Page not found</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Go to home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: THEME.bg,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.text,
  },
  link: {
    marginTop: 15,
    paddingVertical: 10,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
    color: THEME.primary,
  },
});
