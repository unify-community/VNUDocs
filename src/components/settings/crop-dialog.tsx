"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Slider } from "@astryxdesign/core/Slider";
import { Text } from "@astryxdesign/core/Text";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import {
  AVATAR_SIZE,
  clampCrop,
  getDrawnSize,
  initialCrop,
  MAX_ZOOM,
  type Crop,
} from "@/lib/avatar-crop";

/** Mỗi lần bấm mũi tên, ảnh dịch 2% đường kính vòng tròn. */
const KEY_STEP = 0.02;

const keyMoves: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -KEY_STEP, y: 0 },
  ArrowRight: { x: KEY_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEY_STEP },
  ArrowDown: { x: 0, y: KEY_STEP },
};

const getImageSize = ({ naturalWidth, naturalHeight }: HTMLImageElement) => ({
  width: naturalWidth,
  height: naturalHeight,
});

/** Vẽ lại qua canvas nên ảnh xuất ra không còn metadata. */
function drawAvatar(image: HTMLImageElement, { zoom, x, y }: Crop): string {
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("Trình duyệt không cho vẽ ảnh");
  const { width, height } = getDrawnSize(getImageSize(image), zoom);
  // JPEG không có nền trong suốt, để trống thì thành màu đen.
  context.fillStyle = "white";
  context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (0.5 + x - width / 2) * AVATAR_SIZE,
    (0.5 + y - height / 2) * AVATAR_SIZE,
    width * AVATAR_SIZE,
    height * AVATAR_SIZE,
  );
  return canvas.toDataURL("image/jpeg", 0.9);
}

interface CropDialogProps {
  isOpen: boolean;
  /** Ảnh đã tải xong, null khi chưa chọn. */
  image: HTMLImageElement | null;
  onClose: () => void;
  /** Trả về câu báo lỗi khi chưa lưu được, ảnh và vị trí cắt vẫn giữ. */
  onSave: (avatarUrl: string) => Promise<string | undefined>;
}

/** Nơi dùng đổi `key` theo ảnh, để mỗi ảnh bắt đầu lại từ giữa. */
export function CropDialog({
  isOpen,
  image,
  onClose,
  onSave,
}: CropDialogProps) {
  const [crop, setCrop] = useState(initialCrop);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    if (image === null || isSaving) return;
    setIsSaving(true);
    setError(undefined);
    setError(await onSave(drawAvatar(image, crop)));
    setIsSaving(false);
  };

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Cắt ảnh đại diện"
      confirmLabel="Lưu ảnh"
      cancelLabel="Hủy"
      variant="primary"
      isConfirming={isSaving}
      onConfirm={() => void save()}
    >
      {image !== null && (
        <CropStage image={image} crop={crop} onChange={setCrop} />
      )}
      <div role="alert">
        {error !== undefined && (
          <Text as="p" display="block" weight="semibold">
            {error}
          </Text>
        )}
      </div>
    </ConfirmDialog>
  );
}

function CropStage({
  image,
  crop,
  onChange,
}: {
  image: HTMLImageElement;
  crop: Crop;
  onChange: (update: (crop: Crop) => Crop) => void;
}) {
  const ringRef = useRef<HTMLSpanElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const size = getImageSize(image);
  const drawn = getDrawnSize(size, crop.zoom);

  const move = (x: number, y: number) =>
    onChange((current) =>
      clampCrop(size, { ...current, x: current.x + x, y: current.y + y }),
    );

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPoint.current = { x: event.clientX, y: event.clientY };
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const last = lastPoint.current;
    const diameter = ringRef.current?.offsetWidth;
    if (last === null || !event.isPrimary || !diameter) return;
    move(
      (event.clientX - last.x) / diameter,
      (event.clientY - last.y) / diameter,
    );
    lastPoint.current = { x: event.clientX, y: event.clientY };
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.isPrimary) lastPoint.current = null;
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = keyMoves[event.key];
    if (step === undefined) return;
    event.preventDefault();
    move(step.x, step.y);
  };

  return (
    <>
      <div>
        <div
          role="application"
          tabIndex={0}
          aria-label="Vị trí ảnh trong khung tròn"
          aria-describedby="crop-hint"
          className="crop-stage"
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={handleKey}
        >
          {/* Ảnh vừa chọn từ máy, next/image không tối ưu được. */}
          <CropImage
            src={image.src}
            style={
              {
                "--crop-width": drawn.width,
                "--crop-height": drawn.height,
                "--crop-x": crop.x,
                "--crop-y": crop.y,
              } as CSSProperties
            }
          />
          <span ref={ringRef} className="crop-ring" />
        </div>
        <Text
          as="p"
          display="block"
          color="secondary"
          id="crop-hint"
          className="mt-2"
        >
          Kéo ảnh, hoặc bấm vào ảnh rồi dùng phím mũi tên.
        </Text>
      </div>
      <Slider
        label="Phóng to"
        min={1}
        max={MAX_ZOOM}
        step={0.05}
        value={crop.zoom}
        onChange={(zoom: number) =>
          onChange((current) => clampCrop(size, { ...current, zoom }))
        }
        formatValue={(zoom) => `${Math.round(zoom * 100)}%`}
        valueDisplay="text"
      />
    </>
  );
}

/** Dùng nền CSS vì đây là ảnh trong máy, chỉ để ngắm vị trí. */
function CropImage({ src, style }: { src: string; style: CSSProperties }) {
  return (
    <span
      className="crop-image"
      style={{ ...style, backgroundImage: `url("${src}")` }}
    />
  );
}
