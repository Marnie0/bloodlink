import { adminClasses as ui, toneClasses as tones } from './adminClasses';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FileSearch, Search, X } from 'lucide-react';
import { formatDate, formatNumber, statusLabels, statusTones } from './adminData';
import { useAdminQuery } from './useAdminQuery';
import { useAdmin } from './AdminContext';

export function Badge({ status, tone, children }) {
  return (
    <span className={`${ui.badge} ${tones[tone || statusTones[status] || 'neutral']}`}>
      <span className={ui.dot} />
      {children || statusLabels[status]}
    </span>
  );
}
export function Panel({ title, aside, children, className = '' }) {
  return (
    <section className={`${ui.panel} ${className}`}>
      <div className={ui.panelHead}>
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
export function EmptyState({ title = 'لا توجد نتائج', text = 'جرّب كلمة بحث أخرى أو غيّر التصفية.' }) {
  return (
    <div className={ui.empty}>
      <FileSearch size={32} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
export function Filters({ query, onQuery, placeholder, status, onStatus, options, children }) {
  return (
    <div className={ui.filters}>
      <label className={ui.search}>
        <Search size={18} />
        <input
          type="search"
          maxLength={200}
          aria-label={placeholder}
          placeholder={placeholder}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </label>
      {options && (
        <label className={ui.selectLabel}>
          <span className={ui.sr}>تصفية حسب الحالة</span>
          <select value={status} onChange={(event) => onStatus(event.target.value)}>
            {options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {children}
    </div>
  );
}
export function DataTable({ rows, columns, caption, onPage, pagination, onRowClick }) {
  const pages = Math.max(1, pagination.totalPages);
  const current = pagination.page;
  const start = (current - 1) * pagination.limit;
  const visiblePages = Array.from(
    { length: Math.min(5, pages) },
    (_, i) => Math.min(Math.max(1, current - 2), Math.max(1, pages - 4)) + i,
  );
  return (
    <>
      <div className={ui.tableWrap}>
        <table className={ui.table}>
          <caption className={ui.sr}>{caption}</caption>
          <thead className={ui.tableHead}>
            <tr>
              {columns.map((column) => (
                <th key={column.label} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={ui.tableBody}>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={`${ui.tableRow} ${onRowClick ? ui.clickableRow : ''}`}
                onClick={
                  onRowClick
                    ? (event) => {
                        // Keep nested controls independent and allow copying text from a row.
                        if (event.target.closest('button, a, input, select, textarea, label')) return;
                        if (window.getSelection()?.isCollapsed === false) return;
                        // Restore focus to a real control when the dialog closes.
                        event.currentTarget.querySelector('button')?.focus({ preventScroll: true });
                        onRowClick(row);
                      }
                    : undefined
                }
              >
                {columns.map((column) => (
                  <td key={column.label} className={ui.tableCell}>
                    <span className={ui.tableLabel} aria-hidden="true">
                      {column.label}
                    </span>
                    <div className="min-w-0">{column.render(row)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <EmptyState />}
      </div>
      <div className={ui.pagination}>
        <span>
          {rows.length
            ? `عرض ${formatNumber(start + 1)}–${formatNumber(Math.min(start + rows.length, pagination.total))} من ${formatNumber(pagination.total)} سجل`
            : 'لا توجد سجلات'}
        </span>
        <div>
          <button
            className={ui.pageBtn}
            aria-label="الصفحة السابقة"
            disabled={current === 1}
            onClick={() => onPage(current - 1)}
          >
            <ChevronRight size={16} />
          </button>
          {visiblePages.map((number) => (
            <button
              className={ui.pageBtn}
              key={number}
              aria-label={`صفحة ${number}`}
              aria-current={current === number ? 'page' : undefined}
              onClick={() => onPage(number)}
            >
              {formatNumber(number)}
            </button>
          ))}
          <button
            className={ui.pageBtn}
            aria-label="الصفحة التالية"
            disabled={current === pages}
            onClick={() => onPage(current + 1)}
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
export function Modal({ title, subtitle, children, onClose, wide = false, busy = false }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const wasScrollLocked = document.body.classList.contains('overflow-hidden');
    element.showModal();
    // Start at the title so opening with a mouse does not highlight the close button.
    heading.current.focus({ preventScroll: true });
    document.body.classList.add('overflow-hidden');
    return () => {
      element.close();
      if (!wasScrollLocked) document.body.classList.remove('overflow-hidden');
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={`${ui.modal} ${wide ? ui.modalWide : ui.modalWidth}`}
      aria-labelledby="bl-admin-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className={ui.modalHead}>
        <div>
          <h2 ref={heading} tabIndex={-1} id="bl-admin-dialog-title">
            {title}
          </h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button type="button" className={ui.iconBtn} aria-label="إغلاق" disabled={busy} onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className={ui.modalBody}>{children}</div>
    </dialog>
  );
}
export function DecisionForm({
  options,
  onSubmit,
  noteLabel = 'ملاحظات المراجعة',
  noteHint = 'اكتب سبب القرار بوضوح ليظهر في سجل المراجعة.',
  onCancel,
  onRefresh,
}) {
  const [action, setAction] = useState(options[0].value);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const lock = useRef(false);
  const selected = options.find((option) => option.value === action);
  return (
    <form
      className={ui.decision}
      aria-busy={submitting}
      onSubmit={async (event) => {
        event.preventDefault();
        if (lock.current || note.trim().length < 5 || note.trim().length > 2000) return;
        lock.current = true;
        setSubmitting(true);
        setError(null);
        try {
          await onSubmit(action, note.trim());
        } catch (cause) {
          setError(cause);
        } finally {
          lock.current = false;
          setSubmitting(false);
        }
      }}
    >
      <h3>قرار المراجعة</h3>
      <div className={ui.decisions}>
        {options.map((option) => (
          <label className={`${ui.choice} ${action === option.value ? ui.selected : ''}`} key={option.value}>
            <input
              disabled={submitting}
              type="radio"
              name="decision"
              value={option.value}
              checked={action === option.value}
              onChange={() => setAction(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <label className={ui.field}>
        {noteLabel} <span className={ui.required}>*</span>
        <textarea
          required
          minLength={5}
          maxLength={2000}
          disabled={submitting}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="اكتب السبب هنا…"
          rows={3}
          aria-describedby="bl-admin-note-hint"
        />
      </label>
      <p id="bl-admin-note-hint" className={ui.hint}>
        {noteHint} خمسة أحرف على الأقل.
      </p>
      {error && <ErrorState error={error} onRetry={onRefresh} retryLabel="تحديث التفاصيل" />}
      <div className={ui.actions}>
        <button
          type="submit"
          className={`${ui.btn} ${['banned', 'rejected'].includes(action) ? ui.btnDanger : ui.btnPrimary}`}
          disabled={submitting || note.trim().length < 5 || note.trim().length > 2000}
        >
          <Check size={17} />
          {submitting ? 'جاري حفظ القرار…' : selected.confirm || 'تأكيد القرار'}
        </button>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnOutline}`}
          disabled={submitting}
          onClick={onCancel}
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}
export function Details({ items }) {
  return (
    <dl className={ui.details}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || 'غير متاح'}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ReviewNote({ item }) {
  return (
    <div className={ui.reviewNote}>
      <Badge status={item.status} />
      <p>{item.note || 'تمت مراجعة هذا الطلب.'}</p>
      {item.reviewedAt && <small>تاريخ القرار: {formatDate(item.reviewedAt, true)}</small>}
    </div>
  );
}
export function DocumentPreview({ item }) {
  const [failed, setFailed] = useState(false);
  let url;
  try {
    const parsed = new URL(item.documentUrl);
    if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password)
      url = parsed.href;
  } catch {
    /* Missing or unsupported document URL: show an honest empty state. */
  }
  const pdf = url && /\.pdf(?:$|[?#])/i.test(url);
  return (
    <div className={ui.documentArea}>
      <div className={ui.documentLabel}>
        <span>معاينة المستند المرفوع</span>
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className={ui.textLink}>
            فتح المستند
          </a>
        )}
      </div>
      {!url ? (
        <EmptyState title="المستند غير متاح" text="لم يوفّر الخادم رابطًا صالحًا لهذا المستند." />
      ) : pdf ? (
        <>
          <iframe
            title="معاينة المستند المرفوع"
            src={url}
            sandbox=""
            className="border-line bg-surface h-[480px] w-full rounded-lg border max-[600px]:h-[360px]"
          />
          <p className={ui.hint}>إذا لم تظهر المعاينة، استخدم «فتح المستند».</p>
        </>
      ) : failed ? (
        <EmptyState
          title="تعذّرت معاينة المستند"
          text="استخدم رابط فتح المستند للتحقق منه؛ لا تعتمد الورقة قبل مراجعتها."
        />
      ) : (
        <img
          src={url}
          alt="المستند المرفوع للمراجعة"
          onError={() => setFailed(true)}
          className="max-h-[600px] w-full rounded-lg object-contain"
        />
      )}
    </div>
  );
}

export function LoadingState() {
  return (
    <div
      role="status"
      aria-label="جاري تحميل البيانات"
      className="text-ink-3 flex min-h-48 items-center justify-center gap-3 p-6"
    >
      <span className="loading loading-spinner loading-sm" />
      جاري تحميل البيانات…
    </div>
  );
}

export function ErrorState({ error, onRetry, retryLabel = 'إعادة المحاولة' }) {
  return (
    <div
      role="alert"
      className="border-crimson/25 bg-crimson-lt text-crimson-ink my-3 rounded-xl border p-4 text-sm"
    >
      <p>{error.message}</p>
      {error.details && (
        <p className="mt-2 text-xs break-words" dir="auto">
          {error.details}
        </p>
      )}
      {onRetry && (
        <button type="button" className={`${ui.btn} ${ui.btnOutline} ${ui.btnSmall} mt-3`} onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function QueryState({ query, children }) {
  if (query.loading) return <LoadingState />;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refresh} />;
  return query.data ? children : null;
}

export function RecordDialog({ resource, id, title, wide = false, onClose, children }) {
  const record = useAdminQuery(resource, { id });
  const { pending } = useAdmin();
  return (
    <Modal
      title={title}
      subtitle={record.data?.reference || id}
      wide={wide}
      onClose={onClose}
      busy={pending.includes(`${resource}:${id}`)}
    >
      <QueryState query={record}>{record.data && children(record.data, record.refresh)}</QueryState>
    </Modal>
  );
}

export function ReviewButton({ onClick, children = 'مراجعة' }) {
  return (
    <button
      type="button"
      className={`${ui.btn} ${ui.btnOutline} ${ui.btnSmall}`}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        onClick();
      }}
    >
      {children}
      <ArrowLeft size={15} />
    </button>
  );
}
