import { adminClasses as ui } from './adminClasses';
import { useSearchParams } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useAdmin } from './AdminContext';
import {
  Badge,
  DataTable,
  DecisionForm,
  Details,
  Filters,
  Panel,
  ReviewButton,
  ReviewNote,
  DocumentPreview,
  QueryState,
  RecordDialog,
} from './AdminUI';
import { formatDate, formatNumber } from './adminData';
import { useAdminList } from './useAdminQuery';

export default function AdminPapersPage() {
  const { overview, decide } = useAdmin();
  const list = useAdminList('papers');
  const { query, status, type, page, setQuery, setStatus, setType, setPage } = list;
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('review');
  const rows = list.data?.items || [];
  const close = () => setParams({}, { replace: true });
  const columns = [
    {
      label: 'الطلب / صاحب الورقة',
      render: (item) => (
        <>
          <b>{item.name}</b>
          <span className={ui.ref}>{item.reference}</span>
        </>
      ),
    },
    {
      label: 'المستند',
      render: (item) => (
        <>
          <span>{item.type}</span>
          <small>{item.hospital}</small>
        </>
      ),
    },
    { label: 'الفصيلة', render: (item) => <span className={ui.blood}>{item.blood}</span> },
    {
      label: 'سبب المراجعة',
      render: (item) => (
        <>
          <span className={ui.tableIssue}>{item.issue}</span>
          {item.urgent && <Badge tone="danger">عاجل</Badge>}
        </>
      ),
    },
    { label: 'الحالة', render: (item) => <Badge status={item.status} /> },
    {
      label: 'الإجراء',
      render: (item) => (
        <ReviewButton onClick={() => setParams({ review: item.id })}>
          {item.status === 'pending' ? 'مراجعة' : 'التفاصيل'}
        </ReviewButton>
      ),
    },
  ];
  return (
    <>
      <div className={ui.inlineNotice}>
        <Info size={20} />
        <p>
          الأوراق هنا تحتاج إلى مراجعة بشرية. القبول يمنح علامة <b>«ورقة تبدو سليمة»</b>، ولا يُعد تأكيدًا من
          المستشفى.
        </p>
      </div>
      <Panel
        title="قائمة الأوراق"
        aside={
          <Badge tone="neutral">
            {formatNumber(overview.data?.needsAttention.pendingPapers)} بانتظار المراجعة
          </Badge>
        }
      >
        <Filters
          query={query}
          onQuery={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="ابحث بالاسم أو الرقم المرجعي…"
          status={status}
          onStatus={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            ['pending', 'بانتظار المراجعة'],
            ['all', 'كل الحالات'],
            ['approved', 'المقبولة'],
            ['rejected', 'المرفوضة'],
          ]}
        >
          <label className={ui.selectLabel}>
            <span className={ui.sr}>نوع المستند</span>
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">كل المستندات</option>
              <option value="blood_request">طلبات الدم</option>
              <option value="blood_certificate">شهادات الفصيلة</option>
            </select>
          </label>
        </Filters>
        <QueryState query={list}>
          <DataTable
            rows={rows}
            pagination={list.data?.pagination}
            columns={columns}
            caption="الأوراق التي تحتاج إلى مراجعة يدوية وسجل القرارات"
            page={page}
            onPage={setPage}
            onRowClick={(item) => setParams({ review: item.id })}
          />
        </QueryState>
      </Panel>
      <p className={ui.bottomHint}>المستندات مخصّصة للمراجعة الإدارية؛ قبول الورقة لا يُعد تحققًا طبيًا.</p>
      {selectedId && (
        <RecordDialog resource="papers" id={selectedId} wide title="مراجعة الورقة" onClose={close}>
          {(selected, refreshDetails) => (
            <div className={ui.reviewGrid}>
              <DocumentPreview key={selected.documentUrl} item={selected} />
              <div>
                <div className={ui.modalSectionTitle}>
                  <h3>بيانات الطلب</h3>
                  <Badge status={selected.status} />
                </div>
                <Details
                  items={[
                    ['صاحب الورقة', selected.name],
                    ['نوع المستند', selected.type],
                    ['المستشفى', selected.hospital],
                    ['تاريخ الإرسال', formatDate(selected.date)],
                  ]}
                />
                <div className={`${ui.inlineNotice} ${ui.noticeWarn}`}>
                  <Info size={18} />
                  <p>{selected.issue}</p>
                </div>
                {selected.status === 'pending' ? (
                  <DecisionForm
                    key={selected.id}
                    options={[
                      { value: 'approved', label: 'قبول الورقة', confirm: 'قبول — ورقة تبدو سليمة' },
                      { value: 'rejected', label: 'رفض وطلب صورة أوضح', confirm: 'تأكيد رفض الورقة' },
                    ]}
                    onSubmit={async (action, note) => {
                      await decide('papers', selected.id, action, note);
                      list.refresh();
                      close();
                    }}
                    onCancel={close}
                    onRefresh={() => {
                      refreshDetails();
                      list.refresh();
                      overview.refresh();
                    }}
                    noteHint="عند الرفض، وضّح البيانات المطلوب استكمالها أو إعادة تصويرها."
                  />
                ) : (
                  <ReviewNote item={selected} />
                )}
              </div>
            </div>
          )}
        </RecordDialog>
      )}
    </>
  );
}
