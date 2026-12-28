"use client";

import { Link } from "@astryxdesign/core/Link";
import { attachCurrentTab } from "@/components/site/attach-current-tab";

interface LegalTabsProps {
  tabs: readonly { href: string; label: string }[];
  current: string;
}

/** Chuyển giữa bốn văn bản. Hẹp quá thì cuộn ngang. */
export function LegalTabs({ tabs, current }: LegalTabsProps) {
  return (
    <nav aria-label="Văn bản pháp lý" className="tab-bar">
      <ul ref={attachCurrentTab} className="tab-bar-list">
        {tabs.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              type="inherit"
              color="inherit"
              aria-current={href === current ? "page" : undefined}
              className="tab-bar-item"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
