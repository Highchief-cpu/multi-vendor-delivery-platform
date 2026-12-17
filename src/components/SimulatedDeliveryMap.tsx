import React, { useMemo, useState } from 'react';
import { Bike, Flag, MapPin, Navigation, Store } from 'lucide-react';
import { Order, OrderStatus } from '@/src/types/marketplace';

interface SimulatedDeliveryMapProps {
  order: Order;
  allowSimulatedNudge?: boolean;
}

function getBaseProgressForStatus(status: OrderStatus): {
  progress: number;
  caption: string;
} {
  switch (status) {
    case 'Assigned':
      return {
        progress: 6,
        caption: 'Courier assigned — awaiting rider acceptance',
      };
    case 'Accepted':
      return {
        progress: 16,
        caption: 'Rider accepted — heading to vendor pickup point',
      };
    case 'Arrived at Pickup':
      return {
        progress: 26,
        caption: 'Rider arrived at vendor pickup location',
      };
    case 'Picked Up':
      return {
        progress: 42,
        caption: 'Order collected — departing vendor storefront',
      };
    case 'On the Way':
      return {
        progress: 72,
        caption: 'Rider en route along simulated neighbourhood route',
      };
    case 'Delivered':
      return {
        progress: 100,
        caption: 'Arrived at customer delivery pin — order delivered',
      };
    default:
      return {
        progress: 0,
        caption: 'Waiting for rider assignment',
      };
  }
}

/**
 * Evaluates a quadratic Bezier point at t in [0, 1] matching the SVG route curve:
 * Start (64, 156) -> Control (260, 44) -> End (476, 118)
 */
function sampleRoutePoint(progressPct: number): { x: number; y: number } {
  const t = Math.min(1, Math.max(0, progressPct / 100));
  const u = 1 - t;
  const p0 = { x: 64, y: 156 };
  const p1 = { x: 260, y: 44 };
  const p2 = { x: 476, y: 118 };

  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
  return { x, y };
}

