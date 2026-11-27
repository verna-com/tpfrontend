import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Density, LocaleSettings } from "@/types/domain";
import type { Product as ProductMasterProduct } from "@/types/product-master";
import { appSettings } from "@/lib/constants";

interface AppState {
  userId: string | null;
  companyId: string | null;
  branchId: string | null;
  divisionId: string | null;
  density: Density;
  localeSettings: LocaleSettings;
  productDrafts: Record<string, Partial<ProductMasterProduct>>;
  /** The left rail shows page names next to icons. */
  railPinned: boolean;
  /** Demo sign-in remembers the last role picked on this browser. */
  lastDemoRole: string | null;
  mobileNavOpen: boolean;
  hydrated: boolean;
  signIn: (userId: string) => void;
  signOut: () => void;
  setCompanyId: (companyId: string | null) => void;
  setBranchId: (branchId: string | null) => void;
  setDivisionId: (divisionId: string | null) => void;
  setDensity: (density: Density) => void;
  setLocaleSettings: (settings: LocaleSettings) => void;
  setProductDraft: (key: string, draft: Partial<ProductMasterProduct>) => void;
  clearProductDraft: (key: string) => void;
  toggleRailPinned: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      userId: null,
      companyId: null,
      branchId: null,
      divisionId: null,
      density: "comfortable",
      localeSettings: appSettings.locale,
      productDrafts: {},
      railPinned: false,
      lastDemoRole: null,
      mobileNavOpen: false,
      hydrated: false,
      signIn: (userId) =>
        set({
          userId,
          companyId: null,
          branchId: null,
          divisionId: null,
        }),
      signOut: () =>
        set({
          userId: null,
          companyId: null,
          branchId: null,
          divisionId: null,
        }),
      setCompanyId: (companyId) =>
        set({ companyId, branchId: null, divisionId: null }),
      setBranchId: (branchId) => set({ branchId, divisionId: null }),
      setDivisionId: (divisionId) => set({ divisionId }),
      setDensity: (density) => set({ density }),
      setLocaleSettings: (localeSettings) => set({ localeSettings }),
      setProductDraft: (key, draft) =>
        set((state) => ({
          productDrafts: {
            ...state.productDrafts,
            [key]: { ...state.productDrafts[key], ...draft },
          },
        })),
      clearProductDraft: (key) =>
        set((state) => {
          const productDrafts = { ...state.productDrafts };
          delete productDrafts[key];
          return { productDrafts };
        }),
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
        productDrafts: state.productDrafts,
        railPinned: state.railPinned,
        lastDemoRole: state.lastDemoRole,
      }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
