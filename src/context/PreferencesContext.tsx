import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DELIVERY_LOCATIONS } from '@/src/config/marketplace';
import { CustomerOrderDetails, DeliveryLocation } from '@/src/types/marketplace';

const LOCATION_STORAGE_KEY = 'markethub_location_v1';
const CUSTOMER_STORAGE_KEY = 'markethub_customer_v1';

interface PreferencesContextValue {
  selectedLocation: DeliveryLocation;
  customStreetAddress: string;
  setSelectedLocation: (loc: DeliveryLocation) => void;
  setCustomStreetAddress: (address: string) => void;
  savedCustomerDetails: Partial<CustomerOrderDetails>;
  saveCustomerDetails: (details: CustomerOrderDetails) => void;
  isLocationModalOpen: boolean;
  openLocationModal: () => void;
  closeLocationModal: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readInitialLocation(): { location: DeliveryLocation; customAddress: string } {
  const fallback = { location: DELIVERY_LOCATIONS[0], customAddress: '' };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      window.localStorage.removeItem(LOCATION_STORAGE_KEY);
      return fallback;
    }
    const locationId = typeof parsed.locationId === 'string' ? parsed.locationId : '';
    const matched = DELIVERY_LOCATIONS.find((l) => l.id === locationId) ?? DELIVERY_LOCATIONS[0];
    return {
      location: matched,
      customAddress: typeof parsed.customAddress === 'string' ? parsed.customAddress : '',
    };
  } catch {
    try {
      window.localStorage.removeItem(LOCATION_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures
    }
    return fallback;
  }
}

function readInitialCustomer(): Partial<CustomerOrderDetails> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      window.localStorage.removeItem(CUSTOMER_STORAGE_KEY);
      return {};
    }
    return {
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : undefined,
      phone: typeof parsed.phone === 'string' ? parsed.phone : undefined,
      deliveryAddress: typeof parsed.deliveryAddress === 'string' ? parsed.deliveryAddress : undefined,
      deliveryInstructions:
        typeof parsed.deliveryInstructions === 'string' ? parsed.deliveryInstructions : undefined,
    };
  } catch {
    try {
      window.localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures
    }
    return {};
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const initialLoc = useMemo(readInitialLocation, []);
  const [selectedLocation, setSelectedLocationState] = useState<DeliveryLocation>(initialLoc.location);
  const [customStreetAddress, setCustomStreetAddressState] = useState<string>(initialLoc.customAddress);
  const [savedCustomerDetails, setSavedCustomerDetails] = useState<Partial<CustomerOrderDetails>>(readInitialCustomer);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify({
          locationId: selectedLocation.id,
          customAddress: customStreetAddress,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [selectedLocation, customStreetAddress]);

  const setSelectedLocation = useCallback((loc: DeliveryLocation) => {
    setSelectedLocationState(loc);
  }, []);

  const setCustomStreetAddress = useCallback((address: string) => {
    setCustomStreetAddressState(address);
  }, []);

  const saveCustomerDetails = useCallback((details: CustomerOrderDetails) => {
    setSavedCustomerDetails(details);
    try {
      window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(details));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openLocationModal = useCallback(() => setIsLocationModalOpen(true), []);
  const closeLocationModal = useCallback(() => setIsLocationModalOpen(false), []);

  const value = useMemo(
    () => ({
      selectedLocation,
      customStreetAddress,
      setSelectedLocation,
      setCustomStreetAddress,
      savedCustomerDetails,
      saveCustomerDetails,
      isLocationModalOpen,
      openLocationModal,
      closeLocationModal,
    }),
    [
      selectedLocation,
      customStreetAddress,
      setSelectedLocation,
      setCustomStreetAddress,
      savedCustomerDetails,
      saveCustomerDetails,
      isLocationModalOpen,
      openLocationModal,
      closeLocationModal,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return ctx;
}
