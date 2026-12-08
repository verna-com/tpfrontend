import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  Density,
  LocaleSettings,
  Organization,
  User,
} from "@/types/domain";
import { appSettings } from "@/lib/constants";

interface AppState {
  userId: string | null;
  /** The signed-in user as returned by the backend session (http mode only). */
  sessionUser: User | null;
  /** Companies, branches and divisions from GET /v1/me (http mode only). */
  organization: Organization | null;
  companyId: string | null;
  branchId: string | null;
  divisionId: string | null;
  density: Density;
  localeSettings: LocaleSettings;
  /** Profile photos uploaded in this browser, keyed by user id. */
  profileImages: Record<string, string>;
  /** The sidebar shows section and page names next to icons. */
  railPinned: boolean;
  /** Sidebar sections the user has opened; the active section opens itself. */
  expandedSections: string[];
  /** Demo sign-in remembers the last role picked on this browser. */
  lastDemoRole: string | null;
  mobileNavOpen: boolean;
  /** The product create/edit form, shown as a dialog over the current page. */
  productFormOpen: boolean;
  /** null creates a product; an id edits that product. */
  productFormProductId: string | null;
  hydrated: boolean;
  /** Bumped when a role's grants change, so menus re-read the permission set. */
  permissionsVersion: number;
  /** Http mode: the session cookie has been checked (false until resolved). */
  sessionResolved: boolean;
  signIn: (userId: string) => void;
  startSession: (user: User) => void;
  signOut: () => void;
  setSessionResolved: (resolved: boolean) => void;
  setOrganization: (organization: Organization | null) => void;
  setCompanyId: (companyId: string | null) => void;
  setBranchId: (branchId: string | null) => void;
  setDivisionId: (divisionId: string | null) => void;
  setDensity: (density: Density) => void;
  setLocaleSettings: (settings: LocaleSettings) => void;
  setProfileImage: (userId: string, image: string | null) => void;
  toggleRailPinned: () => void;
  toggleSectionExpanded: (sectionId: string) => void;
  expandSection: (sectionId: string) => void;
  setMobileNavOpen: (open: boolean) => void;
  openProductForm: (productId?: string | null) => void;
  closeProductForm: () => void;
  setHydrated: (hydrated: boolean) => void;
  bumpPermissions: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      userId: null,
      sessionUser: null,
      organization: null,
      companyId: null,
      branchId: null,
      divisionId: null,
      density: "comfortable",
      localeSettings: appSettings.locale,
      profileImages: {},
      railPinned: true,
      expandedSections: ["home"],
      lastDemoRole: null,
      mobileNavOpen: false,
      productFormOpen: false,
      productFormProductId: null,
      hydrated: false,
      permissionsVersion: 0,
      sessionResolved: true,
      signIn: (userId) =>
        set({
          userId,
          sessionUser: null,
          organization: null,
          companyId: null,
          branchId: null,
          divisionId: null,
          productFormOpen: false,
          productFormProductId: null,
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
          organization: null,
          companyId: null,
          branchId: null,
          divisionId: null,
          productFormOpen: false,
          productFormProductId: null,
        }),
      setSessionResolved: (sessionResolved) => set({ sessionResolved }),
      setOrganization: (organization) => set({ organization }),
      setCompanyId: (companyId) =>
        set({ companyId, branchId: null, divisionId: null }),
      setBranchId: (branchId) => set({ branchId, divisionId: null }),
      setDivisionId: (divisionId) => set({ divisionId }),
      setDensity: (density) => set({ density }),
      setLocaleSettings: (localeSettings) => set({ localeSettings }),
      setProfileImage: (userId, image) =>
        set((state) => {
          const profileImages = { ...state.profileImages };
          if (image) profileImages[userId] = image;
          else delete profileImages[userId];
          return { profileImages };
        }),
      toggleRailPinned: () =>
        set((state) => ({ railPinned: !state.railPinned })),
      toggleSectionExpanded: (sectionId) =>
        set((state) => ({
          expandedSections: state.expandedSections.includes(sectionId)
            ? state.expandedSections.filter((id) => id !== sectionId)
            : [...state.expandedSections, sectionId],
        })),
      expandSection: (sectionId) =>
        set((state) =>
          state.expandedSections.includes(sectionId)
            ? {}
            : { expandedSections: [...state.expandedSections, sectionId] },
        ),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      openProductForm: (productId = null) =>
        set({ productFormOpen: true, productFormProductId: productId }),
      closeProductForm: () =>
        set({ productFormOpen: false, productFormProductId: null }),
      setHydrated: (hydrated) => set({ hydrated }),
      bumpPermissions: () =>
        set((state) => ({ permissionsVersion: state.permissionsVersion + 1 })),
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
        profileImages: state.profileImages,
        railPinned: state.railPinned,
        expandedSections: state.expandedSections,
        lastDemoRole: state.lastDemoRole,
      }),
      version: 1,
      // The sidebar now holds sections and pages, so open it once for demo
      // users whose stored preference was the old icon-only rail.
      migrate: (persistedState) => {
        const persisted = (persistedState ?? {}) as Partial<AppState>;
        return {
          ...persisted,
          railPinned: true,
          expandedSections: persisted.expandedSections ?? ["home"],
        } as AppState;
      },
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
