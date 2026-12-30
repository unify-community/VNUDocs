import { hasImageSignature, type FileFacts } from "./upload-files";

export const AVATAR_SIZE = 256;
export const AVATAR_MAX_BYTES = 2 * 1024 ** 2;
export const avatarAccept = ".jpg,.jpeg,.png,.webp";
export const MAX_ZOOM = 4;

const formats = {
  jpg: ["jpg", "jpeg"],
  png: ["png"],
  webp: ["webp"],
} as const;

export function getAvatarError({
  name,
  size,
  head,
}: FileFacts): string | undefined {
  const extension = name.split(".").at(-1)?.toLowerCase();
  const isAccepted = (["jpg", "png", "webp"] as const).some(
    (format) =>
      formats[format].some((item) => item === extension) &&
      hasImageSignature(head, format),
  );
  if (!isAccepted) return "Ảnh phải là JPG, PNG hoặc WebP. Chọn ảnh khác.";
  if (size > AVATAR_MAX_BYTES) {
    return "Ảnh nặng hơn 2 MB. Giảm dung lượng rồi chọn lại.";
  }
}

export interface Crop {
  /** 1 là vừa khít vòng tròn. */
  zoom: number;
  /** Tâm ảnh lệch khỏi tâm vòng tròn, tính theo đường kính vòng tròn. */
  x: number;
  y: number;
}

export const initialCrop: Crop = { zoom: 1, x: 0, y: 0 };

interface Size {
  width: number;
  height: number;
}

/** Cỡ ảnh khi vẽ, tính theo đường kính vòng tròn. */
export function getDrawnSize({ width, height }: Size, zoom: number): Size {
  const shortEdge = Math.min(width, height);
  return {
    width: (width / shortEdge) * zoom,
    height: (height / shortEdge) * zoom,
  };
}

const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));

/** Giữ ảnh luôn phủ kín vòng tròn. */
export function clampCrop(image: Size, { zoom, x, y }: Crop): Crop {
  const safeZoom = Math.max(1, Math.min(MAX_ZOOM, zoom));
  const { width, height } = getDrawnSize(image, safeZoom);
  return {
    zoom: safeZoom,
    x: clamp(x, (width - 1) / 2),
    y: clamp(y, (height - 1) / 2),
  };
}
