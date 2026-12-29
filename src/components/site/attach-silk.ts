import { addTick } from "@/components/motion/ticker";

/**
 * Nền lụa: một shader nhỏ vẽ ở độ phân giải thấp rồi phóng to. Cả nền chỉ là một
 * lớp ảnh, vẽ theo nhịp chung 30 lần mỗi giây, nên nhẹ hơn nhiều so với các quầng CSS to bằng màn
 * hình cùng chuyển động.
 */
const LONG_SIDE = 320;
/** Phần quãng đường tới con trỏ còn lại sau mỗi giây. */
const POINTER_LAG = 0.06;

const colorNames = ["sky", "iris", "rose", "peach", "lavender", "cream"];

const vertexSource = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

// Mỗi màu có một neo như nền tĩnh; tọa độ bị uốn bằng sin nên các mảng màu chảy
// vào nhau. Nếp gấp chỉ pha thêm trắng để chữ trên nền không bao giờ khó đọc hơn.
const fragmentSource = `
precision highp float;
uniform vec2 size;
uniform vec2 pointer;
uniform float time;
uniform float light;
uniform vec3 colors[6];

float near(vec2 p, vec2 anchor, vec2 reach) {
  vec2 d = (p - anchor) / reach;
  return exp(-dot(d, d) * 2.2);
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float aspect = size.x / size.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 away = p - vec2(pointer.x * aspect, pointer.y);
  float touch = exp(-dot(away, away) * 7.0) * light;
  p += away * touch * 0.55;

  vec2 q = p * 1.35;
  for (float i = 1.0; i < 4.0; i += 1.0) {
    q += vec2(
      sin(q.y * (0.9 + i * 0.55) + time * (0.17 + i * 0.05) + i * 1.9),
      cos(q.x * (1.1 + i * 0.45) - time * (0.13 + i * 0.04) + i * 2.7)
    ) * 0.42 / i;
  }
  vec2 bend = (q - p * 1.35) * 0.34;
  vec2 at = vec2(p.x / aspect, p.y) + bend;

  float w0 = near(at, vec2(0.06, 0.90), vec2(0.62, 0.66));
  float w1 = near(at, vec2(0.90, 0.96), vec2(0.62, 0.64));
  float w2 = near(at, vec2(1.00, 0.24), vec2(0.56, 0.56));
  float w3 = near(at, vec2(0.00, 0.12), vec2(0.54, 0.50));
  float w4 = near(at, vec2(0.48, -0.06), vec2(0.70, 0.52));
  float w5 = 0.14;
  float sum = w0 + w1 + w2 + w3 + w4 + w5;
  vec3 color = (colors[0] * w0 + colors[1] * w1 + colors[2] * w2 +
    colors[3] * w3 + colors[4] * w4 + colors[5] * w5) / sum;

  float fold = sin(q.x * 2.1 + q.y * 3.4 + time * 0.12);
  float sheen = pow(0.5 + 0.5 * fold, 6.0) * 0.5;
  float fine = pow(0.5 + 0.5 * sin(q.x * 5.2 - q.y * 4.1 - time * 0.1), 9.0) * 0.22;
  color = mix(color, vec3(1.0), clamp(sheen + fine + touch * 0.4, 0.0, 0.8));

  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + (grain - 0.5) / 160.0, 1.0);
}`;

function toRgb(hex: string): number[] {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map((n) => n / 255);
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (shader === null) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Ref callback cho canvas nền. Không có GPU hoặc giảm chuyển động thì bỏ qua. */
export function attachSilk(canvas: HTMLCanvasElement | null) {
  if (canvas === null) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches) return;
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: "low-power",
  });
  const program = gl && createProgram(gl);
  if (gl === null || program === null) return;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const triangle = new Float32Array([-1, -1, 3, -1, -1, 3]);
  gl.bufferData(gl.ARRAY_BUFFER, triangle, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const places = {
    size: place("size"),
    pointer: place("pointer"),
    time: place("time"),
    light: place("light"),
  };
  const styles = getComputedStyle(canvas);
  gl.uniform3fv(
    place("colors"),
    colorNames.flatMap((name) =>
      toRgb(styles.getPropertyValue(`--vnudocs-aurora-${name}`)),
    ),
  );

  const viewers = document.getElementsByClassName("viewer");
  const goal = { x: 0.5, y: 0.7, light: 0 };
  const eased = { ...goal };
  let seconds = 12;
  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    const scale = LONG_SIDE / Math.max(clientWidth, clientHeight, 1);
    canvas.width = Math.max(1, Math.round(clientWidth * scale));
    canvas.height = Math.max(1, Math.round(clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(places.size, canvas.width, canvas.height);
  };
  const paint = () => {
    gl.uniform2f(places.pointer, eased.x, eased.y);
    gl.uniform1f(places.light, eased.light);
    gl.uniform1f(places.time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const stopTick = addTick((_, step) => {
    // Trang đọc tài liệu: nền đứng yên để không giành mắt.
    if (viewers.length > 0) return;
    seconds += step;
    const share = 1 - POINTER_LAG ** step;
    eased.x += (goal.x - eased.x) * share;
    eased.y += (goal.y - eased.y) * share;
    eased.light += (goal.light - eased.light) * share;
    paint();
  });

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    goal.x = event.clientX / window.innerWidth;
    goal.y = 1 - event.clientY / window.innerHeight;
    goal.light = 1;
  };
  const handleLeave = () => {
    goal.light = 0;
  };
  const stop = () => {
    stopTick();
    canvas.removeAttribute("data-ready");
  };

  const observer = new ResizeObserver(() => {
    resize();
    paint();
  });
  resize();
  paint();
  observer.observe(canvas);
  canvas.setAttribute("data-ready", "");
  window.addEventListener("pointermove", handleMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", handleLeave);
  canvas.addEventListener("webglcontextlost", stop);
  calm.addEventListener("change", stop);
  return () => {
    stop();
    observer.disconnect();
    window.removeEventListener("pointermove", handleMove);
    document.documentElement.removeEventListener("pointerleave", handleLeave);
    canvas.removeEventListener("webglcontextlost", stop);
    calm.removeEventListener("change", stop);
  };
}
