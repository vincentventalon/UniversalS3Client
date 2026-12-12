// Icon fonts (@expo/vector-icons) load asynchronously, which in tests means a
// setState after the test ends ("not wrapped in act" / "environment torn down").
// Report every font as already loaded.
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
}));
