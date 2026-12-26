"use client";

import type { ReactNode } from "react";
import NextLink from "next/link";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { SessionProvider } from "@/lib/session/session-provider";
import { vnudocsTheme } from "@/themes/vnudocs/vnudocs";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Theme theme={vnudocsTheme} mode="light">
      <LinkProvider component={NextLink}>
        <SessionProvider>{children}</SessionProvider>
      </LinkProvider>
    </Theme>
  );
}
