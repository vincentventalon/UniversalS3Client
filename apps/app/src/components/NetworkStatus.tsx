import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

const OfflineContext = createContext(false);

/**
 * Tracks connectivity once for the whole app (mounted in App.tsx).
 * Screens read it with `useIsOffline()` and show `<OfflineBanner visible={offline} />`.
 */
export function NetworkStatusProvider({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    // isConnected is null while unknown (at launch): only an explicit false means offline.
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => setOffline(state.isConnected === false));
    return () => unsubscribe();
  }, []);
  return <OfflineContext.Provider value={offline}>{children}</OfflineContext.Provider>;
}

/** True when the device has no network connection. */
export function useIsOffline(): boolean {
  return useContext(OfflineContext);
}
