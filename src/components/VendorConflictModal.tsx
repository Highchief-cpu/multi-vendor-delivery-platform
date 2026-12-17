import { useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { useCart } from '@/src/context/CartContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';

interface VendorConflictModalProps {
  onGoToCheckout: () => void;
}

export function VendorConflictModal({ onGoToCheckout }: VendorConflictModalProps) {
  const { cart, pendingConflict, resolveConflictWithNewVendor, dismissConflict } = useCart();
  const dialogRef = useRef<HTMLDivElement>(null);

  useDialogAccessibility(Boolean(pendingConflict), dismissConflict, dialogRef);

  if (!pendingConflict) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
      onClick={dismissConflict}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-stone-200 rounded-xl shadow-xl w-full max-w-md p-6 space-y-4 focus:outline-none"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="conflict-modal-title" className="text-lg font-semibold text-stone-900">
              Start a new vendor cart?
            </h2>
            <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">
              Your cart currently has items from{' '}
              <strong className="text-stone-900">{cart.vendorName ?? 'another store'}</strong>. Each
              WhatsApp order is sent to one vendor at a time.
            </p>
            <p className="mt-2 text-sm text-stone-700 leading-relaxed">
              To add <strong className="text-stone-900">{pendingConflict.product.name}</strong> from{' '}
              <strong className="text-stone-900">{pendingConflict.vendor.name}</strong>, please complete
              or clear your existing cart first.
            </p>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={dismissConflict}
            className="h-11 px-4 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            Keep Current Cart
          </button>
          <button
            type="button"
            onClick={() => {
              dismissConflict();
              onGoToCheckout();
            }}
            className="h-11 px-4 rounded-lg border border-[#14532D] text-sm font-medium text-[#14532D] hover:bg-[#14532D]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            Checkout Existing
          </button>
          <button
            type="button"
            onClick={resolveConflictWithNewVendor}
            className="h-11 px-4 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            Clear &amp; Add Item
          </button>
        </div>
      </div>
    </div>
  );
}
