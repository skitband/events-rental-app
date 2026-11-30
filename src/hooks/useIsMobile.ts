"use client";

import { Grid } from "antd";

/** True below the `md` breakpoint (768px). Assumes desktop until measured. */
export function useIsMobile() {
  const screens = Grid.useBreakpoint();
  return screens.md === false;
}
