import React, { useEffect, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { DELIVERY_LOCATIONS } from '@/src/config/marketplace';
import { usePreferences } from '@/src/context/PreferencesContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';
import { DeliveryLocation } from '@/src/types/marketplace';

export function LocationModal() {
  const {
    selectedLocation,
    customStreetAddress,
    setSelectedLocation,
    setCustomStreetAddress,
    isLocationModalOpen,
    closeLocationModal,
  } = usePreferences();

  const dialogRef = useRef<HTMLDivElement>(null);
  const [draftLocation, setDraftLocation] = useState<DeliveryLocation>(selectedLocation);
  const [draftAddress, setDraftAddress] = useState(customStreetAddress);

  // Sync draft state whenever the modal opens so cancelling never leaks changes
  useEffect(() => {
    if (isLocationModalOpen) {
      setDraftLocation(selectedLocation);
      setDraftAddress(customStreetAddress);
    }
  }, [isLocationModalOpen, selectedLocation, customStreetAddress]);

  useDialogAccessibility(isLocationModalOpen, closeLocationModal, dialogRef);

  if (!isLocationModalOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedLocation(draftLocation);
    setCustomStreetAddress(draftAddress.trim());
    closeLocationModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={closeLocationModal}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-stone-200 rounded-xl shadow-xl w-full max-w-md overflow-hidden focus:outline-none"
      >
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <h2 id="location-modal-title" className="text-lg font-semibold text-stone-900">
            Delivery Location
          </h2>
          <button
            type="button"
            onClick={closeLocationModal}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            aria-label="Close delivery location dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div>
            <p className="text-sm font-medium text-stone-800 mb-2.5">Select neighbourhood</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Neighbourhood">
              {DELIVERY_LOCATIONS.map((loc) => {
                const active = loc.id === draftLocation.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDraftLocation(loc)}
                    className={`flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                      active
                        ? 'border-[#14532D] bg-[#14532D]/8 text-[#14532D]'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <MapPin
                      className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#14532D]' : 'text-stone-500'}`}
                    />
                    <span className="truncate">{loc.area}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="street-address-input" className="block text-sm font-medium text-stone-800 mb-1.5">
              Street address (optional)
            </label>
            <input
              id="street-address-input"
              type="text"
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder={`e.g. 14 Admiralty Way, ${draftLocation.area}`}
              className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D]"
            />
            <p className="mt-1.5 text-xs text-stone-600">
              Saved locally in your browser to pre-fill checkout delivery details.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeLocationModal}
              className="h-11 px-4 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 px-5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              Confirm Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
