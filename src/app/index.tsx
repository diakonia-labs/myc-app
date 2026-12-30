import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Placeholder screen: the real welcome screen comes with the design system.
export default function IndexScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text role="heading">Manage Your Church</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
