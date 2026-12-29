import { useId, type ReactNode } from "react";
import { Shade, Tick, token, WHITE } from "./hero-scenes";

/* Hình nhỏ của khu quản trị, cùng kiểu khối nổi với bốn hình ở trang chủ. */

function Spot({
  shades,
  children,
}: {
  shades: Readonly<Record<string, readonly string[]>>;
  children: (fill: (name: string) => string) => ReactNode;
}) {
  const id = useId();
  return (
    <svg viewBox="0 0 120 100" aria-hidden className="admin-art">
      <defs>
        <radialGradient id={`${id}-shadow`}>
          <stop stopColor={token("shadow-tint")} stopOpacity="0.35" />
          <stop offset="1" stopColor={token("shadow-tint")} stopOpacity="0" />
        </radialGradient>
        {Object.entries(shades).map(([name, stops]) => (
          <Shade key={name} id={`${id}-${name}`} stops={stops} />
        ))}
      </defs>
      <ellipse cx="60" cy="91" rx="50" ry="8" fill={`url(#${id}-shadow)`} />
      {children((name) => `url(#${id}-${name})`)}
    </svg>
  );
}

const paper = [WHITE, WHITE, token("aurora-lavender")];
const violet = [token("violet-soft"), token("violet"), token("violet-deep")];
const coral = [token("coral"), token("logo-coral"), token("coral-deep")];

/** Chồng bài chờ duyệt và dấu tích. */
export function ReviewArt() {
  return (
    <Spot
      shades={{
        paper,
        back: [token("iris-soft"), token("iris")],
        seal: [token("leaf-light"), token("leaf-dark")],
      }}
    >
      {(fill) => (
        <>
          <g className="scene-far">
            <rect
              x="34"
              y="12"
              width="52"
              height="72"
              rx="7"
              transform="rotate(9 60 48)"
              fill={fill("back")}
            />
          </g>
          <g className="scene-mid" transform="rotate(-5 52 50)">
            <rect
              x="24"
              y="12"
              width="56"
              height="76"
              rx="7"
              fill={fill("paper")}
            />
            <rect
              x="33"
              y="22"
              width="28"
              height="6"
              rx="3"
              fill="var(--color-accent)"
            />
            {[36, 46, 56].map((y) => (
              <rect
                key={y}
                x="33"
                y={y}
                width="38"
                height="4"
                rx="2"
                fill={token("lilac")}
              />
            ))}
            <rect
              x="33"
              y="66"
              width="22"
              height="4"
              rx="2"
              fill={token("lilac")}
            />
          </g>
          <g className="scene-near">
            <circle cx="86" cy="67" r="20" fill={fill("seal")} />
            <Tick d="M77 67L84 74L96 60" />
          </g>
        </>
      )}
    </Spot>
  );
}

/** Lá cờ báo cáo cắm trên bong bóng thoại. */
export function ReportArt() {
  return (
    <Spot shades={{ paper, coral, pole: violet }}>
      {(fill) => (
        <>
          <g className="scene-mid">
            <path
              d="M22 38H78A10 10 0 0 1 88 48V72A10 10 0 0 1 78 82H48L34 93V82H22A10 10 0 0 1 12 72V48A10 10 0 0 1 22 38Z"
              fill={fill("paper")}
            />
            {[52, 62, 72].map((y, index) => (
              <rect
                key={y}
                x="22"
                y={y - 2}
                width={[32, 44, 24][index]}
                height="4.5"
                rx="2.2"
                fill={token("lilac-deep")}
              />
            ))}
          </g>
          <g className="scene-near">
            <rect
              x="66"
              y="8"
              width="7"
              height="80"
              rx="3.5"
              fill={fill("pole")}
            />
            <path
              d="M73 13C84 8 94 19 108 13V45C94 51 84 40 73 45Z"
              fill={fill("coral")}
            />
            <path
              d="M78 19C84 17 88 20 93 21"
              stroke={WHITE}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />
          </g>
        </>
      )}
    </Spot>
  );
}

/** Tấm khiên che trước một tờ tài liệu. */
export function ShieldArt() {
  return (
    <Spot
      shades={{
        paper,
        violet,
        rim: [token("butter-pale"), token("butter-deep")],
      }}
    >
      {(fill) => (
        <>
          <g className="scene-far" transform="rotate(-8 44 46)">
            <rect
              x="18"
              y="12"
              width="54"
              height="70"
              rx="7"
              fill={fill("paper")}
            />
            {[24, 35, 46].map((y) => (
              <rect
                key={y}
                x="27"
                y={y}
                width="32"
                height="4.5"
                rx="2.2"
                fill={token("lilac")}
              />
            ))}
          </g>
          <g className="scene-near">
            <path
              d="M74 22L103 32V54C103 73 91 84 74 91C57 84 45 73 45 54V32Z"
              fill={fill("rim")}
            />
            <path
              d="M74 29L97 37V54C97 69 88 78 74 84C60 78 51 69 51 54V37Z"
              fill={fill("violet")}
            />
            <Tick d="M63 56L71 64L86 47" width={6} />
          </g>
        </>
      )}
    </Spot>
  );
}

/** Hai thẻ thành viên. */
export function MembersArt() {
  return (
    <Spot
      shades={{
        paper,
        violet,
        coral,
        back: [token("sky-bright"), token("sky-floor")],
      }}
    >
      {(fill) => (
        <>
          <g className="scene-far" transform="rotate(8 78 44)">
            <rect
              x="48"
              y="12"
              width="56"
              height="66"
              rx="10"
              fill={fill("back")}
            />
          </g>
          <g className="scene-near" transform="rotate(-5 50 54)">
            <rect
              x="18"
              y="18"
              width="62"
              height="70"
              rx="10"
              fill={fill("paper")}
            />
            <circle cx="49" cy="42" r="12" fill={fill("coral")} />
            <path
              d="M29 74C29 61 38 57 49 57S69 61 69 74Z"
              fill={fill("violet")}
            />
            <rect
              x="36"
              y="79"
              width="26"
              height="4"
              rx="2"
              fill={token("lilac-deep")}
            />
          </g>
        </>
      )}
    </Spot>
  );
}
