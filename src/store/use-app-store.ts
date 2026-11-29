import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Density, LocaleSettings, User } from "@/types/domain";
import { appSettings } from "@/lib/constants";

interface AppState {
  userId: string | null;
  /** The signed-in user as returned by the backend session (http mode only). */
  sessionUser: User | null;
  companyId: string | null;
  branchId: string | null;
  divisionId: string | null;
  density: Density;
  localeSettings: LocaleSettings;
  /** The left rail shows page names next to icons. */
  railPinned: boolean;
  /** Demo sign-in remembers the last role picked on this browser. */
  lastDemoRole: string | null;
  mobileNavOpen: boolean;
  hydrated: boolean;
  /** Http mode: the session cookie has been checked (false until resolved). */
  sessionResolved: boolean;
  signIn: (userId: string) => void;
  startSession: (user: User) => void;
  signOut: () => void;
  setSessionResolved: (resolved: boolean) => void;
  setCompanyId: (companyId: string | null) => void;
  setBranchId: (branchId: string | null) => void;
  setDivisionId: (divisionId: string | null) => void;
  setDensity: (density: Density) => void;
  setLocaleSettings: (settings: LocaleSettings) => void;
  toggleRailPinned: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      userId: null,
      sessionUser: null,
      companyId: null,
      branchId: null,
      divisionId: null,
      density: "comfortable",
      localeSettings: appSettings.locale,
      railPinned: false,
      lastDemoRole: null,
      mobileNavOpen: false,
      hydrated: false,
      sessionResolved: true,
      signIn: (userId) =>
        set({
          userId,
          sessionUser: null,
          companyId: null,
          branchId: null,
          divisionId: null,
        }),
      startSession: (sessionUser) =>
        set({
          userId: sessionUser.id,
          sessionUser,
          companyId: null,
          branchId: null,
          divisionId: null,
        }),
      signOut: () =>
        set({
          userId: null,
          sessionUser: null,
          companyId: null,
          branchId: null,
          divisionId: null,
        }),
      setSessionResolved: (sessionResolved) => set({ sessionResolved }),
      setCompanyId: (companyId) =>
        set({ companyId, branchId: null, divisionId: null }),
      setBranchId: (branchId) => set({ branchId, divisionId: null }),
      setDivisionId: (divisionId) => set({ divisionId }),
      setDensity: (density) => set({ density }),
      setLocaleSettings: (localeSettings) => set({ localeSettings }),
      toggleRailPinned: () =>
        set((state) => ({ railPinned: !state.railPinned })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "tpgroup-erp-demo-state",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        userId: state.userId,
        companyId: state.companyId,
        branchId: state.branchId,
        divisionId: state.divisionId,
        density: state.density,
        localeSettings: state.localeSettings,
        railPinned: state.railPinned,
        lastDemoRole: state.lastDemoRole,
      }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
