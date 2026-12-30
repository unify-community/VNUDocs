/** @jsxRuntime automatic */
import type { ReactNode, SVGProps } from "react";

/**
 * Bộ biểu tượng riêng của VNUDocs, vẽ trên lưới 24 theo lối nét đôi: nét chính
 * rõ, nét phụ nhạt, góc bo rộng. Màu và cỡ lấy từ chỗ đặt.
 */
interface Drawing {
  main?: string;
  /** Nét phụ, bỏ đi thì vẫn phải nhận ra hình. */
  soft?: string;
  /** Tâm các chấm tròn. */
  dots?: readonly (readonly [number, number])[];
  isFilled?: boolean;
}

const createIcon = ({ main, soft, dots = [], isFilled = false }: Drawing) =>
  function VnuIcon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="100%"
        height="100%"
        fill={isFilled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...props}
      >
        {soft !== undefined && <path d={soft} opacity={0.5} />}
        {main !== undefined && <path d={main} />}
        {dots.map(([x, y]) => (
          <circle
            key={`${x} ${y}`}
            cx={x}
            cy={y}
            r={1.25}
            fill="currentColor"
            stroke="none"
          />
        ))}
      </svg>
    );
  };

const circle = "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z";
const page =
  "M8.5 3h4.8c.7 0 1.4.3 1.9.8l3 3c.5.5.8 1.2.8 1.9V17a4 4 0 0 1-4 4H8.5a3.5 3.5 0 0 1-3.5-3.5v-11A3.5 3.5 0 0 1 8.5 3Z";
const pageFold = "M13.5 3.2V6a2.5 2.5 0 0 0 2.5 2.5h2.8";
const bookmark =
  "M8 3.5h8A3 3 0 0 1 19 6.5v12.2c0 1.2-1.3 1.9-2.3 1.3L12 17.2 7.3 20c-1 .6-2.3-.1-2.3-1.3V6.5a3 3 0 0 1 3-3Z";

