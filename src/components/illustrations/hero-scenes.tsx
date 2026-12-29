import { useId, type ComponentType, type ReactNode } from "react";
import type { DocumentType } from "@/lib/types";

/*
 * Hình của bốn thẻ quanh laptop: vật thể nổi khối, sáng từ góc trái trên. Mỗi
 * hình chia lớp `scene-far`, `scene-mid`, `scene-near`; rê chuột vào thẻ thì lớp
 * gần trồi lên nhiều hơn (home.css). Màu chỉ lấy từ token.
 */

export const token = (name: string) => `var(--vnudocs-${name})`;
export const WHITE = "var(--color-background-card)";
const INK = "var(--color-accent)";

/** Chuyển sắc chéo từ góc trái trên xuống góc phải dưới. */
export function Shade({ id, stops }: { id: string; stops: readonly string[] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.7" y2="1">
      {stops.map((color, index) => (
        <stop
          key={index}
          offset={index / (stops.length - 1)}
          stopColor={color}
        />
      ))}
    </linearGradient>
  );
}

/** Bóng mềm dưới chân vật thể, không dùng bộ lọc để cuộn trang không nặng. */
function Shadow({
  id,
  ...ellipse
}: {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}) {
  return <ellipse {...ellipse} fill={`url(#${id}-shadow)`} />;
}

