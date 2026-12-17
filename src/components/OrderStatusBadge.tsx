import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { OrderStatus } from '@/src/types/marketplace';
import {
  getTimelineStepIndex,
  ORDER_STATUS_STYLES,
  ORDER_TIMELINE_STEPS,
} from '@/src/utils/orders';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const style = ORDER_STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap ${style.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dotClass}`} />
      <span>{status}</span>
    </span>
  );
}

export function OrderLifecycleTracker({
  status,
  hasAssignedRider = false,
}: {
  status: OrderStatus;
  hasAssignedRider?: boolean;
}) {
  if (status === 'Rejected' || status === 'Cancelled') {
    return (
      <div
        className={`rounded-xl border p-3.5 flex items-center gap-2.5 text-xs font-medium ${
          status === 'Rejected'
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-stone-100 border-stone-200 text-stone-700'
        }`}
      >
        <XCircle className="w-4 h-4 shrink-0" />
        <span>
          {status === 'Rejected'
            ? 'This order was rejected by the vendor.'
            : 'This order was cancelled by you while pending.'}
        </span>
      </div>
    );
  }

  const currentIdx = getTimelineStepIndex(status, hasAssignedRider);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        {ORDER_TIMELINE_STEPS.map((step, idx) => {
          const isReached = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={step.key} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  isReached ? 'bg-[#14532D]' : 'bg-stone-200'
                }`}
              />
              <p
                className={`text-[10px] leading-tight hidden sm:block ${
                  isCurrent
                    ? 'font-semibold text-[#14532D]'
                    : isReached
                      ? 'font-medium text-stone-700'
                      : 'text-stone-400'
                }`}
              >
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
      <div className="sm:hidden flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
        {status === 'Delivered' ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Clock className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          Step {Math.max(1, currentIdx + 1)} of {ORDER_TIMELINE_STEPS.length}: {status}
        </span>
      </div>
    </div>
  );
}
