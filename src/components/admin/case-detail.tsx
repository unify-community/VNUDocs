"use client";

import { useState, type Ref } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { EvidenceList } from "@/components/takedown/evidence-list";
import { TakedownTimeline } from "@/components/takedown/timeline";
import { getAccountLabel } from "@/lib/admin-forms";
import { getCaseUrgency } from "@/lib/admin-queue";
import { formatDate, formatDateTime, stripSamplePrefix } from "@/lib/format";
import {
  deletedUserLabel,
  documentStatusLabels,
  schoolLabels,
  takedownRequesterTypeLabels,
  takedownStatusLabels,
  takedownTrackLabels,
} from "@/lib/labels";
import {
  getSourceReportId,
  mockNow,
  type TakedownCase,
} from "@/lib/session/takedown-store";
import {
  getAllowedActions,
  getCounterDeadlineOf,
  isAuthorityCase,
  type TakedownAction,
} from "@/lib/takedown";
import type { TakedownParty } from "@/lib/types";
import { getActionCopy } from "./action-copy";
import { useAdminData } from "./admin-data";

/** Chỉ tài liệu đang công khai mới có trang để mở. */
export function DocumentLink({ documentId }: { documentId: string }) {
  const { getDocument } = useAdminData();
  const document = getDocument(documentId);
  if (document?.status !== "published") {
    return (
      <Text as="p" display="block" color="secondary">
        {document === undefined
          ? "Người đăng đã xóa tài liệu này."
          : `Tài liệu ở trạng thái “${documentStatusLabels[document.status]}”, không có trang công khai để mở.`}
      </Text>
    );
  }
  return (
    <Link
      href={`/documents/${encodeURIComponent(documentId)}`}
      type="inherit"
      color="inherit"
      hasUnderline
      className="home-link"
    >
      Mở tài liệu
    </Link>
  );
}

function Fact({ term, detail }: { term: string; detail: string }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{detail}</dd>
    </div>
  );
}

/** Số giấy tờ che sẵn. Đổi hồ sơ thì component được tạo lại nên tự che. */
function IdNumber({ value }: { value: string }) {
  const [isShown, setIsShown] = useState(false);
  return (
    <div>
      <dt>Số giấy tờ</dt>
      <dd>
        <button
          type="button"
          aria-pressed={isShown}
          onClick={() => setIsShown(!isShown)}
          className="reveal-button"
        >
          {isShown ? `${stripSamplePrefix(value)}, che lại` : "Bấm để xem"}
        </button>
      </dd>
    </div>
  );
}

function PartyFacts({ party }: { party: TakedownParty }) {
  const facts = [
    ["Tên", party.name],
    ["Email", party.email],
    ["Điện thoại", party.phone],
    ["Địa chỉ", party.address],
    ["Giấy ủy quyền", party.authorization],
  ] as const;
  return (
    <>
      {facts.map(([term, value]) =>
        value === null ? null : (
          <Fact key={term} term={term} detail={stripSamplePrefix(value)} />
        ),
      )}
      {party.idNumber !== null && <IdNumber value={party.idNumber} />}
    </>
  );
}

function Uploader({ documentId }: { documentId: string }) {
  const { getDocument, getUser } = useAdminData();
  const uploader = getUser(getDocument(documentId)?.uploaderId ?? null);
  return (
    <section aria-labelledby="case-uploader" className="admin-card">
      <Heading level={3} id="case-uploader" className="admin-card-title">
        Người đăng
      </Heading>
      <dl className="fact-list">
        {uploader === undefined ? (
          <Fact term="Nickname" detail={deletedUserLabel} />
        ) : (
          <>
            <Fact term="Nickname" detail={uploader.nickname} />
            <Fact term="Trường" detail={schoolLabels[uploader.school]} />
            <Fact
              term="Tài khoản"
              detail={getAccountLabel(uploader, mockNow)}
            />
          </>
        )}
      </dl>
    </section>
  );
}

