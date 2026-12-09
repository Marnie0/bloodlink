// What one row in "طلباتي" shows: the status tag, the next action, and its filter group.
// The button is whatever this request needs next, so only "confirm" gets the red primary button.
export function requestState(request) {
  const code = request.referenceCode;
  // the server doesn't close a request at its deadline by itself, so check it here too (FR-15)
  const deadlinePassed = new Date(request.neededBy) <= new Date();

  // a donor said "I donated" and waits for me, even after the deadline
  if (request.awaitingConfirmation > 0) {
    return {
      group: 'awaiting',
      tag: { tone: 'warn', label: 'بانتظار تأكيدك' },
      action: { label: 'تأكيد التبرع', to: `/requests/${code}/confirm`, variant: 'primary' },
    };
  }

  if (request.status === 'approved' && !deadlinePassed) {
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
    rejected: { tone: 'err', label: 'لم تُقبل الورقة' },
    cancelled: { tone: 'grey', label: 'ملغى' },
    expired: { tone: 'grey', label: 'انتهت المهلة' },
  };
  const closed = request.status === 'approved' ? 'expired' : request.status; // approved + deadline passed

  return {
    group: 'closed',
    tag: closedTags[closed] ?? { tone: 'grey', label: 'مغلق' },
    action: { label: 'التفاصيل', to: `/requests/${code}`, variant: 'ghost' },
  };
}
