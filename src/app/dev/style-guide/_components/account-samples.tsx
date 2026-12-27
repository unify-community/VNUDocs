"use client";

import { Grid } from "@astryxdesign/core/Grid";
import { LibraryCard } from "@/components/account/library-card";
import { LockedCard } from "@/components/account/locked-card";

/** Thẻ thư viện lúc mới mở, lúc đã điền, và thẻ khóa vĩnh viễn. */
export function AccountSamples() {
  return (
    <>
      <Grid columns={{ minWidth: 280, max: 3 }} gap={6} align="start">
        <LibraryCard
          id="mau-the-trong"
          nickname=""
          avatarUrl={null}
          school={null}
          faculty=""
          cohort=""
        />
        <LibraryCard
          id="mau-the-du"
          nickname="sinhvienmau"
          avatarUrl={null}
          school="UET"
          faculty="Khoa mẫu"
          cohort="K68"
        />
        <LibraryCard
          id="mau-the-dai"
          nickname="nickname_dai_24_ky_tu_md"
          avatarUrl={null}
          school="OTHER"
          faculty="Khoa mẫu có tên rất dài để thử xuống dòng"
          cohort="K70"
        />
      </Grid>
      <LockedCard
        nickname="sinhvienmau"
        lock={{
          level: "permanent",
          reason: "Lý do mẫu.",
          unlockAt: null,
        }}
        isSample
        onSignOut={() => undefined}
      />
    </>
  );
}