const Close = createIcon({ main: "M6.5 6.5l11 11M17.5 6.5l-11 11" });
const ChevronDown = createIcon({
  main: "M6 9.5l4.9 4.7a1.6 1.6 0 0 0 2.2 0L18 9.5",
});
const ChevronLeft = createIcon({
  main: "M14.5 6 9.8 10.9a1.6 1.6 0 0 0 0 2.2l4.7 4.9",
});
const ChevronRight = createIcon({
  main: "M9.5 6l4.7 4.9a1.6 1.6 0 0 1 0 2.2L9.5 18",
});
const ChevronsLeft = createIcon({
  main: "M12.5 6.5 8 11a1.4 1.4 0 0 0 0 2l4.5 4.5",
  soft: "M18.5 6.5 14 11a1.4 1.4 0 0 0 0 2l4.5 4.5",
});
const ChevronsRight = createIcon({
  main: "M11.5 6.5 16 11a1.4 1.4 0 0 1 0 2l-4.5 4.5",
  soft: "M5.5 6.5 10 11a1.4 1.4 0 0 1 0 2l-4.5 4.5",
});
const Check = createIcon({
  main: "M5 12.8l3.7 3.6a1.5 1.5 0 0 0 2.1 0L19 8",
});
const CheckDouble = createIcon({
  main: "M2.5 13l3.2 3.1a1.3 1.3 0 0 0 1.8 0L15 8.5",
  soft: "M12.3 16.2a1.3 1.3 0 0 0 1.7-.1l7.5-7.6",
});
const Success = createIcon({ main: `${circle}M8.3 12.4l2.5 2.4 5-5` });
const ErrorMark = createIcon({
  main: `${circle}M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6`,
});
const Warning = createIcon({
  main: "M10.2 4.3 3 16.9A2.1 2.1 0 0 0 4.8 20h14.4a2.1 2.1 0 0 0 1.8-3.1L13.8 4.3a2.1 2.1 0 0 0-3.6 0ZM12 9v4.2",
  dots: [[12, 16.5]],
});
const Info = createIcon({ main: `${circle}M12 11.5v4.8`, dots: [[12, 8]] });
const Calendar = createIcon({
  main: "M7.5 5h9A4.5 4.5 0 0 1 21 9.5v7a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-7A4.5 4.5 0 0 1 7.5 5ZM8 3v3.5M16 3v3.5",
  soft: "M3.5 10.2h17",
  dots: [
    [8, 14],
    [12, 14],
    [16, 14],
  ],
});
export const ClockIcon = createIcon({
  main: `${circle}M12 7.5v4.1c0 .5.2.9.6 1.2l2.4 1.7`,
});
const ExternalLink = createIcon({
  main: "M13 11 20 4M15 4h4a1 1 0 0 1 1 1v4",
  soft: "M20 13.5v2a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-7A4.5 4.5 0 0 1 8.5 4h2",
});
export const MenuIcon = createIcon({
  main: "M4.5 7h15M4.5 17h15",
  soft: "M4.5 12h15",
});
const More = createIcon({
  dots: [
    [5.5, 12],
    [12, 12],
    [18.5, 12],
  ],
});
const Search = createIcon({
  main: "M11 3.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15ZM16.5 16.5l4 4",
  soft: "M11 7.2a3.8 3.8 0 0 1 3.8 3.8",
});
export const UploadIcon = createIcon({
  main: "M12 15V4.7M8 8.2l3.2-3.4a1.1 1.1 0 0 1 1.6 0L16 8.2",
  soft: "M3.5 14.5v1a5 5 0 0 0 5 5h7a5 5 0 0 0 5-5v-1",
});
export const DownloadIcon = createIcon({
  main: "M12 4v10.3M8 10.8l3.2 3.4a1.1 1.1 0 0 0 1.6 0l3.2-3.4",
  soft: "M3.5 14.5v1a5 5 0 0 0 5 5h7a5 5 0 0 0 5-5v-1",
});
const ArrowUp = createIcon({
  main: "M12 19.5V5M6 11l4.9-5.5a1.5 1.5 0 0 1 2.2 0L18 11",
});
const ArrowDown = createIcon({
  main: "M12 4.5V19M6 13l4.9 5.5a1.5 1.5 0 0 0 2.2 0L18 13",
});
const ArrowsUpDown = createIcon({
  main: "M8 19V5.5M4.5 9 8 5l3.5 4",
  soft: "M16 5v13.5M12.5 15l3.5 4 3.5-4",
});
const Funnel = createIcon({
  main: "M5 4h14a1.5 1.5 0 0 1 1.5 1.5v1c0 .7-.3 1.3-.8 1.8l-4.5 4.2a2.5 2.5 0 0 0-.8 1.9v3.1c0 .6-.3 1.1-.8 1.4l-2.2 1.4a1.2 1.2 0 0 1-1.9-1v-4.9c0-.7-.3-1.4-.8-1.9L4.3 8.3c-.5-.5-.8-1.1-.8-1.8v-1A1.5 1.5 0 0 1 5 4Z",
});
const EyeSlash = createIcon({
  main: "M10 5.3a9 9 0 0 1 2-.2c5.2 0 8.5 4.1 9.4 6a2 2 0 0 1 0 1.8 13 13 0 0 1-2.2 3M6.3 6.9a13 13 0 0 0-3.7 4.2 2 2 0 0 0 0 1.8c.9 1.9 4.2 6 9.4 6a9.4 9.4 0 0 0 4.4-1.1M4 3.5l16 17",
  soft: "M9.9 10a3 3 0 0 0 4.2 4.2",
});
const Columns = createIcon({
  main: "M7.5 4h9A4.5 4.5 0 0 1 21 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 15.5v-7A4.5 4.5 0 0 1 7.5 4Z",
  soft: "M9 4.5v15M15 4.5v15",
});
const Copy = createIcon({
  main: "M12 8h4.5A4.5 4.5 0 0 1 21 12.5v4a4.5 4.5 0 0 1-4.5 4.5H12a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4Z",
  soft: "M4.5 15A3.5 3.5 0 0 1 3 12.1V7a4 4 0 0 1 4-4h5.1A3.5 3.5 0 0 1 15 4.5",
});
const Wrench = createIcon({
  main: "M20.3 7.2a4.8 4.8 0 0 1-6.6 5.8l-6.1 6.1a1.9 1.9 0 0 1-2.7-2.7L11 10.3a4.8 4.8 0 0 1 5.8-6.6l-2.6 2.7.6 2.8 2.8.6Z",
});
const Stop = createIcon({
  main: "M9 5h6a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z",
});
const Microphone = createIcon({
  main: "M12 3a3.5 3.5 0 0 1 3.5 3.5v5a3.5 3.5 0 0 1-7 0v-5A3.5 3.5 0 0 1 12 3Z",
  soft: "M5 11.5a7 7 0 0 0 14 0M12 18.5V21",
});
const Drag = createIcon({
  dots: [
    [9, 6],
    [15, 6],
    [9, 12],
    [15, 12],
    [9, 18],
    [15, 18],
  ],
});

