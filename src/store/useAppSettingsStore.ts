import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type StorageMode = 'local' | 'hybrid' | 'cloud';
export type AppLanguage = 'en' | 'vi';
export type UiVersion = 'v1' | 'v2';

interface AppSettingsState {
  storageMode: StorageMode;
  language: AppLanguage;
  defaultCurrency: string;
  uiVersion: UiVersion;

  setStorageMode: (mode: StorageMode) => void;
  setLanguage: (lang: AppLanguage) => void;
  setDefaultCurrency: (currency: string) => void;
  setUiVersion: (version: UiVersion) => void;
}

export const useAppSettingsStore = create<AppSettingsState>()(
  persist(
    (set) => ({
      storageMode: 'local',
      language: 'en',
      defaultCurrency: 'VND',
      uiVersion: 'v2',

      setStorageMode: (mode) => {
        set({ storageMode: mode });
        if (mode === 'hybrid' || mode === 'cloud') {
          try {
            const { useGroupStore } = require('@/store/useGroupStore');
            const groupState = useGroupStore.getState();
            if (groupState.currentGroup?.bills?.some((b: any) => b.isLocal)) {
              useGroupStore.setState({
                currentGroup: {
                  ...groupState.currentGroup,
                  bills: groupState.currentGroup.bills.map((b: any) => ({ ...b, isLocal: false })),
                },
              });
            }
          } catch {}

          import('@/lib/local-db/sync-manager')
            .then(({ syncManager }) => syncManager.syncAllLocalDataToCloud())
            .catch(() => {});
        }
      },
      setLanguage: (lang) => set({ language: lang }),
      setDefaultCurrency: (currency) => set({ defaultCurrency: currency }),
      setUiVersion: (version) => set({ uiVersion: version }),
    }),
    {
      name: 'ledger-app-settings',
      onRehydrateStorage: () => (state) => {
        if (state && (state.storageMode as string) === 'cloud') {
          state.storageMode = 'hybrid';
        }
      },
    }
  )
);