function Frame({
  id,
  sky,
  glow,
  shades,
  children,
}: {
  id: string;
  sky: readonly string[];
  glow: string;
  shades: Readonly<Record<string, readonly string[]>>;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 260 150"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className="hero-scene"
    >
      <defs>
        <Shade id={`${id}-sky`} stops={sky} />
        <radialGradient id={`${id}-glow`}>
          <stop stopColor={glow} stopOpacity="0.95" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shadow`}>
          <stop stopColor={token("shadow-tint")} stopOpacity="0.42" />
          <stop offset="1" stopColor={token("shadow-tint")} stopOpacity="0" />
        </radialGradient>
        {Object.entries(shades).map(([name, stops]) => (
          <Shade key={name} id={`${id}-${name}`} stops={stops} />
        ))}
      </defs>
      <rect width="260" height="150" fill={`url(#${id}-sky)`} />
      <circle cx="206" cy="20" r="92" fill={`url(#${id}-glow)`} />
      <circle cx="26" cy="140" r="70" fill={`url(#${id}-glow)`} />
      {children}
    </svg>
  );
}

export const Tick = (props: { d: string; stroke?: string; width?: number }) => (
  <path
    d={props.d}
    fill="none"
    stroke={props.stroke ?? WHITE}
    strokeWidth={props.width ?? 5}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

/** Tờ đề trắc nghiệm, đồng hồ bấm giờ và bút chì. */
function ExamScene() {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  const rows = [
    { y: 60, picked: 1 },
    { y: 76, picked: 3 },
    { y: 92, picked: 0 },
    { y: 108, picked: 2 },
  ];
  return (
    <Frame
      id={id}
      sky={[token("blush-light"), token("coral-mid"), token("coral-deep")]}
      glow={token("blush-light")}
      shades={{
        paper: [WHITE, WHITE, token("aurora-lavender")],
        back: [token("iris-soft"), token("iris")],
        violet: [token("violet-soft"), token("violet"), token("violet-deep")],
        metal: [WHITE, token("metal-light"), token("metal-dark")],
        face: [WHITE, token("haze"), token("lilac")],
        wood: [token("butter-pale"), token("butter"), token("butter-deep")],
      }}
    >
      <g className="scene-far">
        <Shadow id={id} cx={98} cy={136} rx={74} ry={13} />
        <rect
          x="50"
          y="20"
          width="92"
          height="114"
          rx="9"
          transform="rotate(5 96 77)"
          fill={fill("back")}
        />
      </g>
      <g className="scene-mid" transform="rotate(-5 90 78)">
        <rect
          x="42"
          y="18"
          width="94"
          height="116"
          rx="9"
          fill={fill("paper")}
        />
        <rect x="54" y="29" width="44" height="7" rx="3.5" fill={INK} />
        <rect
          x="54"
          y="41"
          width="66"
          height="4"
          rx="2"
          fill={token("lilac")}
        />
        {rows.map(({ y, picked }) => (
          <g key={y}>
            <rect
              x="54"
              y={y - 2}
              width="20"
              height="4"
              rx="2"
              fill={token("lilac-deep")}
            />
            {[0, 1, 2, 3].map((index) => (
              <circle
                key={index}
                cx={86 + index * 12}
                cy={y}
                r="4.2"
                fill={index === picked ? fill("violet") : token("mist")}
              />
            ))}
          </g>
        ))}
      </g>
      <g className="scene-near">
        <Shadow id={id} cx={196} cy={122} rx={40} ry={9} />
        <rect
          x="189"
          y="22"
          width="14"
          height="13"
          rx="3"
          fill={fill("metal")}
        />
        <rect
          x="184"
          y="17"
          width="24"
          height="9"
          rx="4.5"
          fill={fill("violet")}
        />
        <rect
          x="222"
          y="36"
          width="14"
          height="9"
          rx="4"
          transform="rotate(42 229 40)"
          fill={fill("metal")}
        />
        <circle cx="196" cy="74" r="41" fill={fill("violet")} />
        <circle cx="196" cy="74" r="33" fill={fill("face")} />
        <path d="M196 74V41A33 33 0 0 1 224.6 90.5Z" fill={token("coral")} />
        <Tick
          d="M196 47V51M223 74H219M196 101V97M169 74H173"
          stroke={token("heather")}
          width={3}
        />
        <Tick d="M196 74V56M196 74L209 82" stroke={INK} width={4.5} />
        <circle cx="196" cy="74" r="4.5" fill={INK} />
        <path
          d="M166 58A34 34 0 0 1 184 43"
          fill="none"
          stroke={WHITE}
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.75"
        />
      </g>
      <g className="scene-near" transform="rotate(-24 150 126)">
        <rect
          x="108"
          y="119"
          width="70"
          height="7"
          fill={token("butter-pale")}
        />
        <rect x="108" y="126" width="70" height="7" fill={fill("wood")} />
        <path d="M178 119L196 126L178 133Z" fill={token("butter-soft")} />
        <path d="M189 123.3L196 126L189 128.7Z" fill={INK} />
        <rect x="100" y="119" width="9" height="14" fill={fill("metal")} />
        <path
          d="M100 119H95A5 5 0 0 0 90 124V128A5 5 0 0 0 95 133H100Z"
          fill={token("coral-deep")}
        />
      </g>
    </Frame>
  );
}

/** Quyển sổ mở, giấy nhớ và bút dạ quang. */
function NoteScene() {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  return (
    <Frame
      id={id}
      sky={[token("butter-pale"), token("butter"), token("butter-deep")]}
      glow={token("butter-pale")}
      shades={{
        left: [WHITE, WHITE, token("mist-deep")],
        right: [token("mist"), WHITE, WHITE],
        cover: [token("violet-soft"), token("violet-deep")],
        sticky: [token("blush"), token("coral")],
        marker: [token("leaf-light"), token("leaf-dark")],
        metal: [WHITE, token("metal-light"), token("metal-dark")],
      }}
    >
      <g className="scene-far">
        <Shadow id={id} cx={122} cy={130} rx={108} ry={15} />
        <path
          d="M22 38Q24 30 32 30H212Q220 30 222 38L232 122Q232 130 224 130H20Q12 130 12 122Z"
          fill={fill("cover")}
        />
      </g>
      <g className="scene-mid">
        <path
          d="M122 34C100 22 60 22 34 28L24 118C54 112 98 112 122 124Z"
          fill={fill("left")}
        />
        <path
          d="M122 34C144 22 184 22 210 28L220 118C190 112 146 112 122 124Z"
          fill={fill("right")}
        />
        <path
          d="M46 44C66 40 88 41 106 46"
          stroke={INK}
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M43 62C64 58 86 59 106 64"
          stroke={token("butter")}
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M43 62C64 58 86 59 106 64M41 77C62 73 86 74 106 79M39 92C56 89 72 89 86 91"
          stroke={token("heather")}
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Sơ đồ ý ở trang phải. */}
        <path
          d="M165 62L144 86M165 62L168 94M165 62L194 82"
          stroke={token("iris")}
          strokeWidth="3"
        />
        <circle cx="165" cy="58" r="12" fill={fill("cover")} />
        <circle cx="143" cy="88" r="8" fill={token("coral-deep")} />
        <circle cx="169" cy="97" r="8" fill={token("sky-deep")} />
        <circle cx="196" cy="84" r="8" fill={token("butter-deep")} />
        {[42, 58, 74, 90, 106].map((y) => (
          <rect
            key={y}
            x="114"
            y={y}
            width="16"
            height="5"
            rx="2.5"
            fill={fill("metal")}
          />
        ))}
      </g>
      <g className="scene-near" transform="rotate(8 218 40)">
        <Shadow id={id} cx={219} cy={62} rx={26} ry={7} />
        <path d="M196 16H238V48L228 58H196Z" fill={fill("sticky")} />
        <path d="M238 48H228V58Z" fill={token("coral-deep")} />
        <Tick d="M206 36L213 43L227 28" stroke={token("blood")} width={4.5} />
      </g>
      <g className="scene-near" transform="rotate(-30 78 122)">
        <rect
          x="34"
          y="112"
          width="68"
          height="17"
          rx="5"
          fill={fill("marker")}
        />
        <rect
          x="38"
          y="115"
          width="58"
          height="3.5"
          rx="1.7"
          fill={WHITE}
          opacity="0.5"
        />
        <path
          d="M102 114H112L117 117.5V123.5L112 127H102Z"
          fill={token("leaf-dark")}
        />
        <path d="M117 117.5L125 119V124L117 123.5Z" fill={token("mint")} />
      </g>
    </Frame>
  );
}

/** Chồng slide dựng nghiêng, biểu đồ trên slide trước và nút phát. */
function SlideScene() {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  const bars = [
    { x: 84, height: 20, name: "sky" },
    { x: 104, height: 34, name: "sky" },
    { x: 124, height: 27, name: "sky" },
    { x: 144, height: 48, name: "violet" },
  ];
  return (
    <Frame
      id={id}
      sky={[token("aurora-ice"), token("sky"), token("sky-deep")]}
      glow={token("aurora-ice")}
      shades={{
        panel: [WHITE, WHITE, token("aurora-lavender")],
        middle: [token("lilac"), token("iris")],
        back: [token("violet-soft"), token("violet-deep")],
        sky: [token("sky-bright"), token("sky-floor")],
        violet: [token("violet-soft"), token("violet"), token("violet-deep")],
        coral: [token("coral"), token("logo-coral"), token("coral-deep")],
      }}
    >
      <Shadow id={id} cx={128} cy={132} rx={96} ry={13} />
      <g className="scene-far">
        <rect
          x="76"
          y="14"
          width="140"
          height="88"
          rx="10"
          transform="rotate(7 146 58)"
          fill={fill("back")}
        />
      </g>
      <g className="scene-far">
        <rect
          x="64"
          y="19"
          width="144"
          height="92"
          rx="10"
          transform="rotate(2.5 136 65)"
          fill={fill("middle")}
        />
      </g>
      <g className="scene-mid" transform="rotate(-3 126 76)">
        <rect
          x="50"
          y="26"
          width="150"
          height="98"
          rx="11"
          fill={fill("panel")}
        />
        <rect x="64" y="38" width="54" height="7" rx="3.5" fill={INK} />
        <rect
          x="64"
          y="50"
          width="34"
          height="4"
          rx="2"
          fill={token("lilac-deep")}
        />
        <path
          d="M66 108H174"
          stroke={token("mist-deep")}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {bars.map(({ x, height, name }) => (
          <path
            key={x}
            d={`M${x} 107V${111 - height}a4 4 0 0 1 4 -4h5a4 4 0 0 1 4 4V107Z`}
            fill={fill(name)}
          />
        ))}
        <Tick
          d="M90 78L110 64L130 70L152 46"
          stroke={token("logo-coral")}
          width={3.5}
        />
        {[
          [90, 78],
          [110, 64],
          [130, 70],
          [152, 46],
        ].map(([cx, cy]) => (
          <circle
            key={cx}
            cx={cx}
            cy={cy}
            r="4"
            fill={WHITE}
            stroke={token("logo-coral")}
            strokeWidth="2.5"
          />
        ))}
      </g>
      <g className="scene-near">
        <Shadow id={id} cx={49} cy={122} rx={30} ry={8} />
        <circle cx="48" cy="92" r="25" fill={fill("panel")} />
        <circle
          cx="48"
          cy="92"
          r="14"
          fill="none"
          stroke={token("sky")}
          strokeWidth="9"
        />
        <circle
          cx="48"
          cy="92"
          r="14"
          fill="none"
          stroke={token("violet")}
          strokeWidth="9"
          pathLength="100"
          strokeDasharray="62 100"
          transform="rotate(-90 48 92)"
        />
      </g>
      <g className="scene-near">
        <Shadow id={id} cx={209} cy={130} rx={28} ry={7} />
        <circle cx="208" cy="102" r="23" fill={fill("coral")} />
        <path
          d="M192 94A19 19 0 0 1 203 84"
          stroke={WHITE}
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <path
          d="M202 92.5V111.5L218 102Z"
          fill={WHITE}
          stroke={WHITE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </g>
    </Frame>
  );
}

/** Trang code nổi trong đêm và bình thí nghiệm đang phát sáng. */
function LabScene() {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  const lines: [
    y: number,
    ...parts: [x: number, width: number, name: string][],
  ][] = [
    [46, [62, 20, "logo-coral"], [87, 38, "sky-bright"]],
    [59, [72, 28, "butter"], [105, 24, "iris-soft"]],
    [72, [82, 44, "sky-bright"]],
    [85, [82, 18, "logo-coral"], [105, 32, "butter"]],
    [98, [72, 24, "iris-soft"]],
    [111, [62, 12, "logo-coral"]],
  ];
  return (
    <Frame
      id={id}
      sky={[token("violet-deep"), token("plum"), token("plum-dark")]}
      glow={token("violet")}
      shades={{
        editor: [token("plum-light"), token("screen"), token("screen")],
        edge: [token("iris"), token("plum-edge")],
        liquid: [token("butter"), token("logo-coral"), token("mulberry")],
        glass: [WHITE, token("iris-soft"), token("iris")],
        chip: [token("violet-soft"), token("violet")],
      }}
    >
      <g fill={WHITE} opacity="0.8">
        <circle cx="22" cy="30" r="1.6" />
        <circle cx="236" cy="22" r="1.8" />
        <circle cx="178" cy="12" r="1.3" />
        <circle cx="14" cy="84" r="1.3" />
        <circle cx="246" cy="66" r="1.3" />
      </g>
      <Shadow id={id} cx={110} cy={138} rx={84} ry={9} />
      <g className="scene-mid" transform="rotate(-3 106 76)">
        <rect
          x="34"
          y="20"
          width="142"
          height="108"
          rx="12"
          fill={fill("edge")}
        />
        <rect
          x="35.5"
          y="21.5"
          width="139"
          height="105"
          rx="10.5"
          fill={fill("editor")}
        />
        <rect
          x="46"
          y="29"
          width="40"
          height="7"
          rx="3.5"
          fill={token("plum-edge")}
        />
        {lines.map(([y, ...parts]) => (
          <g key={y}>
            <rect
              x="46"
              y={y - 2}
              width="7"
              height="4"
              rx="2"
              fill={token("plum-fur")}
            />
            {parts.map(([x, width, name]) => (
              <rect
                key={x}
                x={x}
                y={y - 3}
                width={width}
                height="6"
                rx="3"
                fill={token(name)}
              />
            ))}
          </g>
        ))}
        <rect x="79" y="105" width="3" height="12" rx="1.5" fill={WHITE} />
      </g>
      <g className="scene-near">
        <path
          d="M190 48V78L166 118A10 10 0 0 0 175 133H225A10 10 0 0 0 234 118L210 78V48Z"
          fill={fill("glass")}
          fillOpacity="0.34"
          stroke={token("iris-soft")}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M181 98Q191 92 201 98T219 98L230 119A6.5 6.5 0 0 1 224 129H176A6.5 6.5 0 0 1 170 119Z"
          fill={fill("liquid")}
        />
        <rect
          x="185"
          y="42"
          width="30"
          height="8"
          rx="4"
          fill={fill("glass")}
        />
        <g fill={WHITE}>
          <circle cx="192" cy="112" r="4" opacity="0.7" />
          <circle cx="208" cy="106" r="2.8" opacity="0.8" />
          <circle cx="213" cy="119" r="3.2" opacity="0.55" />
          <circle cx="200" cy="84" r="2.6" opacity="0.75" />
          <circle cx="205" cy="70" r="1.9" opacity="0.65" />
        </g>
        <path
          d="M194 56V80L184 97"
          stroke={WHITE}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.65"
        />
      </g>
      <g className="scene-near" transform="rotate(-9 38 112)">
        <rect
          x="14"
          y="94"
          width="48"
          height="36"
          rx="11"
          fill={fill("chip")}
        />
        <rect
          x="18"
          y="97"
          width="40"
          height="3"
          rx="1.5"
          fill={WHITE}
          opacity="0.35"
        />
        <Tick
          d="M31 105L24 112L31 119M45 105L52 112L45 119M41 103L35 121"
          width={3.5}
        />
      </g>
    </Frame>
  );
}

const scenes: Record<DocumentType, ComponentType> = {
  exam: ExamScene,
  note: NoteScene,
  slide: SlideScene,
  lab: LabScene,
};

export function HeroScene({ type }: { type: DocumentType }) {
  const Scene = scenes[type];
  return <Scene />;
}
