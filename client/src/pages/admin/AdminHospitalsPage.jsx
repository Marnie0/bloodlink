import { adminClasses as ui, toneClasses as tones } from './adminClasses';
import { useState } from 'react';
import { Building2, CheckCircle2, Clock3 } from 'lucide-react';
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

export default function AdminHospitalsPage() {
  const { decide } = useAdmin();
  const list = useAdminList('hospitals');
  const { query, status, page, setQuery, setStatus, setPage } = list;
  const [selectedId, setSelectedId] = useState(null);
  const rows = list.data?.items || [];
  const columns = [
    {
      label: 'المستشفى',
      render: (item) => (
        <div className={ui.hospitalCell}>
          <span className={ui.hospitalIcon}>
            <Building2 size={21} />
          </span>
          <div>
            <b>{item.name}</b>
            <span className={ui.ref}>{item.reference}</span>
          </div>
        </div>
      ),
    },
    { label: 'المنطقة', render: (item) => item.area },
    {
      label: 'مسؤول التواصل',
      render: (item) => (
        <>
          <span>{item.contact}</span>
          <small>
            <bdi>{item.email}</bdi>
          </small>
        </>
      ),
    },
    { label: 'تاريخ التقديم', render: (item) => formatDate(item.date) },
    {
      label: 'الحالة',
      render: (item) => (
        <Badge status={item.status}>{item.status === 'approved' ? 'معتمد' : undefined}</Badge>
      ),
    },
    {
      label: 'الإجراء',
      render: (item) => (
        <ReviewButton onClick={() => setSelectedId(item.id)}>
          {item.status === 'pending' ? 'مراجعة الطلب' : 'التفاصيل'}
        </ReviewButton>
      ),
    },
  ];
  return (
    <>
      <div className={ui.hospitalSummary}>
        {[
          {
            icon: Clock3,
            label: 'طلبات بانتظار المراجعة',
            count: list.data?.statistics?.pending,
            tone: 'warn',
          },
          {
            icon: CheckCircle2,
            label: 'مستشفيات معتمدة',
            count: list.data?.statistics?.approved,
            tone: 'ok',
          },
          {
            icon: Building2,
            label: 'إجمالي طلبات الشراكة',
            count: list.data?.statistics?.total,
            tone: 'info',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label}>
              <span className={`${ui.iconTile} ${tones[stat.tone]}`}>
                <Icon size={22} />
              </span>
              <span>
                <strong>{formatNumber(stat.count)}</strong>
                <small>{stat.label}</small>
              </span>
            </div>
          );
        })}
      </div>
      <Panel title="المستشفيات وطلبات الانضمام" aside={<Badge tone="neutral">شراكة من أجل الحياة</Badge>}>
        <Filters
          query={query}
          onQuery={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="ابحث بالمستشفى أو المنطقة…"
          status={status}
          onStatus={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            ['pending', 'بانتظار المراجعة'],
            ['all', 'كل المستشفيات'],
            ['approved', 'المستشفيات المعتمدة'],
            ['rejected', 'الطلبات المرفوضة'],
          ]}
        />
        <QueryState query={list}>
          <DataTable
            rows={rows}
            pagination={list.data?.pagination}
            columns={columns}
            caption="طلبات شراكة المستشفيات وحالة اعتمادها"
            page={page}
            onPage={setPage}
            onRowClick={(item) => setSelectedId(item.id)}
          />
        </QueryState>
      </Panel>
      <p className={ui.bottomHint}>اعتماد المستشفى يفعّل حسابها المرتبط وفقًا لحالته وقواعد الخادم.</p>
      {selectedId && (
        <RecordDialog
          resource="hospitals"
          id={selectedId}
          wide
          title="مراجعة طلب الشراكة"
          onClose={() => setSelectedId(null)}
        >
          {(selected, refreshDetails) => (
            <div className={ui.reviewGrid}>
              <DocumentPreview key={selected.documentUrl} item={selected} />
              <div>
                <div className={ui.modalSectionTitle}>
                  <h3>بيانات المنشأة</h3>
                  <Badge status={selected.status} />
                </div>
                <Details
                  items={[
                    ['المستشفى', selected.name],
                    ['العنوان', selected.address || selected.area],
                    ['مسؤول التواصل', selected.contact],
                    ['البريد الإلكتروني', <bdi key="email">{selected.email}</bdi>],
                    ['الهاتف', <bdi key="phone">{selected.phone}</bdi>],
                    ['رقم الترخيص', <bdi key="lic">{selected.license}</bdi>],
                  ]}
                />
                {selected.status === 'pending' ? (
                  <DecisionForm
                    key={selected.id}
                    options={[
                      { value: 'approved', label: 'اعتماد المستشفى', confirm: 'تأكيد اعتماد الشراكة' },
                      { value: 'rejected', label: 'رفض الطلب', confirm: 'تأكيد رفض الطلب' },
                    ]}
                    onSubmit={async (action, note) => {
                      await decide('hospitals', selected.id, action, note);
                      list.refresh();
                      setSelectedId(null);
                    }}
                    onCancel={() => setSelectedId(null)}
                    onRefresh={() => {
                      refreshDetails();
                      list.refresh();
                    }}
                    noteHint="دوّن نتيجة مراجعة الترخيص وبيانات المنشأة ومسؤول التواصل."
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
