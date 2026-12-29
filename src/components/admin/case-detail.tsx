"use client";

import { useState, type Ref } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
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
  officialUserLabel,
  documentStatusLabels,
  schoolLabels,
  takedownRequesterTypeLabels,
  takedownStatusLabels,
  takedownTrackLabels,
} from "@/lib/labels";
import { getCaseEmail } from "@/lib/case-email";
import {
  applyAction,
  getAllowedActions,
  getCounterDeadlineOf,
  isAuthorityCase,
  type TakedownAction,
} from "@/lib/takedown";
import type { DocumentStatus, TakedownParty } from "@/lib/types";
import { getActionCopy } from "./action-copy";
import { useAdminData } from "./admin-context";
import type { AdminCase } from "./admin-types";

/** Chỉ tài liệu đang công khai mới có trang để mở. */
export function DocumentLink({
  documentId,
  status,
}: {
  documentId: string;
  /** null khi người đăng đã xóa tài liệu. */
  status: DocumentStatus | null;
}) {
  if (status !== "published") {
    return (
      <Text as="p" display="block" color="secondary">
        {status === null
          ? "Người đăng đã xóa tài liệu này."
          : `Tài liệu ở trạng thái “${documentStatusLabels[status]}”, không có trang công khai để mở.`}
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

function Uploader({
  uploader,
  isOfficial,
}: Pick<AdminCase, "uploader" | "isOfficial">) {
  const { now } = useAdminData();
  return (
    <section aria-labelledby="case-uploader" className="admin-card">
      <Heading level={3} id="case-uploader" className="admin-card-title">
        Người đăng
      </Heading>
      <dl className="fact-list">
        {uploader === null ? (
          <Fact
            term="Nickname"
            detail={isOfficial ? officialUserLabel : deletedUserLabel}
          />
        ) : (
          <>
            <Fact term="Nickname" detail={uploader.nickname} />
            <Fact term="Trường" detail={schoolLabels[uploader.school]} />
            <Fact term="Tài khoản" detail={getAccountLabel(uploader, now)} />
          </>
        )}
      </dl>
    </section>
  );
}

/**
 * Thư soạn sẵn cho hai bên. Người quản trị tự gửi từ hộp thư của mình, vì
 * VNUDocs chưa gửi email tự động.
 */
function CaseEmails({ item }: { item: AdminCase }) {
  const { now, origin } = useAdminData();
  const canHide =
    item.status === "received" &&
    getAllowedActions(item, now).some(({ action }) => action === "hide");
  // Trước khi tạm ẩn thì soạn sẵn thư báo cho đúng việc sắp làm.
  const record = canHide
    ? { ...item, ...applyAction(item, "hide", now) }
    : item;
  const requesterEmail =
    typeof item.details === "string" ? null : item.details.requester.email;
  const emails = [
    {
      label: "Soạn thư cho bên yêu cầu",
      href: getCaseEmail(record, {
        party: "requester",
        to: requesterEmail,
        origin,
      }),
    },
    {
      label: "Soạn thư cho người đăng",
      href: getCaseEmail(record, {
        party: "uploader",
        to: item.uploader?.email ?? null,
        origin,
      }),
    },
  ].filter(({ href }) => href !== null);
  if (emails.length === 0) return null;
  return (
    <>
      <Text as="p" display="block">
        {item.notifiedAt === null
          ? "VNUDocs chưa gửi email tự động. Bạn tự gửi thư báo cho các bên."
          : `Đã ghi là đã báo cho các bên ngày ${formatDate(item.notifiedAt)}.`}
      </Text>
      {emails.map(({ label, href }) => (
        <Button key={label} size="lg" label={label} href={href ?? undefined} />
      ))}
    </>
  );
}

function CaseActions({
  item,
  isBusy,
  onAction,
}: {
  item: AdminCase;
  isBusy: boolean;
  onAction: (action: TakedownAction, isNotified: boolean) => void;
}) {
  const { now } = useAdminData();
  const [isNotified, setIsNotified] = useState(false);
  const actions = getAllowedActions(item, now);
  const canHide = actions.some(({ action }) => action === "hide");
  const deadline = getCounterDeadlineOf(item);
  const isRemoveLocked = actions.some(({ isLocked }) => isLocked);
  if (actions.length === 0) {
    return (
      <section aria-label="Xử lý hồ sơ" className="admin-card case-actions">
        <Text as="p" display="block">
          Hồ sơ đã đóng, không còn việc phải làm.
        </Text>
        <CaseEmails item={item} />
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
            isDisabled={isLocked || isBusy}
            aria-describedby={isLocked ? "remove-lock" : undefined}
            aria-haspopup={confirm === undefined ? undefined : "dialog"}
            onClick={() => onAction(action, isNotified)}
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
      <CaseEmails item={item} />
      {canHide && (
        <div className="setup-consents">
          <CheckboxInput
            label="Đã báo cho các bên"
            description="Được ghi vào hồ sơ khi bạn tạm ẩn."
            value={isNotified}
            onChange={setIsNotified}
          />
        </div>
      )}
    </section>
  );
}

export function CaseDetail({
  item,
  headingRef,
  isBusy,
  onAction,
}: {
  item: AdminCase;
  isBusy: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  onAction: (action: TakedownAction, isNotified: boolean) => void;
}) {
  const { now } = useAdminData();
  const { isFromReport } = item;
  const urgency = getCaseUrgency(item, now);
  /** null khi bản mẫu không lưu nội dung. */
  const details = typeof item.details === "string" ? null : item.details;
  const counterNotice = details?.counterNotice ?? null;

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
            {item.title}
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
            {typeof item.details === "string"
              ? item.details
              : stripSamplePrefix(item.details.reason)}
          </Text>
          <DocumentLink
            documentId={item.documentId}
            status={item.documentStatus}
          />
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
            <EvidenceList items={details.evidence} />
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
                <EvidenceList items={counterNotice.evidence} />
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
        <CaseActions item={item} isBusy={isBusy} onAction={onAction} />
        <section aria-labelledby="case-requester" className="admin-card">
          <Heading level={3} id="case-requester" className="admin-card-title">
            Bên yêu cầu
          </Heading>
          <dl className="fact-list">
            <Fact term="Loại hồ sơ" detail={takedownTrackLabels[item.track]} />
            {!isFromReport && (
              <Fact
                term="Tư cách"
                detail={takedownRequesterTypeLabels[item.requesterType]}
              />
            )}
            {details !== null && <PartyFacts party={details.requester} />}
          </dl>
        </section>
        <Uploader uploader={item.uploader} isOfficial={item.isOfficial} />
      </div>
    </div>
  );
}
