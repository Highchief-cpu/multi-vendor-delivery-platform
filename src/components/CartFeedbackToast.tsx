import { CheckCircle2, X } from 'lucide-react';
import { useCart } from '@/src/context/CartContext';

export function CartFeedbackToast() {
  const { feedback, announcement, dismissFeedback, openDrawer } = useCart();

  return (
    <>
      {/* Screen-reader live region for cart additions, removals, and quantity updates */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {feedback && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-auto sm:max-w-sm z-40 pointer-events-none flex justify-end">
          <div className="pointer-events-auto bg-stone-900 text-white rounded-xl shadow-lg border border-stone-800 px-4 py-3 flex items-center gap-3 w-full sm:w-auto">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="text-xs sm:text-sm font-medium flex-1 leading-snug">{feedback.message}</p>
            {feedback.actionLabel && (
              <button
                type="button"
                onClick={() => {
                  dismissFeedback();
                  openDrawer();
                }}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-2 whitespace-nowrap shrink-0 py-1 px-1"
              >
                {feedback.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={dismissFeedback}
              className="text-stone-400 hover:text-white p-1 rounded shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
