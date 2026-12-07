// What one row in "طلباتي" shows: the status tag, the next action, and its filter group.
// The button is whatever this request needs next, so only "confirm" gets the red primary button.
export function requestState(request) {
  const code = request.referenceCode;

  if (request.status === 'approved' && request.awaitingConfirmation > 0) {
    return {
      group: 'awaiting',
      tag: { tone: 'warn', label: 'بانتظار تأكيدك' },
      action: { label: 'تأكيد التبرع', to: `/requests/${code}/confirm`, variant: 'primary' },
    };
  }

  if (request.status === 'approved') {
    const full = request.pledgedUnits >= request.units;
    return {
      group: 'active',
      tag: full
        ? { tone: 'ok', label: 'اكتملت الوحدات' }
        : { tone: 'ok', label: 'نشط · يبحث عن متبرعين', live: true },
      action: { label: 'متابعة الطلب', to: `/requests/${code}`, variant: 'line' },
    };
  }

  if (request.status === 'pending') {
    return {
      group: 'active',
      tag: { tone: 'info', label: 'الورقة قيد المراجعة' },
      action: { label: 'عرض الطلب', to: `/requests/${code}`, variant: 'line' },
    };
  }

  const closedTags = {
    completed: { tone: 'grey', label: '✓ مكتمل · مغلق' },
    rejected: { tone: 'err', label: 'مرفوض' },
    cancelled: { tone: 'grey', label: 'ملغى' },
  };

  return {
    group: 'closed',
    tag: closedTags[request.status] ?? { tone: 'grey', label: request.status },
    action: { label: 'التفاصيل', to: `/requests/${code}`, variant: 'ghost' },
  };
}
