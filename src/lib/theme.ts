import type { ThemeConfig } from "antd";

/** Discord-inspired light palette with the Blurple accent. */
export const palette = {
  blurple: "#5865F2",
  blurpleHover: "#4752C4",
  blurpleActive: "#3C45A5",
  blurpleTint: "#EEF0FE",
  green: "#23A55A",
  yellow: "#F0B232",
  red: "#DA373C",
  textNormal: "#313338",
  textMuted: "#5C5E66",
  textHeader: "#060607",
  interactive: "#4E5058",
  bgPrimary: "#FFFFFF",
  bgSecondary: "#F2F3F5",
  bgTertiary: "#E3E5E8",
  hover: "#E8E9EC",
  divider: "#E1E2E4",
} as const;

export const theme: ThemeConfig = {
  token: {
    colorPrimary: palette.blurple,
    colorInfo: palette.blurple,
    colorSuccess: palette.green,
    colorWarning: palette.yellow,
    colorError: palette.red,
    colorLink: palette.blurple,
    colorLinkHover: palette.blurpleHover,
    colorLinkActive: palette.blurpleActive,
    colorTextBase: palette.textNormal,
    colorBgLayout: palette.bgSecondary,
    colorBgContainer: palette.bgPrimary,
    colorBorder: "#D4D7DC",
    colorBorderSecondary: palette.divider,
    borderRadius: 8,
    fontFamily:
      "var(--font-sans), 'Noto Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
  components: {
    Layout: {
      bodyBg: palette.bgSecondary,
      headerBg: palette.bgPrimary,
      headerPadding: "0 16px",
      lightSiderBg: palette.bgPrimary,
      lightTriggerBg: palette.bgSecondary,
      lightTriggerColor: palette.interactive,
    },
    Menu: {
      itemBg: "transparent",
      itemColor: palette.interactive,
      itemHoverColor: palette.textHeader,
      itemHoverBg: palette.hover,
      itemSelectedColor: palette.blurple,
      itemSelectedBg: palette.blurpleTint,
      itemActiveBg: palette.blurpleTint,
      itemBorderRadius: 6,
      itemMarginInline: 8,
      activeBarBorderWidth: 0,
    },
    Button: {
      fontWeight: 500,
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
    },
    Card: {
      headerFontSize: 15,
    },
    Table: {
      headerBg: palette.bgSecondary,
      headerColor: palette.textMuted,
      rowHoverBg: "#F7F8F9",
    },
    Segmented: {
      itemSelectedColor: palette.blurple,
    },
  },
};