export function SimulatedDeliveryMap({
  order,
  allowSimulatedNudge = false,
}: SimulatedDeliveryMapProps) {
  const statusInfo = useMemo(() => getBaseProgressForStatus(order.status), [order.status]);
  const [nudgeOffset, setNudgeOffset] = useState(0);

  const effectiveProgress = useMemo(() => {
    if (!allowSimulatedNudge || order.status !== 'On the Way') {
      return statusInfo.progress;
    }
    return Math.min(94, Math.max(48, statusInfo.progress + nudgeOffset));
  }, [allowSimulatedNudge, order.status, statusInfo.progress, nudgeOffset]);

  const riderPoint = useMemo(() => sampleRoutePoint(effectiveProgress), [effectiveProgress]);
  const pickupPoint = useMemo(() => sampleRoutePoint(26), []);

  const vendorAddressText = order.vendor.businessAddress
    ? `${order.vendor.businessAddress}, ${order.vendor.area}`
    : order.vendor.area;

  return (
    <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-[#14532D] text-white flex items-center justify-center shrink-0">
            <Navigation className="w-3.5 h-3.5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-stone-900">
              Simulated Delivery Route Map
            </p>
            <p className="text-[11px] text-stone-500">
              Demonstration route preview only — no live GPS tracking
            </p>
          </div>
        </div>

        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-stone-200 text-stone-700">
          {effectiveProgress}% Route Progress
        </span>
      </div>

      {/* Stylized Architectural Route Visualization */}
      <div className="relative rounded-xl border border-stone-200 bg-[#F3F1EC] overflow-hidden">
        <svg
          viewBox="0 0 540 210"
          className="w-full h-44 sm:h-48 block select-none"
          role="img"
          aria-label={`Simulated delivery route from ${order.vendor.name} to ${order.deliveryAddress}. ${statusInfo.caption}.`}
        >
          {/* Subtle street grid lines */}
          <g stroke="#E2DFD7" strokeWidth="1">
            <line x1="0" y1="45" x2="540" y2="45" />
            <line x1="0" y1="95" x2="540" y2="95" />
            <line x1="0" y1="145" x2="540" y2="145" />
            <line x1="90" y1="0" x2="90" y2="210" />
            <line x1="185" y1="0" x2="185" y2="210" />
            <line x1="285" y1="0" x2="285" y2="210" />
            <line x1="390" y1="0" x2="390" y2="210" />
            <line x1="485" y1="0" x2="485" y2="210" />
          </g>

          {/* Neighbourhood block accents */}
          <rect x="110" y="54" width="60" height="32" rx="6" fill="#EAE6DC" />
          <rect x="206" y="106" width="66" height="30" rx="6" fill="#EAE6DC" />
          <rect x="308" y="54" width="66" height="30" rx="6" fill="#EAE6DC" />
          <rect x="404" y="152" width="66" height="34" rx="6" fill="#EAE6DC" />

          {/* Planned route dashed path */}
          <path
            d="M 64 156 Q 260 44 476 118"
            fill="none"
            stroke="#C8C4BA"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="6 6"
          />

          {/* Rider approach segment + completed progress track */}
          <path
            d="M 64 156 Q 260 44 476 118"
            fill="none"
            stroke="#14532D"
            strokeWidth="4.5"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${effectiveProgress} 100`}
          />

          {/* Pickup Pin (Vendor Store) */}
          <g transform={`translate(${pickupPoint.x}, ${pickupPoint.y})`}>
            <circle r="13" fill="#FFFFFF" stroke="#14532D" strokeWidth="2.5" />
            <circle r="4.5" fill="#14532D" />
            <rect x="-46" y="18" width="92" height="19" rx="4" fill="#FFFFFF" stroke="#D6D3CB" />
            <text
              x="0"
              y="30.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              fill="#1C1917"
            >
              PICKUP PIN
            </text>
          </g>

          {/* Drop-off Pin (Customer Address) */}
          <g transform="translate(476, 118)">
            <circle r="14" fill="#18181B" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle r="4.5" fill="#FFFFFF" />
            <rect x="-48" y="19" width="96" height="19" rx="4" fill="#FFFFFF" stroke="#D6D3CB" />
            <text
              x="0"
              y="31.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              fill="#1C1917"
            >
              CUSTOMER PIN
            </text>
          </g>

          {/* Simulated Rider Marker */}
          {effectiveProgress > 0 && (
            <g
              transform={`translate(${riderPoint.x}, ${riderPoint.y})`}
              className="transition-transform duration-500 ease-out"
            >
              <circle r="17" fill="#14532D" fillOpacity="0.16" />
              <circle r="11" fill="#14532D" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle r="3.5" fill="#FFFFFF" />
            </g>
          )}
        </svg>

        <div className="px-3.5 py-2 bg-white/95 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-stone-800 inline-flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-[#14532D]" />
            {statusInfo.caption}
          </span>
          {order.assignedRiderName && (
            <span className="text-stone-600">
              Courier: <strong className="text-stone-900">{order.assignedRiderName}</strong>
            </span>
          )}
        </div>
      </div>

      {allowSimulatedNudge && order.status === 'On the Way' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <span className="text-stone-600">Demo route position simulator:</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNudgeOffset((prev) => Math.max(-24, prev - 10))}
              className="h-7 px-2.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-medium hover:bg-stone-50"
            >
              − Step Back
            </button>
            <button
              type="button"
              onClick={() => setNudgeOffset((prev) => Math.min(22, prev + 10))}
              className="h-7 px-2.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-medium hover:bg-stone-50"
            >
              + Move Closer
            </button>
          </div>
        </div>
      )}

      {/* Pickup & Drop-off Key */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white border border-stone-200 flex items-start gap-2">
          <Store className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Pickup · {order.vendor.name}
            </p>
            <p className="text-stone-800 truncate">{vendorAddressText}</p>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white border border-stone-200 flex items-start gap-2">
          {order.status === 'Delivered' ? (
            <Flag className="w-3.5 h-3.5 text-stone-900 shrink-0 mt-0.5" />
          ) : (
            <MapPin className="w-3.5 h-3.5 text-stone-900 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Drop-off · {order.customer.fullName}
            </p>
            <p className="text-stone-800 truncate">{order.deliveryAddress}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
