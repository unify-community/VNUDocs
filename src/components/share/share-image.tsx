import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { createElement, type ReactNode } from "react";
import { Logo } from "@/components/site/logo";
import { getToken, toSvgUrl } from "./theme-svg";

export const shareImageSize = { width: 1200, height: 630 };

const loadFont = (file: string) =>
  readFile(path.join(process.cwd(), "assets", "fonts", file));

// Bộ vẽ ảnh chỉ đọc TTF tĩnh. Chữ thường và chữ có dấu nằm ở hai tệp, nên mỗi
// tệp có tên riêng để chữ thiếu ở tệp trước được lấy từ tệp sau.
const loadFonts = async () => [
  {
    name: "Heading",
    data: await loadFont("bricolage-grotesque-700-latin.ttf"),
    weight: 700 as const,
  },
  {
    name: "Heading Viet",
    data: await loadFont("bricolage-grotesque-700-vietnamese.ttf"),
    weight: 700 as const,
  },
  {
    name: "Body",
    data: await loadFont("be-vietnam-pro-600-latin.ttf"),
    weight: 600 as const,
  },
  {
    name: "Body Viet",
    data: await loadFont("be-vietnam-pro-600-vietnamese.ttf"),
    weight: 600 as const,
  },
];
const headingFamily = "Heading, 'Heading Viet'";
const bodyFamily = "Body, 'Body Viet'";

const LONG_TITLE = 60;
const MEDIUM_TITLE = 32;

function getTitleSize(title: string): number {
  if (title.length > LONG_TITLE) return 48;
  return title.length > MEDIUM_TITLE ? 58 : 70;
}

interface PictureSize {
  width: number;
  height: number;
}

/** Đúng tỉ lệ các hình theo môn và theo loại tài liệu. */
const sceneSize: PictureSize = { width: 425, height: 250 };

function Picture({
  width,
  height,
  children,
}: PictureSize & { children: ReactNode }) {
  // Đây là cây vẽ ảnh, không phải trang web, nên không dùng next/image.
  return createElement("img", { src: toSvgUrl(children), width, height });
}

interface ShareImageProps {
  title: string;
  /** Nhãn nhỏ phía trên tên, ví dụ loại tài liệu. */
  label?: string;
  detail: string;
  /** Hình SVG có sẵn trong dự án. */
  illustration: ReactNode;
  illustrationSize?: PictureSize;
  /** Hình là logo lớn: khung vuông, không lặp lại logo nhỏ ở góc. */
  isLogo?: boolean;
}

/** Ảnh 1200 x 630 hiện khi gửi link. Bố cục chung cho mọi trang. */
export async function createShareImage({
  title,
  label,
  detail,
  illustration,
  illustrationSize = sceneSize,
  isLogo = false,
}: ShareImageProps) {
  const ink = getToken("--color-text-primary");
  const card = getToken("--color-background-card");
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 56,
        gap: 48,
        color: ink,
        fontFamily: bodyFamily,
        backgroundImage: `linear-gradient(120deg, ${getToken("--vnudocs-sky-soft")}, ${getToken("--vnudocs-lilac")} 55%, ${getToken("--vnudocs-blush")})`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {!isLogo && (
            <Picture width={60} height={57}>
              <Logo />
            </Picture>
          )}
          <div
            style={{ display: "flex", fontFamily: headingFamily, fontSize: 38 }}
          >
            VNUDocs
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {label !== undefined && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "8px 22px",
                borderRadius: 999,
                background: card,
                fontSize: 26,
              }}
            >
              {label}
            </div>
          )}
          <div
            style={{
              display: "block",
              fontFamily: headingFamily,
              fontSize: getTitleSize(title),
              lineHeight: 1.15,
              lineClamp: 4,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "block",
              fontSize: 30,
              lineHeight: 1.4,
              lineClamp: 2,
            }}
          >
            {detail}
          </div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignSelf: "center",
          borderRadius: isLogo ? 96 : 40,
          padding: isLogo ? 72 : 0,
          overflow: "hidden",
          background: card,
        }}
      >
        <Picture {...illustrationSize}>{illustration}</Picture>
      </div>
    </div>,
    { ...shareImageSize, fonts: await loadFonts() },
  );
}
