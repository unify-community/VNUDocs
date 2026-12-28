import {
  canRefract,
  createDisplacementPixels,
  SCALE,
  type BrowserIdentity,
} from "./refraction";

const SVG_NS = "http://www.w3.org/2000/svg";
let nextId = 0;

function drawMap(width: number, height: number, radius: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pixels = createDisplacementPixels(width, height, radius);
  canvas
    .getContext("2d")
    ?.putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas.toDataURL();
}

function createFilter(id: string) {
  const make = (name: string, attributes: Record<string, string>) => {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, value);
    }
    return node;
  };
  const svg = make("svg", { width: "0", height: "0", "aria-hidden": "true" });
  // Không dùng display: none, vì khi đó trình duyệt bỏ qua filter.
  svg.style.position = "absolute";
  const filter = make("filter", {
    id,
    x: "0",
    y: "0",
    filterUnits: "userSpaceOnUse",
    primitiveUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });
  const map = make("feImage", {
    x: "0",
    y: "0",
    preserveAspectRatio: "none",
    result: "map",
  });
  filter.append(
    map,
    make("feGaussianBlur", {
      in: "SourceGraphic",
      stdDeviation: "4",
      result: "soft",
    }),
    make("feDisplacementMap", {
      in: "soft",
      in2: "map",
      scale: String(SCALE),
      xChannelSelector: "R",
      yChannelSelector: "G",
      result: "bent",
    }),
    make("feColorMatrix", { in: "bent", type: "saturate", values: "1.5" }),
  );
  svg.append(filter);
  return { svg, filter, map };
}

/**
 * Ref callback nâng kính mờ thành kính bẻ cong. Chạy sau hydration nên không
 * làm lệch HTML của server; trình duyệt khác Chromium giữ nguyên kính mờ.
 */
export function attachLens(element: HTMLElement | null) {
  if (element === null || !canRefract(navigator as BrowserIdentity)) return;
  // Phần bẻ cong vẽ lại mỗi khung hình khi cuộn, quá nặng với chip điện thoại.
  if (window.matchMedia("(pointer: coarse)").matches) return;

  const id = `glass-lens-${(nextId += 1)}`;
  const { svg, filter, map } = createFilter(id);
  let size = "";

  const update = async () => {
    const { offsetWidth: width, offsetHeight: height } = element;
    // Cửa sổ nổi đang đóng thì chưa có kích thước.
    if (width === 0 || height === 0) return;
    const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius);
    const nextSize = `${width} ${height} ${radius}`;
    if (nextSize === size) return;
    size = nextSize;

    const url = drawMap(width, height, radius || 0);
    const image = new Image();
    image.src = url;
    // Đợi ảnh sẵn sàng để kính không nháy; kích thước có thể đã đổi trong lúc đợi.
    await image.decode().catch(() => undefined);
    if (size !== nextSize) return;

    for (const node of [filter, map]) {
      node.setAttribute("width", String(width));
      node.setAttribute("height", String(height));
    }
    map.setAttribute("href", url);
    element.style.setProperty("--glass-lens", `url(#${id})`);
    element.dataset.lens = "";
  };

  document.body.append(svg);
  const observer = new ResizeObserver(() => void update());
  observer.observe(element);

  return () => {
    size = "";
    observer.disconnect();
    svg.remove();
    delete element.dataset.lens;
    element.style.removeProperty("--glass-lens");
  };
}
