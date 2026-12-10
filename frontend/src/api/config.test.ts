type Platform = 'ios' | 'android';
const globals = globalThis as unknown as { __DEV__: boolean };

function loadApiBaseUrl(platform: Platform, envUrl?: string, dev = true): string {
  const original = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = envUrl;

  let url = '';
  const wasDev = globals.__DEV__;
  globals.__DEV__ = dev;
  try {
  jest.isolateModules(() => {
    jest.replaceProperty(require('react-native').Platform, 'OS', platform);
    jest.doMock('expo-constants', () => ({ expoConfig: { extra: {} } }), { virtual: true });
    url = require('./config').API_BASE_URL;
  });
  } finally {
    globals.__DEV__ = wasDev;
    jest.restoreAllMocks();
  }

  if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = original;
  return url;
}

describe('API_BASE_URL', () => {
  it.each<Platform>(['ios', 'android'])(
    'uses EXPO_PUBLIC_API_URL on %s',
    (platform) => {
      expect(loadApiBaseUrl(platform, 'http://192.168.1.8:5001')).toBe('http://192.168.1.8:5001');
    },
  );

  it('falls back to the Android emulator host address when nothing is configured', () => {
    expect(loadApiBaseUrl('android')).toBe('http://10.0.2.2:5001');
  });

  it('falls back to localhost on iOS (simulator) when nothing is configured', () => {
    expect(loadApiBaseUrl('ios')).toBe('http://localhost:5001');
  });

  it('release builds refuse a server address without HTTPS', () => {
    expect(() => loadApiBaseUrl('ios', 'http://192.168.1.8:5001', false)).toThrow(/HTTPS/);
  });

  it('release builds accept an HTTPS server address', () => {
    expect(loadApiBaseUrl('ios', 'https://api.tracet.example', false)).toBe('https://api.tracet.example');
  });
});