export const MinusIcon = createIcon({ main: "M5.5 12h13" });
export const PlusIcon = createIcon({ main: "M5.5 12h13M12 5.5v13" });
export const BookmarkIcon = createIcon({
  main: bookmark,
  soft: "M9 8h6",
});
export const BookmarkFilledIcon = createIcon({
  main: bookmark,
  isFilled: true,
});
export const ChartIcon = createIcon({
  main: "M6.5 16.5v-4M12 16.5V5M17.5 16.5V9",
  soft: "M3.5 20.5h17",
});
export const ReviewIcon = createIcon({
  main: `${page}M9 14.3l2.2 2.2 4-4.2`,
  soft: pageFold,
});
export const RequestIcon = createIcon({
  main: `${page}M12 11.7v5.2M9.4 14.3h5.2`,
  soft: pageFold,
});
export const ShieldIcon = createIcon({
  main: "M12 3c2 1.5 4.3 2.3 6.5 2.5.8.1 1.5.8 1.5 1.6V11c0 5-3.5 8.3-7.4 9.8-.4.1-.8.1-1.2 0C7.5 19.3 4 16 4 11V7.1c0-.8.7-1.5 1.5-1.6C7.7 5.3 10 4.5 12 3Z",
  soft: "M8.8 12l2.3 2.3 4.2-4.4",
});
export const FlagIcon = createIcon({
  main: "M5.5 21V4M5.5 5c2-1.3 4.2-1.3 6.5-.2s4.2 1.1 5.8.3c.6-.3 1.2.1 1.2.7v7.3c0 .5-.3.9-.7 1.1-1.9.9-4 .8-6.3-.2s-4.5-1-6.5.2",
});
export const UsersIcon = createIcon({
  main: "M9 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM9 14c3.6 0 6 1.6 6 3.5s-2.4 3-6 3-6-1.1-6-3S5.4 14 9 14Z",
  soft: "M15.5 4.3a3.5 3.5 0 0 1 0 6.4M17.8 14.3c1.9.5 3.2 1.6 3.2 3 0 1.2-1 2-2.6 2.5",
});
export const UserIcon = createIcon({
  main: "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z",
  soft: "M12 14c4 0 7 1.7 7 3.8S16 21 12 21s-7-1.1-7-3.2S8 14 12 14Z",
});
export const LetterIcon = createIcon({
  main: "M7 4.5h10A4.5 4.5 0 0 1 21.5 9v6a4.5 4.5 0 0 1-4.5 4.5H7A4.5 4.5 0 0 1 2.5 15V9A4.5 4.5 0 0 1 7 4.5Z",
  soft: "M6.5 9l3.6 2.8a3 3 0 0 0 3.8 0L17.5 9",
});
export const MegaphoneIcon = createIcon({
  main: "M3.5 10.5a2 2 0 0 1 2-2h3.3c.9 0 1.8-.2 2.6-.6l5.2-2.6a1.3 1.3 0 0 1 1.9 1.2v10a1.3 1.3 0 0 1-1.9 1.2l-5.2-2.6a5.8 5.8 0 0 0-2.6-.6H5.5a2 2 0 0 1-2-2Z",
  soft: "M8 14.7v3.5a1.8 1.8 0 0 0 3.6 0v-2.6M21.2 10v3",
});
export const BookIcon = createIcon({
  main: "M12 6.5C10 4.8 7.2 4.2 4.5 4.3A1.5 1.5 0 0 0 3 5.8v10.7c0 .9.7 1.5 1.5 1.5 2.7 0 5.5.5 7.5 2 2-1.5 4.8-2 7.5-2 .8 0 1.5-.6 1.5-1.5V5.8a1.5 1.5 0 0 0-1.5-1.5c-2.7-.1-5.5.5-7.5 2.2Z",
  soft: "M12 6.5V20",
});
export const FolderIcon = createIcon({
  main: "M3 8a4 4 0 0 1 4-4h2.3c.9 0 1.7.4 2.2 1l.7.8c.5.6 1.2.9 2 .9H17a4 4 0 0 1 4 4V16a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z",
  soft: "M13.5 11.2h4",
});
export const SettingsIcon = createIcon({
  main: "M8 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM11 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z",
  soft: "M3.5 7H8M13 7h7.5M3.5 17H11M16 17h4.5",
});
export const LogoutIcon = createIcon({
  main: "M16 8.5l3 2.9a.9.9 0 0 1 0 1.2l-3 2.9M19 12H9.5",
  soft: "M13 4.7A4 4 0 0 0 10.5 4h-2A4.5 4.5 0 0 0 4 8.5v7A4.5 4.5 0 0 0 8.5 20h2a4 4 0 0 0 2.5-.7",
});
export const TrophyIcon = createIcon({
  main: "M8 3.5h8a1 1 0 0 1 1 1v5a5 5 0 0 1-10 0v-5a1 1 0 0 1 1-1ZM12 14.5v3M8.5 20.5h7",
  soft: "M7 6H4.5a1 1 0 0 0-1 1c0 2.4 1.5 4 3.7 4.3M17 6h2.5a1 1 0 0 1 1 1c0 2.4-1.5 4-3.7 4.3",
});
export const NewIcon = createIcon({
  main: `${page}M9 13h6M9 16.5h3.5`,
  soft: pageFold,
});
export const LampIcon = createIcon({
  main: "M12 3a6.5 6.5 0 0 1 4 11.6c-.7.6-1 1.3-1 2.1H9c0-.8-.3-1.5-1-2.1A6.5 6.5 0 0 1 12 3Z",
  soft: "M9.5 20.3h5",
});
export const BugIcon = createIcon({
  main: "M12 8a5 5 0 0 1 5 5v2a5 5 0 0 1-10 0v-2a5 5 0 0 1 5-5ZM9 8.4a3 3 0 0 1 6 0",
  soft: "M12 12.5V20M3.5 13.5H7M17 13.5h3.5M5 7.5 7.3 10M19 7.5 16.7 10M5 20l2.5-2.3M19 20l-2.5-2.3",
});
export const ChatIcon = createIcon({
  main: "M12 3.5c5 0 8.5 3.2 8.5 7.7s-3.5 7.7-8.5 7.7c-.9 0-1.7-.1-2.5-.3l-3.7 1.8c-.6.3-1.3-.2-1.2-.9l.3-2.6a7.2 7.2 0 0 1-1.4-5.7C3.5 6.7 7 3.5 12 3.5Z",
  soft: "M8.5 9.7h7M8.5 13h4",
});
export const RefreshIcon = createIcon({
  main: "M19.7 10.5A8 8 0 0 0 5.5 7.3M4.3 13.5a8 8 0 0 0 14.2 3.2",
  soft: "M5 3.5v4h4M19 20.5v-4h-4",
});
export const ImageIcon = createIcon({
  main: "M7.5 4h9A4.5 4.5 0 0 1 21 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 15.5v-7A4.5 4.5 0 0 1 7.5 4ZM3.5 16l3.6-3.3a2 2 0 0 1 2.7 0l4.7 4.5",
  soft: "M13 15.7l1.6-1.5a2 2 0 0 1 2.7 0l3 2.7",
  dots: [[15.5, 8.7]],
});
export const TrashIcon = createIcon({
  main: "M5.5 7.5l.8 9.8a3.5 3.5 0 0 0 3.5 3.2h4.4a3.5 3.5 0 0 0 3.5-3.2l.8-9.8M3.5 6.5h17",
  soft: "M8.5 6.5l.7-1.8a2 2 0 0 1 1.8-1.2h2a2 2 0 0 1 1.8 1.2l.7 1.8M10 11v5M14 11v5",
});

/** Hình cho mọi tên có sẵn của Astryx, gắn vào theme. */
export const vnudocsIcons = {
  close: <Close />,
  chevronDown: <ChevronDown />,
  chevronLeft: <ChevronLeft />,
  chevronRight: <ChevronRight />,
  chevronsLeft: <ChevronsLeft />,
  chevronsRight: <ChevronsRight />,
  check: <Check />,
  checkDouble: <CheckDouble />,
  success: <Success />,
  error: <ErrorMark />,
  warning: <Warning />,
  info: <Info />,
  calendar: <Calendar />,
  clock: <ClockIcon />,
  externalLink: <ExternalLink />,
  menu: <MenuIcon />,
  moreHorizontal: <More />,
  search: <Search />,
  upload: <UploadIcon />,
  arrowUp: <ArrowUp />,
  arrowDown: <ArrowDown />,
  arrowsUpDown: <ArrowsUpDown />,
  funnel: <Funnel />,
  eyeSlash: <EyeSlash />,
  viewColumns: <Columns />,
  copy: <Copy />,
  wrench: <Wrench />,
  stop: <Stop />,
  microphone: <Microphone />,
  drag: <Drag />,
} satisfies Record<string, ReactNode>;
