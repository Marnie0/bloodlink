import { Link } from 'react-router-dom';
import BloodTypeChip from '@/components/ui/BloodTypeChip';
import LiveDot from '@/components/ui/LiveDot';
import Ltr from '@/components/ui/Ltr';
import { buttonClass, tagClass } from '@/pages/donor/donorStyles';
import { requestState } from '../requestState';

// Same table as the donor's "الطلبات القريبة": a grid on desktop, one card per request on mobile.
const columnsWidth = 'md:grid-cols-[1.4fr_.55fr_1.6fr_.8fr_1.3fr_.9fr_1fr]';
const columnTitles = ['الرقم المرجعي', 'الفصيلة', 'المستشفى', 'الوحدات', 'الحالة', 'تاريخ الطلب', ''];

const cellClass =
  'relative flex min-h-10 flex-col justify-center border-b border-line-2 py-[11px] pe-3 ps-[124px] before:absolute before:start-3 before:top-3 before:w-[104px] before:text-[0.76rem] before:leading-normal before:font-semibold before:text-ink-3 before:content-[attr(data-label)] md:min-h-0 md:ps-3 md:before:hidden';

// Local date (not UTC), so a request sent at 1 AM in Cairo shows the right day
const dateFormat = new Intl.DateTimeFormat('en-GB');

export default function MyRequestsTable({ requests }) {
  return (
    <div className="rounded-b-card overflow-x-auto text-[0.86rem]">
      <div
        className={`bg-navy hidden text-[0.8rem] font-medium whitespace-nowrap text-white md:grid ${columnsWidth}`}
      >
        {columnTitles.map((title, index) => (
          <div key={index} className="px-3 py-2.5 text-start">
            {index === columnTitles.length - 1 ? <span className="sr-only">الإجراء</span> : title}
          </div>
        ))}
      </div>

      <div className="max-md:p-3">
        {requests.map((request) => {
          const { tag, action } = requestState(request);
          const isUrgent = ['urgent', 'critical'].includes(request.urgency);
          const pledgedPercent = Math.min(100, (request.pledgedUnits / request.units) * 100);

          return (
            <div
              key={request.id}
              className={`md:even:bg-surface-2 md:hover:bg-teal-lt max-md:rounded-tile max-md:border-line max-md:bg-surface max-md:mb-2.5 max-md:overflow-hidden max-md:border md:grid [&:last-child>div]:border-b-0 ${columnsWidth}`}
            >
              <div data-label="الرقم المرجعي" className={cellClass}>
                <div>
                  <Ltr bold>{request.referenceCode}</Ltr>
                </div>
                {isUrgent && (
                  <div className="mt-1">
                    <span className={tagClass('err')}>
                      <LiveDot />
                      عاجل
                    </span>
                  </div>
                )}
              </div>

              <div data-label="الفصيلة" className={cellClass}>
                <div>
                  <BloodTypeChip type={request.bloodType} solid={isUrgent} />
                </div>
              </div>

              <div data-label="المستشفى" className={cellClass}>
                <div>
                  <b>{request.hospital.name}</b>
                  <br />
                  <small className="text-ink-3">{request.hospital.area}</small>
                </div>
              </div>

              <div data-label="الوحدات" className={cellClass}>
                <div>
                  <Ltr>
                    {request.pledgedUnits}/{request.units}
                  </Ltr>
                </div>
                <progress
                  className="progress bg-line-2 text-crimson [&::-moz-progress-bar]:bg-urgent [&::-webkit-progress-value]:bg-urgent [&::-webkit-progress-bar]:bg-line-2 mt-[5px] block h-[5px] w-20 rounded-full"
                  value={pledgedPercent}
                  max="100"
                  aria-label={`${request.pledgedUnits} من ${request.units}`}
                />
              </div>

              <div data-label="الحالة" className={cellClass}>
                <div>
                  <span className={tagClass(tag.tone)}>
                    {tag.live && <LiveDot />}
                    {tag.label}
                  </span>
                </div>
              </div>

              <div data-label="تاريخ الطلب" className={cellClass}>
                <div>
                  <Ltr>{dateFormat.format(new Date(request.createdAt))}</Ltr>
                </div>
              </div>

              <div data-label="الإجراء" className={cellClass}>
                <div>
                  <Link to={action.to} className={buttonClass(action.variant, 'sm')}>
                    {action.label}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
