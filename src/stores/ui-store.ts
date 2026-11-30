import { create } from "zustand";
import { persist } from "zustand/middleware";

type UiState = {
  siderCollapsed: boolean;
  mobileNavOpen: boolean;
  setSiderCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      siderCollapsed: false,
      mobileNavOpen: false,
      setSiderCollapsed: (siderCollapsed) => set({ siderCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
    }),
    {
      name: "rental-ui",
      partialize: (state) => ({ siderCollapsed: state.siderCollapsed }),
    },
  ),
);
