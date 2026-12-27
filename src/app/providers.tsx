"use client";

import type { ReactNode } from "react";
import NextLink from "next/link";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { LayerProvider } from "@astryxdesign/core/Layer";
import { LinkProvider } from "@astryxdesign/core/Link";
import viVN from "@astryxdesign/core/locales/vi-VN.generated.js";
import { Theme } from "@astryxdesign/core/theme";
import { SessionProvider } from "@/lib/session/session-provider";
import { vnudocsTheme } from "@/themes/vnudocs/vnudocs";

const messages = { "vi-VN": viVN };

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Theme theme={vnudocsTheme} mode="light">
      <InternationalizationProvider locale="vi-VN" messages={messages}>
        <LinkProvider component={NextLink}>
          <LayerProvider>
            <SessionProvider>{children}</SessionProvider>
          </LayerProvider>
        </LinkProvider>
      </InternationalizationProvider>
    </Theme>
  );
}
