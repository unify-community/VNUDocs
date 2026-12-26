import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

// Figtree, font mặc định của neutralTheme, thiếu chữ tiếng Việt có dấu.
const beVietnamPro = {
  family: "Be Vietnam Pro",
  fallbacks: "system-ui, sans-serif",
};

const ink = "#0b0b0b";
const white = "#ffffff";

const pastelHues = [
  "blue",
  "cyan",
  "gray",
  "green",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
] as const;

// Chữ và biểu tượng trên nền pastel luôn là đen.
const inkOnPastel = Object.fromEntries(
  pastelHues.flatMap((hue) => [
    [`--color-text-${hue}`, ink],
    [`--color-icon-${hue}`, ink],
  ]),
);

const headingLevels = [1, 2, 3, 4, 5, 6];
const displayTypes = ["display-1", "display-2", "display-3"];
const displayStyle = {
  fontWeight: "var(--font-weight-normal)",
  letterSpacing: "-0.02em",
};
const displayTextStyles = Object.fromEntries(
  displayTypes.map((type) => [`type:${type}`, displayStyle]),
);
// Heading có độ đậm riêng theo level, nên phải ghi rõ cho từng cặp.
const displayHeadingStyles = Object.fromEntries(
  displayTypes.flatMap((type) =>
    headingLevels.map((level) => [
      `type:${type}+level:${level}`,
      displayStyle,
    ]),
  ),
);

// Be Vietnam Pro cần 1.39em để dấu chồng (Ẵ, Ỗ) không chạm chân chữ dòng trên.
const headingLeading = "1.4";

const typeTokens = {
  "--font-size-xs": "0.8125rem",
  "--font-size-sm": "0.875rem",
  "--text-heading-1-leading": headingLeading,
  "--text-heading-2-leading": headingLeading,
  ...Object.fromEntries(
    headingLevels.map((level) => [
      `--text-heading-${level}-weight`,
      "var(--font-weight-medium)",
    ]),
  ),
  ...Object.fromEntries(
    displayTypes.map((type) => [`--text-${type}-leading`, headingLeading]),
  ),
  "--text-large-weight": "var(--font-weight-normal)",
};

// Mặc định ô nhập chỉ đổi màu viền khi focus, khó thấy trên nền xám.
const fieldFocusRing = {
  outline: "2px solid var(--focus-outline-color)",
  outlineOffset: "1px",
};

// Bảng 4 cột phải vừa màn hình 390px mà không cuộn ngang.
const compactCell = { paddingInline: "var(--spacing-2)" };

/** Ứng dụng chỉ có giao diện sáng. */
export const colorModes = ["light"];

export const vnudocsTheme = defineTheme({
  name: "vnudocs",
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: beVietnamPro,
    heading: beVietnamPro,
  },
  tokens: {
    ...inkOnPastel,

    "--color-background-body": "#e0e0e0",
    "--color-background-surface": white,
    "--color-background-card": white,
    "--color-background-popover": white,
    "--color-background-muted": "#f1f1f2",
    "--color-background-inverted": ink,
    "--color-background-blue": "#c3d3fb",
    "--color-background-pink": "#fbc9c0",
    "--color-background-purple": "#dcdef8",
    "--color-background-gray": "#ececee",

    "--color-accent": ink,
    "--color-on-accent": white,
    "--color-on-light": ink,
    "--color-text-primary": ink,
    "--color-text-accent": ink,
    "--color-text-secondary": "#5a5a61",
    "--color-icon-primary": ink,
    "--color-icon-accent": ink,
    "--color-icon-secondary": "#5a5a61",
    "--color-border-control": "#6f6f77",
    "--color-border-emphasized": "#b9b9bf",
    "--color-skeleton": "#d0d0d4",

    // Đậm hơn neutralTheme để đạt 4.5:1 cả khi nằm trực tiếp trên nền xám.
    "--color-text-info": "#0055ad",
    "--color-text-success": "#1f6324",
    "--color-text-warning": "#6b5400",
    "--color-text-error": "#b01e25",
    "--color-on-info-muted": ink,
    "--color-on-success-muted": ink,
    "--color-on-warning-muted": ink,
    "--color-on-error-muted": ink,

    "--focus-outline-color": ink,

    "--radius-inner": "0.25rem",
    "--radius-element": "0.5rem",
    "--radius-container": "0.75rem",
    "--radius-page": "0.75rem",

    "--size-element-sm": "36px",
    "--size-element-md": "40px",
    "--size-element-lg": "48px",

    "--shadow-low": "0 1px 2px #0b0b0b0f",
    "--shadow-med": "0 2px 8px #0b0b0b14",
    "--shadow-high": "0 4px 16px #0b0b0b1a",

    ...typeTokens,
  },
  localTokens: {
    // Chỉ dành cho SoftGradient, không dùng làm nền chữ hay nút.
    "--vnudocs-gradient-sky": "#c3d3fb",
    "--vnudocs-gradient-mist": "#d3e1fb",
    "--vnudocs-gradient-haze": "#f1f0fa",
    "--vnudocs-gradient-peach": "#fbc9c0",
    "--vnudocs-gradient-coral": "#f4b0a6",
    "--vnudocs-gradient-iris": "#9ca3e8",
    "--vnudocs-gradient-plum": "#5a3f5f",
    // UserAvatar chọn lại màu này theo id người dùng.
    "--vnudocs-avatar-fill": "var(--color-background-blue)",
  },
  components: {
    heading: displayHeadingStyles,
    text: displayTextStyles,
    "avatar-fallback": {
      base: {
        backgroundColor: "var(--vnudocs-avatar-fill)",
        color: "var(--color-text-primary)",
      },
    },
    "text-input": { base: { ":focus-within": fieldFocusRing } },
    "text-area": { base: { ":focus-within": fieldFocusRing } },
    "table-cell": { base: compactCell },
    "table-header-cell": { base: compactCell },
    selector: { base: { ":focus-within": fieldFocusRing } },
    button: {
      // Lớp phủ hover mặc định là màu đen, không thấy được trên nút đen.
      "variant:primary": {
        ":hover": {
          backgroundColor:
            "color-mix(in srgb, var(--color-accent) 82%, var(--color-on-accent))",
        },
      },
    },
  },
  adaptations: {
    rules: [
      {
        // Astryx tính lại thang chữ cho máy cảm ứng, nên phải đặt lại ở đây.
        when: { width: { below: "lg" }, pointer: "coarse" },
        value: {
          tokens: typeTokens,
        },
      },
      {
        when: { width: { below: "md" } },
        value: {
          tokens: {
            "--font-size-5xl": "2.25rem",
            "--font-size-4xl": "2rem",
            "--font-size-3xl": "1.75rem",
          },
        },
      },
    ],
  },
});
