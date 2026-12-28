import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

// Figtree, font mặc định của neutralTheme, thiếu chữ tiếng Việt có dấu.
const beVietnamPro = {
  family: "Be Vietnam Pro",
  fallbacks: "system-ui, sans-serif",
};

// next/font đặt biến này trên thẻ html, xem src/app/fonts.ts.
const bricolage = {
  family: "var(--font-bricolage)",
  fallbacks: '"Be Vietnam Pro", system-ui, sans-serif',
};

const ink = "#1c1628";
const inkMuted = "#5a5468";
const white = "#ffffff";
const violet = "#5549c4";
const sky = "#a9c1fa";
const skySoft = "#d3e0fc";
const lilac = "#cfd0f7";
const blush = "#fbd0c7";
const butterSoft = "#ffebc4";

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
  fontWeight: "800",
  letterSpacing: "-0.02em",
};
const displayTextStyles = Object.fromEntries(
  displayTypes.map((type) => [`type:${type}`, displayStyle]),
);
// Heading có độ đậm riêng theo level, nên phải ghi rõ cho từng cặp.
const displayHeadingStyles = Object.fromEntries(
  displayTypes.flatMap((type) =>
    headingLevels.map((level) => [`type:${type}+level:${level}`, displayStyle]),
  ),
);

const headingLeading = "1.3";
const smallLeading = "1.5385";

const typeTokens = {
  "--font-size-xs": "0.8125rem",
  "--font-size-sm": "0.875rem",
  "--text-heading-1-leading": headingLeading,
  "--text-heading-2-leading": headingLeading,
  "--text-heading-5-leading": smallLeading,
  "--text-heading-6-leading": "1.4545",
  "--text-supporting-leading": smallLeading,
  ...Object.fromEntries(
    headingLevels.map((level) => [
      `--text-heading-${level}-weight`,
      "var(--font-weight-bold)",
    ]),
  ),
  "--text-display-1-size": "clamp(2rem, 4.4vw, 3.75rem)",
  "--text-display-1-leading": "1.18",
  "--text-display-2-size": "clamp(1.75rem, 3vw, 2.625rem)",
  "--text-display-2-leading": "1.2",
  "--text-display-3-size": "clamp(1.375rem, 2vw, 1.75rem)",
  "--text-display-3-leading": "1.25",
  "--text-large-size": "1.125rem",
  "--text-large-leading": "1.6",
  "--text-large-weight": "var(--font-weight-normal)",
};

// Mặc định ô nhập chỉ đổi màu viền khi focus, khó thấy.
const fieldFocusRing = {
  outline: "2px solid var(--focus-outline-color)",
  outlineOffset: "1px",
};

// Bảng 4 cột phải vừa màn hình 390px mà không cuộn ngang.
const compactCell = { paddingInline: "var(--spacing-2)" };

// Nền của nút phụ, rãnh chọn: trong suốt nên đặt trên thẻ hay gradient đều hợp.
const quietFill = "color-mix(in srgb, var(--vnudocs-violet) 13%, transparent)";

const mix = (color: string, amount: number) =>
  `color-mix(in srgb, var(${color}) ${amount}%, transparent)`;

// Nút có khối: sáng dần lên phía trên, một nét sáng ở mép trên và bóng cùng tông
// màu nút. Bóng đậm và xa hơn khi rê chuột.
const raised = (tint: string) => ({
  backgroundImage: `linear-gradient(${mix("--color-on-accent", 20)}, transparent 70%)`,
  boxShadow: `inset 0 1px 0 ${mix("--color-on-accent", 28)}, 0 1px 2px ${mix("--vnudocs-shadow-tint", 24)}, 0 8px 16px -8px ${mix(tint, 60)}`,
});
const raisedHover = (tint: string) => ({
  backgroundImage: `linear-gradient(${mix("--color-on-accent", 26)}, transparent 80%)`,
  boxShadow: `inset 0 1px 0 ${mix("--color-on-accent", 36)}, 0 2px 4px ${mix("--vnudocs-shadow-tint", 20)}, 0 16px 26px -10px ${mix(tint, 70)}`,
});
// Nút phụ là miếng kính tím nhạt có viền sáng.
const glassRing = `inset 0 0 0 1px ${mix("--color-background-card", 60)}`;

/** Ứng dụng chỉ có giao diện sáng. */
export const colorModes = ["light"];

