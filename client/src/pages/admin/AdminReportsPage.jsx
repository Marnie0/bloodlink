import { adminClasses as ui } from './adminClasses';
import { useState } from 'react';
import { Flag, ShieldBan } from 'lucide-react';
import { useAdmin } from './AdminContext';
import {
  Badge,
  DataTable,
  DecisionForm,
  Details,
  Filters,
  Modal,
  Panel,
  ReviewButton,
  ReviewNote,
  QueryState,
  RecordDialog,
} from './AdminUI';
import { formatDate, formatNumber } from './adminData';
import { useAdminList } from './useAdminQuery';

export default function AdminReportsPage() {
  const { overview, decide, unban, pending } = useAdmin();
  const [tab, setTab] = useState('reports');
  const list = useAdminList(tab === 'reports' ? 'reports' : 'bans', 'open');
  const { query, status, page, setQuery, setStatus, setPage } = list;
  const [selectedId, setSelectedId] = useState(null);
  const [bannedUser, setBannedUser] = useState(null);
  const rows = list.data?.items || [];
  const reportColumns = [
    {
      label: 'البلاغ',
      render: (item) => (
        <>
          <b>{item.subject}</b>
          <span className={ui.ref}>{item.reference}</span>
        </>
      ),
    },
    {
      label: 'الحساب المُبلّغ عنه',
      render: (item) => (
        <>
          <span>{item.account}</span>
          <span className={ui.ref}>{item.userId}</span>
        </>
      ),
    },
    {
      label: 'الأولوية',
      render: (item) => (
        <Badge tone={item.priority === 'high' ? 'danger' : 'neutral'}>
          {item.priority === 'high' ? 'مرتفعة' : 'عادية'}
        </Badge>
      ),
    },
    { label: 'تاريخ البلاغ', render: (item) => formatDate(item.date) },
    { label: 'الحالة', render: (item) => <Badge status={item.status} /> },
    {
      label: 'الإجراء',
      render: (item) => (
        <ReviewButton onClick={() => setSelectedId(item.id)}>
          {item.status === 'open' ? 'مراجعة' : 'التفاصيل'}
        </ReviewButton>
      ),
    },
  ];
  const bannedColumns = [
    {
      label: 'الحساب',
      render: (item) => (
        <>
          <b>{item.name}</b>
          <span className={ui.ref}>{item.reference}</span>
        </>
      ),
    },
    { label: 'سبب الحظر', render: (item) => <span className={ui.tableIssue}>{item.reason}</span> },
    { label: 'تاريخ الحظر', render: (item) => formatDate(item.date) },
    { label: 'الحالة', render: () => <Badge tone="danger">محظور حاليًا</Badge> },
    {
      label: 'الإجراء',
      render: (item) => <ReviewButton onClick={() => setBannedUser(item)}>إلغاء الحظر</ReviewButton>,
    },
  ];
  function changeTab(value) {
    setTab(value);
    setQuery('');
    setPage(1);
  }
  return (
    <>
      <div className={ui.tabs} role="group" aria-label="عرض البلاغات أو الحسابات المحظورة">
        <button aria-pressed={tab === 'reports'} onClick={() => changeTab('reports')}>
          <Flag size={18} /> البلاغات <span>{formatNumber(overview.data?.statistics.openReports)}</span>
        </button>
        <button aria-pressed={tab === 'banned'} onClick={() => changeTab('banned')}>
          <ShieldBan size={18} /> الحسابات المحظورة{' '}
          <span>{formatNumber(overview.data?.statistics.bannedUsers)}</span>
        </button>
      </div>
      <Panel
        title={tab === 'reports' ? 'بلاغات المستخدمين' : 'الحسابات المحظورة'}
        aside={<Badge tone="neutral">{formatNumber(list.data?.pagination.total)} سجلات</Badge>}
      >
        {tab === 'reports' ? (
          <Filters
            query={query}
            onQuery={(value) => {
              setQuery(value);
              setPage(1);
            }}
            placeholder="ابحث بالبلاغ أو اسم الحساب…"
            status={status}
            onStatus={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={[
              ['open', 'البلاغات المفتوحة'],
              ['all', 'كل البلاغات'],
              ['dismissed', 'المحفوظة'],
              ['warned', 'تم التنبيه'],
              ['banned', 'انتهت بالحظر'],
            ]}
          />
        ) : (
          <Filters
            query={query}
            onQuery={(value) => {
              setQuery(value);
              setPage(1);
            }}
            placeholder="ابحث في الحسابات المحظورة…"
          />
        )}
        <QueryState query={list}>
          <DataTable
            rows={rows}
            pagination={list.data?.pagination}
            columns={tab === 'reports' ? reportColumns : bannedColumns}
            caption={tab === 'reports' ? 'البلاغات وحالة معالجتها' : 'الحسابات المحظورة حاليًا'}
            page={page}
            onPage={setPage}
            onRowClick={(item) => (tab === 'reports' ? setSelectedId(item.id) : setBannedUser(item))}
          />
        </QueryState>
      </Panel>
      <p className={ui.bottomHint}>
        راجع التفاصيل قبل اتخاذ القرار. إلغاء الحظر لا يغيّر قرار البلاغ السابق، ويُسجّل كإجراء مستقل.
      </p>
      {selectedId && (
        <RecordDialog
          resource="reports"
          id={selectedId}
          title="مراجعة البلاغ"
          onClose={() => setSelectedId(null)}
        >
          {(selected, refreshDetails) => (
            <>
              <div className={ui.modalSectionTitle}>
                <h3>{selected.subject}</h3>
                <Badge status={selected.status} />
              </div>
              <Details
                items={[
                  ['الحساب المُبلّغ عنه', `${selected.account} · ${selected.userId}`],
                  ['مقدّم البلاغ', selected.reporter],
                  ['الطلب المرتبط', <bdi key="req">{selected.request}</bdi>],
                  ['التصنيف', selected.category],
                  ['التاريخ', formatDate(selected.date)],
                ]}
              />
              <div className={ui.evidence}>
                <h3>وصف البلاغ</h3>
                <p>{selected.details}</p>
                <h3>الأدلة والمعلومات المتاحة</h3>
                <blockquote>{selected.evidence}</blockquote>
              </div>
              {selected.status === 'open' ? (
                <DecisionForm
                  key={selected.id}
                  options={[
                    { value: 'dismissed', label: 'حفظ البلاغ', confirm: 'حفظ البلاغ دون إجراء' },
                    { value: 'warned', label: 'تسجيل تنبيه للحساب', confirm: 'تأكيد تسجيل التنبيه' },
                    { value: 'banned', label: 'حظر الحساب', confirm: 'تأكيد حظر الحساب' },
                  ]}
                  onSubmit={async (action, note) => {
                    await decide('reports', selected.id, action, note);
                    list.refresh();
                    setSelectedId(null);
                  }}
                  onCancel={() => setSelectedId(null)}
                  onRefresh={() => {
                    refreshDetails();
                    list.refresh();
                    overview.refresh();
                  }}
                  noteHint="التنبيه يُسجّل في الحساب؛ لا يعني إرسال إشعار للمستخدم."
                />
              ) : (
                <ReviewNote item={selected} />
              )}
            </>
          )}
        </RecordDialog>
      )}
      {bannedUser && (
        <Modal
          title="إلغاء حظر الحساب"
          subtitle={bannedUser.name}
          onClose={() => setBannedUser(null)}
          busy={pending.includes(`bans:${bannedUser.id}`)}
        >
          <p>سبب الحظر الحالي: {bannedUser.reason}</p>
          <DecisionForm
            options={[{ value: 'unban', label: 'السماح للحساب بالعودة', confirm: 'تأكيد إلغاء الحظر' }]}
            noteLabel="سبب إلغاء الحظر"
            onSubmit={async (_, reason) => {
              await unban(bannedUser.id, reason);
              list.refresh();
              setBannedUser(null);
            }}
            onCancel={() => setBannedUser(null)}
          />
        </Modal>
      )}
    </>
  );
}
