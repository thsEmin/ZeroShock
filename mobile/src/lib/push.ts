// Web: expo-notifications only supports Android and iOS (see push.native.ts).
export async function registerForPush(): Promise<void> {}
export async function forgetPushToken(): Promise<void> {}
export function usePushTaps(): void {}
