import { Bricolage_Grotesque } from "next/font/google";

/**
 * Font tiêu đề. Theme đọc biến này trong --font-family-heading. Không đổi sang
 * gói @fontsource: bản 6.0.0 trên npm đặt lệch dấu huyền ở ề, ầ, ồ, ỳ.
 */
export const headingFont = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-bricolage",
  display: "swap",
});