function CaseActions({
  item,
  onAction,
}: {
  item: TakedownCase;
  onAction: (action: TakedownAction) => void;
}) {
  const actions = getAllowedActions(item, mockNow);
  const deadline = getCounterDeadlineOf(item);
  const isRemoveLocked = actions.some(({ isLocked }) => isLocked);
  if (actions.length === 0) {
    return (
      <section aria-label="Xử lý hồ sơ" className="admin-card case-actions">
        <Text as="p" display="block">
          Hồ sơ đã đóng, không còn việc phải làm.
        </Text>
      </section>
    );
  }
  return (
    <section aria-label="Xử lý hồ sơ" className="admin-card case-actions">
      {actions.map(({ action, isLocked }) => {
        const { label, variant, confirm } = getActionCopy(action, item);
        return (
          <Button
            key={action}
            size="lg"
            variant={variant}
            label={label}
            isDisabled={isLocked}
            aria-describedby={isLocked ? "remove-lock" : undefined}
            aria-haspopup={confirm === undefined ? undefined : "dialog"}
            onClick={() => onAction(action)}
          />
        );
      })}
      {isRemoveLocked && deadline !== null && (
        <Text as="p" display="block" id="remove-lock">
          {item.status === "countered"
            ? `Phản đối không hợp lệ thì chỉ gỡ hẳn được sau ${formatDate(deadline)}, và phải ghi lý do.`
            : `Chỉ gỡ hẳn được sau ${formatDate(deadline)}, nếu không có phản đối hợp lệ.`}
        </Text>
      )}
      {isAuthorityCase(item) && (
        <Text as="p" display="block">
          Yêu cầu của cơ quan nhà nước phải xử lý trong 24 giờ
          {item.dueAt !== null && `, chậm nhất ${formatDateTime(item.dueAt)}`}.
          Hợp lệ thì gỡ hẳn ngay, không chờ phản đối.
        </Text>
      )}
    </section>
  );
}

export function CaseDetail({
  item,
  headingRef,
  onAction,
}: {
  item: TakedownCase;
  headingRef: Ref<HTMLHeadingElement>;
  onAction: (action: TakedownAction) => void;
}) {
  const { getDocumentTitle } = useAdminData();
  const { details, documentId } = item;
  const urgency = getCaseUrgency(item, mockNow);
  const sourceReportId = getSourceReportId(item.id);
  const counterNotice = details?.counterNotice ?? null;
  const missingDetails =
    sourceReportId === null
      ? "Bản xem thử không lưu nội dung, thông tin cá nhân và chứng cứ của hồ sơ mới gửi."
      : "Hồ sơ này mở từ một báo cáo vi phạm, nên không có thông tin bên yêu cầu.";

  return (
    <div className="case-detail">
      <div className="case-main">
        <section className="admin-card">
          <Heading
            ref={headingRef}
            level={2}
            tabIndex={-1}
            className="admin-document-title outline-none"
          >
            {getDocumentTitle(documentId)}
          </Heading>
          <p className="case-chips">
            <span className="admin-chip">
              {takedownStatusLabels[item.status]}
            </span>
            {urgency !== null && (
              <span data-tone={urgency.tone} className="admin-chip">
                {urgency.label}
              </span>
            )}
          </p>
          <Text as="p" display="block" wordBreak="break-word">
            {details === null
              ? missingDetails
              : stripSamplePrefix(details.reason)}
          </Text>
          <DocumentLink documentId={documentId} />
        </section>
        <section aria-labelledby="case-timeline" className="admin-card">
          <Heading level={3} id="case-timeline" className="admin-card-title">
            Tiến trình
          </Heading>
          <TakedownTimeline record={item} />
        </section>
        {details !== null && (
          <section aria-labelledby="case-evidence" className="admin-card">
            <Heading level={3} id="case-evidence" className="admin-card-title">
              Chứng cứ của bên yêu cầu
            </Heading>
            <EvidenceList files={details.evidence} />
          </section>
        )}
        {item.counteredAt !== null && (
          <section aria-labelledby="case-counter" className="admin-card">
            <Heading level={3} id="case-counter" className="admin-card-title">
              Phản đối của người đăng
            </Heading>
            {counterNotice === null ? (
              <Text as="p" display="block">
                Bản xem thử không lưu nội dung phản đối mới gửi.
              </Text>
            ) : (
              <>
                <Text as="p" display="block" wordBreak="break-word">
                  {stripSamplePrefix(counterNotice.statement)}
                </Text>
                <dl className="fact-list">
                  <PartyFacts party={counterNotice.party} />
                </dl>
                <EvidenceList files={counterNotice.evidence} />
              </>
            )}
            {item.counterRejection !== null && (
              <Text as="p" display="block" wordBreak="break-word">
                Không chấp nhận: {item.counterRejection}
              </Text>
            )}
          </section>
        )}
      </div>
      <div className="case-side">
        <CaseActions item={item} onAction={onAction} />
        <section aria-labelledby="case-requester" className="admin-card">
          <Heading level={3} id="case-requester" className="admin-card-title">
            Bên yêu cầu
          </Heading>
          <dl className="fact-list">
            <Fact term="Loại hồ sơ" detail={takedownTrackLabels[item.track]} />
            {sourceReportId === null && (
              <Fact
                term="Tư cách"
                detail={takedownRequesterTypeLabels[item.requesterType]}
              />
            )}
            {details !== null && <PartyFacts party={details.requester} />}
          </dl>
        </section>
        <Uploader documentId={documentId} />
      </div>
    </div>
  );
}
