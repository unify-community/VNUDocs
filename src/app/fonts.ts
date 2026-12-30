import { Lexend } from "next/font/google";

/**
 * Font tiêu đề. Theme đọc biến này trong --font-family-heading.
 */
export const headingFont = Lexend({
  subsets: ["latin", "vietnamese"],
  variable: "--font-lexend",
  display: "swap",
});
