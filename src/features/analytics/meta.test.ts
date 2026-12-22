/**
 * Meta App Events: started once, after the iPhone tracking answer, and never able to break the app. A build without
 * the SDK, without the Meta IDs, or with a failing SDK does nothing.
 */
const mockSettings = {
  initializeSDK: jest.fn(),
  setAutoLogAppEventsEnabled: jest.fn(),
  setAdvertiserIDCollectionEnabled: jest.fn(),
  setAdvertiserTrackingEnabled: jest.fn().mockResolvedValue(true),
};
const mockAtt = {
  getTrackingPermissionsAsync: jest.fn(),
  requestTrackingPermissionsAsync: jest.fn(),
};
let mockOS = 'ios';
let mockConfigured: boolean | undefined = true;
let mockHasSdk = true;
let mockAppState = 'active';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { get expoConfig() { return { extra: { metaAppEvents: mockConfigured } }; } },
}));
jest.mock('react-native', () => ({
  Platform: { get OS() { return mockOS; } },
  AppState: {
    get currentState() { return mockAppState; },
    addEventListener: jest.fn(),
  },
}));
jest.mock('react-native-fbsdk-next', () => {
  if (!mockHasSdk) throw new Error('native module missing');
  return { Settings: mockSettings };
}, { virtual: true });
jest.mock('expo-tracking-transparency', () => mockAtt, { virtual: true });

function load() {
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./meta') as typeof import('./meta');
}

beforeEach(() => {
  Object.values(mockSettings).forEach((f) => f.mockClear());
  mockAtt.getTrackingPermissionsAsync.mockReset();
  mockAtt.requestTrackingPermissionsAsync.mockReset();
  mockOS = 'ios';
  mockConfigured = true;
  mockHasSdk = true;
  mockAppState = 'active';
});

describe('on iPhone', () => {
  it('asks the tracking question when it is undetermined, then starts the SDK with the answer', async () => {
    mockAtt.getTrackingPermissionsAsync.mockResolvedValue({ granted: false, status: 'undetermined' });
    mockAtt.requestTrackingPermissionsAsync.mockResolvedValue({ granted: true });
    expect(await load().startMetaAppEvents()).toBe(true);
    expect(mockAtt.requestTrackingPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockSettings.setAdvertiserTrackingEnabled).toHaveBeenCalledWith(true);
    expect(mockSettings.setAdvertiserIDCollectionEnabled).toHaveBeenCalledWith(true);
    expect(mockSettings.initializeSDK).toHaveBeenCalledTimes(1);
  });

  it('does not ask again once answered, and starts without the advertising ID when refused', async () => {
    mockAtt.getTrackingPermissionsAsync.mockResolvedValue({ granted: false, status: 'denied' });
    expect(await load().startMetaAppEvents()).toBe(true);
    expect(mockAtt.requestTrackingPermissionsAsync).not.toHaveBeenCalled();
    expect(mockSettings.setAdvertiserIDCollectionEnabled).toHaveBeenCalledWith(false);
    expect(mockSettings.initializeSDK).toHaveBeenCalledTimes(1);
  });

  it('starts without the advertising ID if the tracking module throws', async () => {
    mockAtt.getTrackingPermissionsAsync.mockRejectedValue(new Error('boom'));
    expect(await load().startMetaAppEvents()).toBe(true);
    expect(mockSettings.setAdvertiserIDCollectionEnabled).toHaveBeenCalledWith(false);
  });
});

describe('on Android', () => {
  it('starts the SDK without a tracking question', async () => {
    mockOS = 'android';
    expect(await load().startMetaAppEvents()).toBe(true);
    expect(mockAtt.getTrackingPermissionsAsync).not.toHaveBeenCalled();
    expect(mockSettings.setAutoLogAppEventsEnabled).toHaveBeenCalledWith(true);
    expect(mockSettings.initializeSDK).toHaveBeenCalledTimes(1);
  });
});

describe('start once, never break the app', () => {
  it('starts only once however often it is called', async () => {
    mockOS = 'android';
    const { startMetaAppEvents } = load();
    await Promise.all([startMetaAppEvents(), startMetaAppEvents()]);
    await startMetaAppEvents();
    expect(mockSettings.initializeSDK).toHaveBeenCalledTimes(1);
  });

  it('does nothing in a build made without the Meta IDs', async () => {
    mockOS = 'android';
    mockConfigured = undefined;
    expect(await load().startMetaAppEvents()).toBe(false);
    expect(mockSettings.initializeSDK).not.toHaveBeenCalled();
  });

  it('does nothing in a build that does not carry the SDK', async () => {
    mockOS = 'android';
    mockHasSdk = false;
    expect(await load().startMetaAppEvents()).toBe(false);
  });

  it('does nothing on the web', async () => {
    mockOS = 'web';
    expect(await load().startMetaAppEvents()).toBe(false);
  });

  it('reports false instead of throwing when the SDK fails to start', async () => {
    mockOS = 'android';
    mockSettings.initializeSDK.mockImplementationOnce(() => { throw new Error('no app id'); });
    expect(await load().startMetaAppEvents()).toBe(false);
  });
});
