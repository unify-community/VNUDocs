import { isValidElement, type ReactNode } from "react";
import { vnudocsTheme } from "@/themes/vnudocs/vnudocs";

const tokens: Record<string, unknown> = {
  ...vnudocsTheme.tokens,
  ...vnudocsTheme.localTokens,
};

/** Giá trị thật của một token, vì ảnh xem trước không đọc được biến CSS. */
export function getToken(name: string): string {
  const value = tokens[name];
  if (value === undefined) throw new Error(`Theme không có token ${name}`);
  return String(Array.isArray(value) ? value[0] : value);
}

const escapeValue = (value: unknown) =>
  String(value)
    .replace(/var\((--[\w-]+)\)/g, (_, name: string) => getToken(name))
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");

/** Thuộc tính trình bày viết liền trong JSX, có gạch nối trong SVG. */
const toAttributeName = (name: string) =>
  /^(clip|fill|font|stop|stroke|text)[A-Z]/.test(name)
    ? name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    : name;

function toMarkup(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(toMarkup).join("");
  if (!isValidElement<Record<string, unknown>>(node)) return "";
  const { type, props } = node;
  if (typeof type === "function") {
    return toMarkup((type as (props: unknown) => ReactNode)(props));
  }
  const { children, ...attributes } = props;
  const content = toMarkup(children as ReactNode);
  if (typeof type !== "string") return content;
  const list = Object.entries(attributes)
    .filter(([key, value]) => key !== "className" && value !== undefined)
    .map(([key, value]) => ` ${toAttributeName(key)}="${escapeValue(value)}"`);
  return `<${type}${list.join("")}>${content}</${type}>`;
}

/**
 * Đổi một hình SVG có sẵn thành địa chỉ ảnh, với màu lấy từ theme. Hình phải là
 * component không dùng hook. Chữ trong hình bị bỏ vì bộ vẽ ảnh không có font.
 */
export const toSvgUrl = (illustration: ReactNode) =>
  `data:image/svg+xml,${encodeURIComponent(
    toMarkup(illustration).replace(
      "<svg",
      '<svg xmlns="http://www.w3.org/2000/svg"',
    ),
  )}`;