export const vnudocsTheme = defineTheme({
  name: "vnudocs",
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: beVietnamPro,
    heading: bricolage,
  },
  tokens: {
    ...inkOnPastel,

    "--color-background-body": "#f5f4fb",
    "--color-background-surface": white,
    "--color-background-card": white,
    "--color-background-popover": white,
    "--color-background-muted": "#ebe9f6",
    "--color-background-inverted": ink,
    "--color-background-blue": skySoft,
    "--color-background-pink": blush,
    "--color-background-purple": lilac,
    "--color-background-yellow": butterSoft,
    "--color-background-gray": "#e0def2",

    "--color-accent": ink,
    "--color-on-accent": white,
    "--color-on-light": ink,
    "--color-text-primary": ink,
    "--color-text-accent": ink,
    "--color-text-secondary": inkMuted,
    "--color-icon-primary": ink,
    "--color-icon-accent": ink,
    "--color-icon-secondary": inkMuted,
    "--color-border-control": "#777089",
    "--color-border-emphasized": "#bdb8d2",
    "--color-skeleton": "#dcd9ec",

    // Đậm hơn neutralTheme để đạt 4.5:1 cả khi nằm trực tiếp trên nền trang.
    "--color-text-info": "#0055ad",
    "--color-text-success": "#1f6324",
    "--color-text-warning": "#6b5400",
    "--color-text-error": "#b01e25",
    "--color-on-info-muted": ink,
    "--color-on-success-muted": ink,
    "--color-on-warning-muted": ink,
    "--color-on-error-muted": ink,

    // Việc không hoàn tác được. Chữ trắng trên nền này đạt hơn 6:1.
    "--color-error": "#a8323f",
    "--color-on-error": white,

    "--focus-outline-color": ink,

    "--radius-inner": "0.5rem",
    "--radius-element": "0.75rem",
    "--radius-container": "1.25rem",
    "--radius-page": "1.25rem",

    "--size-element-sm": "36px",
    "--size-element-md": "40px",
    "--size-element-lg": "48px",

    "--shadow-low": "0 1px 2px #2d1e6e14",
    "--shadow-med": "0 14px 34px -12px #2d1e6e59",
    "--shadow-high": "0 26px 44px -18px #2d1e6e73",

    ...typeTokens,
  },
  localTokens: {
    // Bảng màu minh họa: hình SVG, gáy sách, bục, nền từng phần của trang chủ.
    "--vnudocs-violet": violet,
    "--vnudocs-violet-soft": "#665cbd",
    "--vnudocs-violet-deep": "#3d33a0",
    "--vnudocs-plum": "#3a2d5c",
    "--vnudocs-plum-light": "#43356b",
    "--vnudocs-plum-dark": "#211838",
    "--vnudocs-plum-edge": "#46397a",
    // Phần lông sáng của mèo.
    "--vnudocs-plum-fur": "#574783",
    "--vnudocs-heather": "#7d6fb0",
    "--vnudocs-screen": "#1a1230",
    "--vnudocs-iris": "#9397ee",
    "--vnudocs-iris-soft": "#b3b6f6",
    "--vnudocs-lilac": lilac,
    "--vnudocs-lilac-deep": "#a6a8e6",
    "--vnudocs-sky": sky,
    "--vnudocs-sky-bright": "#a2bdfa",
    "--vnudocs-sky-mid": "#bccefb",
    "--vnudocs-sky-soft": skySoft,
    "--vnudocs-sky-deep": "#7d98dc",
    "--vnudocs-sky-floor": "#7088cf",
    "--vnudocs-coral": "#f8b0a3",
    "--vnudocs-coral-mid": "#fac3b8",
    "--vnudocs-coral-deep": "#ec9384",
    // Trang bên phải của logo.
    "--vnudocs-logo-coral": "#f28f80",
    "--vnudocs-blush": blush,
    "--vnudocs-blush-light": "#fde6e0",
    "--vnudocs-blush-deep": "#fbd2c9",
    "--vnudocs-blood": "#7d1f2c",
    "--vnudocs-wine": "#a65f72",
    "--vnudocs-mulberry": "#8f5068",
    "--vnudocs-mulberry-deep": "#6d394e",
    "--vnudocs-rose": "#b9788c",
    "--vnudocs-butter": "#ffdf9e",
    "--vnudocs-butter-soft": butterSoft,
    "--vnudocs-butter-pale": "#fff3d6",
    "--vnudocs-butter-deep": "#e6bb68",
    "--vnudocs-wood": "#d9ae74",
    "--vnudocs-wood-edge": "#d1a24c",
    "--vnudocs-mint": "#cdebdc",
    "--vnudocs-leaf": "#3f8f6b",
    "--vnudocs-leaf-light": "#56ad84",
    "--vnudocs-leaf-dark": "#2f7356",
    "--vnudocs-shelf-light": "#a29bdc",
    "--vnudocs-shelf-dark": "#776cb9",
    "--vnudocs-metal-light": "#cfcbea",
    "--vnudocs-metal-dark": "#9a94c4",
    // Viền đứt của ô kéo tệp.
    "--vnudocs-rope": "#8d87d8",
    "--vnudocs-haze": "#f7f6ff",
    // Quầng màu của nền chung. Chữ phụ trên từng màu đạt ít nhất 4.5:1.
    "--vnudocs-aurora-ice": "#eaf3ff",
    "--vnudocs-aurora-cream": "#fdf7fb",
    "--vnudocs-aurora-sky": "#bcd6ff",
    "--vnudocs-aurora-iris": "#cfc9ff",
    "--vnudocs-aurora-rose": "#fbd6e6",
    "--vnudocs-aurora-peach": "#ffe7dc",
    "--vnudocs-aurora-lavender": "#dcdaff",
    "--vnudocs-mist": "#e9e7ff",
    "--vnudocs-mist-deep": "#d5d2ea",
    "--vnudocs-shadow-tint": "#2d1e6e",
    "--vnudocs-shadow-warm": "#78281e",
    // UserAvatar chọn lại màu này theo id người dùng.
    "--vnudocs-avatar-fill": "var(--color-background-blue)",
  },
  components: {
    heading: displayHeadingStyles,
    text: displayTextStyles,
    "avatar-fallback": {
      base: {
        backgroundColor: "var(--vnudocs-avatar-fill)",
        color: "var(--color-on-light)",
        fontFamily: "var(--font-family-heading)",
        fontWeight: "var(--font-weight-bold)",
      },
    },
    "field-label": {
      base: {
        color: "var(--color-text-primary)",
        fontWeight: "var(--font-weight-semibold)",
      },
    },
    "text-input": { base: { ":focus-within": fieldFocusRing } },
    "text-area": { base: { ":focus-within": fieldFocusRing } },
    "file-input": { base: { ":focus-within": fieldFocusRing } },
    "table-cell": { base: compactCell },
    "table-header-cell": { base: compactCell },
    selector: {
      base: { ":focus-within": fieldFocusRing },
      // Bộ lọc đặt cạnh nhau trên danh sách: viên thuốc, không viền.
      "variant:secondary": {
        paddingInline: "1.125rem",
        borderRadius: "var(--radius-full)",
        backgroundColor: quietFill,
      },
    },
    "segmented-control": {
      base: {
        borderRadius: "var(--radius-full)",
        padding: "0.25rem",
        backgroundColor: quietFill,
      },
    },
    "segmented-control-item": {
      base: {
        minHeight: "2.75rem",
        paddingInline: "max(0.8125rem, 1.25vw)",
        color: "var(--color-text-primary)",
        borderRadius: "var(--radius-full)",
        fontSize: "1rem",
        fontWeight: "var(--font-weight-semibold)",
      },
      selected: {
        backgroundColor: "var(--color-background-card)",
        color: "var(--color-text-primary)",
        boxShadow:
          "0 3px 10px -2px color-mix(in srgb, var(--vnudocs-shadow-tint) 28%, transparent)",
      },
    },
    button: {
      base: { borderRadius: "var(--radius-full)" },
      "variant:secondary": {
        backgroundColor: quietFill,
        backgroundImage: `linear-gradient(${mix("--color-background-card", 55)}, ${mix("--color-background-card", 10)})`,
        boxShadow: `${glassRing}, 0 1px 2px ${mix("--vnudocs-shadow-tint", 10)}`,
        ":hover": {
          backgroundImage: `linear-gradient(${mix("--color-background-card", 85)}, ${mix("--color-background-card", 40)})`,
          boxShadow: `${glassRing}, 0 12px 22px -12px ${mix("--vnudocs-shadow-tint", 45)}`,
        },
      },
      // Nút tím: chỉ cho tìm kiếm.
      "variant:search": {
        backgroundColor: "var(--vnudocs-violet)",
        color: "var(--color-on-accent)",
        ...raised("--vnudocs-violet"),
        ":hover": {
          backgroundColor:
            "color-mix(in srgb, var(--vnudocs-violet) 88%, var(--color-accent))",
          ...raisedHover("--vnudocs-violet"),
        },
      },
      // Làm ngay một việc không hoàn tác được, chỉ có trong cửa sổ xác nhận.
      "variant:destructive": {
        backgroundColor: "var(--color-error)",
        color: "var(--color-on-error)",
        ...raised("--color-error"),
      },
      // Mở cửa sổ xác nhận của một việc như vậy.
      "variant:caution": {
        backgroundColor: "var(--vnudocs-blush)",
        color: "var(--vnudocs-blood)",
      },
      // Lớp phủ hover mặc định là màu đen, không thấy được trên nút đen.
      "variant:primary": {
        ...raised("--vnudocs-shadow-tint"),
        ":hover": {
          backgroundColor:
            "color-mix(in srgb, var(--color-accent) 88%, var(--vnudocs-iris))",
          ...raisedHover("--vnudocs-shadow-tint"),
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
    ],
  },
});
