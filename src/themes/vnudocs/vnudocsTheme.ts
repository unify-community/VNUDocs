import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

// Figtree, font mặc định của neutralTheme, thiếu chữ tiếng Việt có dấu.
const beVietnamPro = {
  family: "Be Vietnam Pro",
  fallbacks: "system-ui, sans-serif",
};

export const vnudocsTheme = defineTheme({
  name: "vnudocs",
  extends: neutralTheme,
  typography: {
    body: beVietnamPro,
    heading: beVietnamPro,
  },
});
