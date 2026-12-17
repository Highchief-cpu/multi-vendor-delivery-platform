import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '@/src/context/CartContext';
import { formatNaira } from '@/src/utils/formatters';

interface MobileCartBarProps {
  hidden?: boolean;
}

export function MobileCartBar({ hidden = false }: MobileCartBarProps) {
  const { activeVendor, totalItemsCount, subtotal, isDrawerOpen, openDrawer } = useCart();

  if (hidden || isDrawerOpen || totalItemsCount === 0) return null;

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-stone-200 px-4 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
      <button
        type="button"
        onClick={openDrawer}
        className="w-full h-11 px-4 rounded-lg bg-[#14532D] text-white flex items-center justify-between gap-3 text-sm font-semibold hover:bg-[#114224] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
        aria-label={`View cart from ${activeVendor?.name ?? 'store'}, ${totalItemsCount} items, subtotal ${formatNaira(subtotal)}`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}
            {activeVendor ? ` · ${activeVendor.name}` : ''}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums shrink-0">
          <span>{formatNaira(subtotal)}</span>
          <ArrowRight className="w-4 h-4" />
        </span>
      </button>
    </div>
  );
}
