import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MARKETPLACE_CATEGORIES } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { PRODUCTS as SEED_PRODUCTS } from '@/src/data/products';
import { VENDORS as SEED_VENDORS } from '@/src/data/vendors';
import {
  CartItem,
  CategoryId,
  CategoryInfo,
  CustomerOrderDetails,
  DiscountType,
  IllustrationType,
  Order,
  OrderStatus,
  Product,
  PromotionCode,
  RiderApplication,
  RiderVehicleType,
  Vendor,
  VendorApplication,
} from '@/src/types/marketplace';
import {
  ALL_ORDER_STATUSES,
  createUniqueOrderId,
  isValidRiderTransition,
  isValidVendorTransition,
  TERMINAL_ORDER_STATUSES,
} from '@/src/utils/orders';
import { normalizeWhatsAppNumber } from '@/src/utils/whatsapp';

const STORE_STORAGE_KEY = 'markethub_store_v1';
const RIDERS_STORAGE_KEY = 'markethub_riders_v1';
const ORDERS_STORAGE_KEY = 'markethub_orders_v1';
const PROMOTIONS_STORAGE_KEY = 'markethub_promotions_v1';
const CUSTOMER_SESSION_KEY = 'markethub_customer_session_v1';

interface PersistedMarketplaceData {
  customVendors: Vendor[];
  vendorOverrides: Record<string, Partial<Vendor>>;
  customProducts: Product[];
  productOverrides: Record<string, Partial<Product>>;
  deletedProductIds: string[];
  applications: VendorApplication[];
  customCategories: CategoryInfo[];
  categoryOverrides: Record<string, Partial<CategoryInfo>>;
}

export interface SubmitVendorApplicationInput {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  businessAddress: string;
  area: string;
  categoryId: CategoryId;
  description: string;
  logoOrCoverImage?: string;
  openingHours: string;
  deliveryFee: number;
  minimumOrder: number;
  deliveryTimeEstimate: string;
}

export interface SubmitRiderApplicationInput {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  profilePicture?: string;
  vehicleType: RiderVehicleType;
  plateNumber: string;
  area: string;
  governmentIdRef?: string;
  availabilityHours: string;
  emergencyContact: string;
}

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  unitLabel: string;
  image?: string;
  illustrationType: IllustrationType;
  popular: boolean;
  isSpecialOffer: boolean;
  available: boolean;
}

export interface PlaceOrderInput {
  vendor: Vendor;
  customer: CustomerOrderDetails;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  promoCode?: string;
}

export interface PromoValidationResult {
  valid: boolean;
  promo?: PromotionCode;
  discountAmount: number;
  error?: string;
}

export interface CreatePromotionInput {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minimumOrderAmount?: number;
  expiresAt: string;
  active: boolean;
}

export interface CreateCategoryInput {
  id?: string;
  name: string;
  shortDescription: string;
}

export interface OrderActionResult {
  ok: boolean;
  error?: string;
}

interface MarketplaceContextValue {
  vendors: Vendor[];
  products: Product[];
  categories: CategoryInfo[];
  activeCategories: CategoryInfo[];
  promotions: PromotionCode[];
  applications: VendorApplication[];
  riderApplications: RiderApplication[];
  orders: Order[];
  customerSessionId: string;
  customerOrders: Order[];
  activeVendorSessionId: string | null;
  activeSessionVendor: Vendor | null;
  submitVendorApplication: (input: SubmitVendorApplicationInput) => VendorApplication;
  approveApplication: (applicationId: string, reviewNote?: string) => Vendor | null;
  rejectApplication: (applicationId: string, reviewNote?: string) => void;
  adminToggleVendorSuspension: (vendorId: string, suspend: boolean) => OrderActionResult;
  submitRiderApplication: (input: SubmitRiderApplicationInput) => RiderApplication | null;
  approveRiderApplication: (applicationId: string, reviewNote?: string) => OrderActionResult;
  rejectRiderApplication: (applicationId: string, reviewNote?: string) => OrderActionResult;
  adminToggleRiderActiveStatus: (riderAccountId: string, active: boolean) => OrderActionResult;
  setRiderAvailability: (isAvailable: boolean) => OrderActionResult;
  assignRiderToOrder: (orderId: string, riderAccountId: string) => OrderActionResult;
  respondToAssignedOrderByRider: (
    orderId: string,
    decision: 'accept' | 'reject',
    note?: string
  ) => OrderActionResult;
  updateVendorProfile: (vendorId: string, updates: Partial<Vendor>) => void;
  addVendorProduct: (vendorId: string, input: CreateProductInput) => Product | null;
  updateVendorProduct: (vendorId: string, productId: string, updates: Partial<Product>) => void;
  deleteVendorProduct: (vendorId: string, productId: string) => void;
  placeOrder: (input: PlaceOrderInput) => Order;
  updateOrderStatusByVendor: (
    vendorId: string,
    orderId: string,
    nextStatus: OrderStatus,
    note?: string
  ) => OrderActionResult;
  updateDeliveryStatusByRider: (
    orderId: string,
    nextStatus: OrderStatus,
    note?: string
  ) => OrderActionResult;
  cancelOrderByCustomer: (
    customerId: string,
    orderId: string,
    reason?: string
  ) => OrderActionResult;
  adminCancelOrder: (orderId: string, reason?: string) => OrderActionResult;
  createPromotion: (
    input: CreatePromotionInput
  ) => OrderActionResult & { promotion?: PromotionCode };
  togglePromotionActive: (promoId: string) => OrderActionResult;
  deletePromotion: (promoId: string) => OrderActionResult;
  validatePromoCode: (code: string, subtotal: number) => PromoValidationResult;
  createCategory: (
    input: CreateCategoryInput
  ) => OrderActionResult & { category?: CategoryInfo };
  updateCategory: (
    categoryId: string,
    updates: Partial<Pick<CategoryInfo, 'name' | 'shortDescription' | 'active'>>
  ) => OrderActionResult;
  resetDemoStoreData: () => void;
}

const EMPTY_PERSISTED_DATA: PersistedMarketplaceData = {
  customVendors: [],
  vendorOverrides: {},
  customProducts: [],
  productOverrides: {},
  deletedProductIds: [],
  applications: [],
  customCategories: [],
  categoryOverrides: {},
};

const CATEGORY_COVER_ILLUSTRATIONS: Record<CategoryId, IllustrationType> = {
  restaurants: 'jollof-bowl',
  'fast-food': 'burger',
  supermarkets: 'produce-crate',
  bakeries: 'croissant',
  drinks: 'hibiscus-bottle',
  groceries: 'produce-crate',
};

const ACCENT_PALETTE = ['#14532D', '#1E293B', '#78350F', '#166534', '#9F1239', '#365314'];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readInitialPersistedData(): PersistedMarketplaceData {
  if (typeof window === 'undefined') return EMPTY_PERSISTED_DATA;
  try {
    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) return EMPTY_PERSISTED_DATA;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      window.localStorage.removeItem(STORE_STORAGE_KEY);
      return EMPTY_PERSISTED_DATA;
    }

    return {
      customVendors: Array.isArray(parsed.customVendors) ? (parsed.customVendors as Vendor[]) : [],
      vendorOverrides: isPlainObject(parsed.vendorOverrides)
        ? (parsed.vendorOverrides as Record<string, Partial<Vendor>>)
        : {},
      customProducts: Array.isArray(parsed.customProducts)
        ? (parsed.customProducts as Product[])
        : [],
      productOverrides: isPlainObject(parsed.productOverrides)
        ? (parsed.productOverrides as Record<string, Partial<Product>>)
        : {},
      deletedProductIds: Array.isArray(parsed.deletedProductIds)
        ? parsed.deletedProductIds.filter((id): id is string => typeof id === 'string')
        : [],
      applications: Array.isArray(parsed.applications)
        ? (parsed.applications as VendorApplication[])
        : [],
      customCategories: Array.isArray(parsed.customCategories)
        ? (parsed.customCategories as CategoryInfo[])
        : [],
      categoryOverrides: isPlainObject(parsed.categoryOverrides)
        ? (parsed.categoryOverrides as Record<string, Partial<CategoryInfo>>)
        : {},
    };
  } catch {
    try {
      window.localStorage.removeItem(STORE_STORAGE_KEY);
    } catch {
      // Ignore cleanup failures
    }
    return EMPTY_PERSISTED_DATA;
  }
}

function readInitialPromotions(): PromotionCode[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROMOTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(PROMOTIONS_STORAGE_KEY);
      return [];
    }
    return parsed.filter(
      (item): item is PromotionCode =>
        isPlainObject(item) &&
        typeof item.id === 'string' &&
        typeof item.code === 'string' &&
        typeof item.discountValue === 'number' &&
        (item.discountType === 'percentage' || item.discountType === 'fixed')
    );
  } catch {
    return [];
  }
}

function readInitialRiderApplications(): RiderApplication[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RIDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(RIDERS_STORAGE_KEY);
      return [];
    }
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          isPlainObject(item) &&
          typeof item.id === 'string' &&
          typeof item.accountId === 'string' &&
          typeof item.fullName === 'string' &&
          typeof item.status === 'string'
      )
      .map((item) => ({
        ...(item as unknown as RiderApplication),
        address: typeof item.address === 'string' ? item.address : '',
        profilePicture: typeof item.profilePicture === 'string' ? item.profilePicture : undefined,
        isAvailable: typeof item.isAvailable === 'boolean' ? item.isAvailable : true,
      }));
  } catch {
    return [];
  }
}

function readOrCreateCustomerSession(): string {
  if (typeof window === 'undefined') return 'cust-demo-ssr';
  try {
    const existing = window.localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (existing && existing.trim().length > 0) {
      return existing.trim();
    }
    const created = `cust-${Date.now().toString(36)}-${Math.floor(1000 + Math.random() * 9000)}`;
    window.localStorage.setItem(CUSTOMER_SESSION_KEY, created);
    return created;
  } catch {
    return 'cust-demo-local';
  }
}

const VALID_ORDER_STATUS_SET = new Set<string>(ALL_ORDER_STATUSES);

function readInitialOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      return [];
    }

    return parsed.filter((item): item is Order => {
      if (!isPlainObject(item)) return false;
      return (
        typeof item.id === 'string' &&
        item.id.trim().length > 0 &&
        typeof item.vendorId === 'string' &&
        typeof item.customerSessionId === 'string' &&
        isPlainObject(item.vendor) &&
        isPlainObject(item.customer) &&
        Array.isArray(item.items) &&
        typeof item.subtotal === 'number' &&
        typeof item.deliveryFee === 'number' &&
        typeof item.total === 'number' &&
        typeof item.status === 'string' &&
        VALID_ORDER_STATUS_SET.has(item.status)
      );
    });
  } catch {
    try {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
    } catch {
      // Ignore cleanup failures
    }
    return [];
  }
}

function createUniqueSlug(name: string, existingSlugs: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'vendor';
  if (!existingSlugs.has(base)) return base;
  let suffix = 2;
  while (existingSlugs.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'MH';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, accounts, syncAccountApplicationState, adminUpdateAccountStatus } = useAuth();
  const [persisted, setPersisted] = useState<PersistedMarketplaceData>(readInitialPersistedData);
  const [riderApplications, setRiderApplications] = useState<RiderApplication[]>(
    readInitialRiderApplications
  );
  const [promotions, setPromotions] = useState<PromotionCode[]>(readInitialPromotions);
  const [orders, setOrders] = useState<Order[]>(readInitialOrders);
  const [customerSessionId] = useState<string>(readOrCreateCustomerSession);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROMOTIONS_STORAGE_KEY, JSON.stringify(promotions));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [promotions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [persisted]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RIDERS_STORAGE_KEY, JSON.stringify(riderApplications));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [riderApplications]);

  // Merge baseline categories + overrides + custom categories
  const categories = useMemo<CategoryInfo[]>(() => {
    const mergeCat = (cat: CategoryInfo): CategoryInfo => {
      const override = persisted.categoryOverrides[cat.id];
      const merged = override ? { ...cat, ...override, id: cat.id } : cat;
      return {
        ...merged,
        active: merged.active !== false,
      };
    };

    const baseIds = new Set(MARKETPLACE_CATEGORIES.map((c) => c.id));
    const seedMerged = MARKETPLACE_CATEGORIES.map(mergeCat);
    const customMerged = persisted.customCategories
      .filter((c) => !baseIds.has(c.id))
      .map(mergeCat);
    return [...seedMerged, ...customMerged];
  }, [persisted.categoryOverrides, persisted.customCategories]);

  const activeCategories = useMemo<CategoryInfo[]>(
    () => categories.filter((c) => c.active !== false),
    [categories]
  );

  // Merge baseline 8 sample vendors + approved custom vendors + vendor overrides
  const vendors = useMemo<Vendor[]>(() => {
    const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));
    const normalizeVendor = (vendor: Vendor): Vendor => ({
      ...vendor,
      categoryLabel: categoryNameMap.get(vendor.categoryId) ?? vendor.categoryLabel,
      coverImage: vendor.coverImage || undefined,
      specialOfferText: vendor.specialOfferText || undefined,
      isSuspended: Boolean(vendor.isSuspended),
    });

    const mergedSeed = SEED_VENDORS.map((vendor) => {
      const override = persisted.vendorOverrides[vendor.id];
      return normalizeVendor(override ? { ...vendor, ...override, id: vendor.id } : vendor);
    });
    const mergedCustom = persisted.customVendors.map((vendor) => {
      const override = persisted.vendorOverrides[vendor.id];
      return normalizeVendor(override ? { ...vendor, ...override, id: vendor.id } : vendor);
    });
    return [...mergedSeed, ...mergedCustom];
  }, [categories, persisted.customVendors, persisted.vendorOverrides]);

  // Merge baseline 50 sample products + custom products + overrides - deletions
  const products = useMemo<Product[]>(() => {
    const normalizeProduct = (product: Product): Product => ({
      ...product,
      image: product.image || undefined,
      originalPrice:
        product.originalPrice && product.originalPrice > product.price
          ? product.originalPrice
          : undefined,
    });

    const deletedSet = new Set(persisted.deletedProductIds);
    const mergedSeed = SEED_PRODUCTS.filter((p) => !deletedSet.has(p.id)).map((product) => {
      const override = persisted.productOverrides[product.id];
      return normalizeProduct(
        override ? { ...product, ...override, id: product.id, vendorId: product.vendorId } : product
      );
    });
    const mergedCustom = persisted.customProducts
      .filter((p) => !deletedSet.has(p.id))
      .map((product) => {
        const override = persisted.productOverrides[product.id];
        return normalizeProduct(
          override
            ? { ...product, ...override, id: product.id, vendorId: product.vendorId }
            : product
        );
      });
    return [...mergedSeed, ...mergedCustom];
  }, [persisted.customProducts, persisted.productOverrides, persisted.deletedProductIds]);

  const activeVendorSessionId = useMemo(() => {
    if (
      currentUser &&
      currentUser.role === 'vendor' &&
      currentUser.status === 'approved' &&
      currentUser.approvedVendorId
    ) {
      return currentUser.approvedVendorId;
    }
    return null;
  }, [currentUser]);

  const activeSessionVendor = useMemo(() => {
    if (!activeVendorSessionId) return null;
    return vendors.find((v) => v.id === activeVendorSessionId) ?? null;
  }, [activeVendorSessionId, vendors]);

  const canManageVendor = useCallback(
    (vendorId: string): boolean => {
      return Boolean(
        currentUser &&
          currentUser.role === 'vendor' &&
          currentUser.status === 'approved' &&
          currentUser.approvedVendorId === vendorId
      );
    },
    [currentUser]
  );

  const submitVendorApplication = useCallback(
    (input: SubmitVendorApplicationInput): VendorApplication => {
      const appId = `APP-${Math.floor(1000 + Math.random() * 9000)}`;
      const application: VendorApplication = {
        id: appId,
        ownerAccountId: currentUser?.role === 'vendor' ? currentUser.id : undefined,
        businessName: input.businessName.trim(),
        ownerName: input.ownerName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        whatsappNumber: normalizeWhatsAppNumber(input.whatsappNumber),
        businessAddress: input.businessAddress.trim(),
        area: input.area.trim(),
        categoryId: input.categoryId,
        description: input.description.trim(),
        logoOrCoverImage: input.logoOrCoverImage,
        openingHours: input.openingHours.trim(),
        deliveryFee: Math.max(0, Math.round(input.deliveryFee)),
        minimumOrder: Math.max(0, Math.round(input.minimumOrder)),
        deliveryTimeEstimate: input.deliveryTimeEstimate.trim() || '25–40 min',
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };

      setPersisted((prev) => ({
        ...prev,
        applications: [application, ...prev.applications],
      }));

      if (currentUser?.role === 'vendor') {
        syncAccountApplicationState(currentUser.id, {
          vendorApplicationId: application.id,
          status: currentUser.status === 'suspended' ? 'suspended' : 'pending',
        });
      }

      return application;
    },
    [currentUser, syncAccountApplicationState]
  );

  const approveApplication = useCallback(
    (applicationId: string, reviewNote?: string): Vendor | null => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return null;
      }
      const target = persisted.applications.find((a) => a.id === applicationId);
      if (!target) return null;

      const existingSlugs = new Set(vendors.map((v) => v.slug));
      const categoryLabel =
        categories.find((c) => c.id === target.categoryId)?.name ?? 'Restaurants';

      const existingApproved = target.approvedVendorId
        ? persisted.customVendors.find((v) => v.id === target.approvedVendorId)
        : undefined;

      const vendorId =
        existingApproved?.id ?? `v-app-${applicationId.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const newVendor: Vendor = existingApproved ?? {
        id: vendorId,
        slug: createUniqueSlug(target.businessName, existingSlugs),
        name: target.businessName,
        categoryId: target.categoryId,
        categoryLabel,
        description: target.description,
        coverImage: target.logoOrCoverImage || undefined,
        coverIllustration: CATEGORY_COVER_ILLUSTRATIONS[target.categoryId] ?? 'produce-crate',
        accentColor: ACCENT_PALETTE[persisted.customVendors.length % ACCENT_PALETTE.length],
        logoInitials: getInitials(target.businessName),
        isOpen: true,
        openingHours: target.openingHours,
        deliveryTimeEstimate: target.deliveryTimeEstimate,
        deliveryFee: target.deliveryFee,
        minimumOrder: target.minimumOrder,
        area: target.area,
        whatsappNumber: normalizeWhatsAppNumber(target.whatsappNumber),
        ownerName: target.ownerName,
        email: target.email,
        phone: target.phone,
        businessAddress: target.businessAddress,
        featured: false,
        recentlyAdded: true,
        ratingText: '5.0',
        reviewCount: 0,
      };

      setPersisted((prev) => ({
        ...prev,
        customVendors: prev.customVendors.some((v) => v.id === vendorId)
          ? prev.customVendors
          : [...prev.customVendors, newVendor],
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'approved',
                reviewedAt: new Date().toISOString(),
                reviewNote: reviewNote?.trim() || 'Approved for MarketHub storefront listing.',
                approvedVendorId: vendorId,
              }
            : app
        ),
      }));

      if (target.ownerAccountId) {
        syncAccountApplicationState(target.ownerAccountId, {
          status: 'approved',
          vendorApplicationId: applicationId,
          approvedVendorId: vendorId,
        });
      }

      return newVendor;
    },
    [
      currentUser,
      persisted.applications,
      persisted.customVendors,
      vendors,
      syncAccountApplicationState,
    ]
  );

  const rejectApplication = useCallback(
    (applicationId: string, reviewNote?: string) => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return;
      }

      const target = persisted.applications.find((a) => a.id === applicationId);
      const removedVendorId = target?.approvedVendorId;

      setPersisted((prev) => ({
        ...prev,
        customVendors: removedVendorId
          ? prev.customVendors.filter((v) => v.id !== removedVendorId)
          : prev.customVendors,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'rejected',
                reviewedAt: new Date().toISOString(),
                reviewNote:
                  reviewNote?.trim() ||
                  'Application requires updated business details before listing.',
              }
            : app
        ),
      }));

      if (target?.ownerAccountId) {
        syncAccountApplicationState(target.ownerAccountId, {
          status: 'rejected',
          vendorApplicationId: applicationId,
        });
      }
    },
    [currentUser, persisted.applications, syncAccountApplicationState]
  );

  const adminToggleVendorSuspension = useCallback(
    (vendorId: string, suspend: boolean): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const targetVendor = vendors.find((v) => v.id === vendorId);
      if (!targetVendor) {
        return { ok: false, error: 'Vendor store not found.' };
      }

      setPersisted((prev) => ({
        ...prev,
        vendorOverrides: {
          ...prev.vendorOverrides,
          [vendorId]: {
            ...(prev.vendorOverrides[vendorId] ?? {}),
            isSuspended: suspend,
          },
        },
      }));

      // Keep any linked vendor owner account synchronized
      const ownerAccounts = accounts.filter(
        (acc) => acc.role === 'vendor' && acc.approvedVendorId === vendorId
      );
      for (const owner of ownerAccounts) {
        adminUpdateAccountStatus(owner.id, suspend ? 'suspended' : 'approved');
      }

      return { ok: true };
    },
    [accounts, adminUpdateAccountStatus, currentUser, vendors]
  );

  const submitRiderApplication = useCallback(
    (input: SubmitRiderApplicationInput): RiderApplication | null => {
      if (!currentUser || currentUser.role !== 'rider' || currentUser.status === 'suspended') {
        return null;
      }
      const appId = `RDR-${Math.floor(1000 + Math.random() * 9000)}`;
      const application: RiderApplication = {
        id: appId,
        accountId: currentUser.id,
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        profilePicture: input.profilePicture,
        vehicleType: input.vehicleType,
        plateNumber: input.plateNumber.trim().toUpperCase(),
        area: input.area.trim(),
        governmentIdRef: input.governmentIdRef?.trim() || undefined,
        availabilityHours: input.availabilityHours.trim() || '9:00 AM – 8:00 PM',
        emergencyContact: input.emergencyContact.trim(),
        isAvailable: true,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };

      setRiderApplications((prev) => [
        application,
        ...prev.filter((existing) => existing.accountId !== currentUser.id),
      ]);

      syncAccountApplicationState(currentUser.id, {
        riderApplicationId: application.id,
        status: 'pending',
      });

      return application;
    },
    [currentUser, syncAccountApplicationState]
  );

  const approveRiderApplication = useCallback(
    (applicationId: string, reviewNote?: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const target = riderApplications.find((r) => r.id === applicationId);
      if (!target) {
        return { ok: false, error: 'Rider application not found.' };
      }

      setRiderApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'approved',
                reviewedAt: new Date().toISOString(),
                reviewNote: reviewNote?.trim() || 'Rider verified and approved for deliveries.',
              }
            : app
        )
      );

      syncAccountApplicationState(target.accountId, {
        status: 'approved',
        riderApplicationId: applicationId,
      });

      return { ok: true };
    },
    [currentUser, riderApplications, syncAccountApplicationState]
  );

  const rejectRiderApplication = useCallback(
    (applicationId: string, reviewNote?: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const target = riderApplications.find((r) => r.id === applicationId);
      if (!target) {
        return { ok: false, error: 'Rider application not found.' };
      }

      setRiderApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'rejected',
                reviewedAt: new Date().toISOString(),
                reviewNote:
                  reviewNote?.trim() ||
                  'Verification incomplete. Update rider documentation and reapply.',
              }
            : app
        )
      );

      syncAccountApplicationState(target.accountId, {
        status: 'rejected',
        riderApplicationId: applicationId,
      });

      return { ok: true };
    },
    [currentUser, riderApplications, syncAccountApplicationState]
  );

  const adminToggleRiderActiveStatus = useCallback(
    (riderAccountId: string, active: boolean): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const targetRider = riderApplications.find((r) => r.accountId === riderAccountId);
      const targetAcc = accounts.find((a) => a.id === riderAccountId && a.role === 'rider');
      if (!targetRider && !targetAcc) {
        return { ok: false, error: 'Rider profile not found.' };
      }

      const accRes = adminUpdateAccountStatus(riderAccountId, active ? 'approved' : 'suspended');
      if (!accRes.ok) {
        return { ok: false, error: accRes.error ?? 'Could not update rider account status.' };
      }

      setRiderApplications((prev) =>
        prev.map((r) =>
          r.accountId === riderAccountId
            ? {
                ...r,
                isAvailable: active ? true : false,
              }
            : r
        )
      );
      return { ok: true };
    },
    [accounts, adminUpdateAccountStatus, currentUser, riderApplications]
  );

  const setRiderAvailability = useCallback(
    (isAvailable: boolean): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'rider' || currentUser.status !== 'approved') {
        return { ok: false, error: 'Approved rider account required.' };
      }
      const target = riderApplications.find((r) => r.accountId === currentUser.id);
      if (!target) {
        return { ok: false, error: 'Rider profile not found.' };
      }
      setRiderApplications((prev) =>
        prev.map((r) => (r.accountId === currentUser.id ? { ...r, isAvailable } : r))
      );
      return { ok: true };
    },
    [currentUser, riderApplications]
  );

  const assignRiderToOrder = useCallback(
    (orderId: string, riderAccountId: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required to assign riders.' };
      }
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        return { ok: false, error: 'Order not found.' };
      }
      if (targetOrder.status !== 'Ready for Pickup') {
        return {
          ok: false,
          error: 'Only orders with status "Ready for Pickup" can be assigned to a rider.',
        };
      }

      const riderAccount = accounts.find(
        (a) => a.id === riderAccountId && a.role === 'rider' && a.status === 'approved'
      );
      const riderProfile = riderApplications.find(
        (r) => r.accountId === riderAccountId && r.status === 'approved'
      );
      if (!riderAccount || !riderProfile) {
        return { ok: false, error: 'Selected rider is not verified and approved.' };
      }
      if (!riderProfile.isAvailable) {
        return {
          ok: false,
          error: `${riderProfile.fullName} is currently marked Offline/Unavailable.`,
        };
      }

      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                assignedRiderId: riderProfile.accountId,
                assignedRiderName: riderProfile.fullName,
                status: 'Assigned',
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: 'Assigned',
                    timestamp: now,
                    actor: 'admin',
                    note: `Assigned to rider ${riderProfile.fullName} (${riderProfile.vehicleType.toUpperCase()} · ${riderProfile.plateNumber}).`,
                  },
                ],
              }
            : order
        )
      );

      return { ok: true };
    },
    [accounts, currentUser, orders, riderApplications]
  );

  const respondToAssignedOrderByRider = useCallback(
    (orderId: string, decision: 'accept' | 'reject', note?: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'rider' || currentUser.status !== 'approved') {
        return { ok: false, error: 'Approved rider account required.' };
      }
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        return { ok: false, error: 'Order not found.' };
      }
      if (targetOrder.assignedRiderId !== currentUser.id) {
        return { ok: false, error: 'Riders can only respond to deliveries assigned to them.' };
      }
      if (targetOrder.status !== 'Assigned') {
        return { ok: false, error: 'This delivery assignment has already been responded to.' };
      }

      const now = new Date().toISOString();

      if (decision === 'accept') {
        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId && order.assignedRiderId === currentUser.id
              ? {
                  ...order,
                  status: 'Accepted',
                  updatedAt: now,
                  statusHistory: [
                    ...order.statusHistory,
                    {
                      status: 'Accepted',
                      timestamp: now,
                      actor: 'rider',
                      note: note?.trim() || `Delivery accepted by rider ${currentUser.fullName}.`,
                    },
                  ],
                }
              : order
          )
        );
        return { ok: true };
      }

      // Reject assignment: return order to Ready for Pickup for administrator reassignment
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId && order.assignedRiderId === currentUser.id
            ? {
                ...order,
                assignedRiderId: undefined,
                assignedRiderName: undefined,
                rejectedByRiderIds: [...(order.rejectedByRiderIds ?? []), currentUser.id],
                status: 'Ready for Pickup',
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: 'Ready for Pickup',
                    timestamp: now,
                    actor: 'rider',
                    note:
                      note?.trim() ||
                      `Delivery declined by rider ${currentUser.fullName}; returned for reassignment.`,
                  },
                ],
              }
            : order
        )
      );
      return { ok: true };
    },
    [currentUser, orders]
  );

  const updateVendorProfile = useCallback(
    (vendorId: string, updates: Partial<Vendor>) => {
      if (!canManageVendor(vendorId)) return;

      const safeUpdates: Partial<Vendor> = { ...updates };
      delete safeUpdates.id;
      delete safeUpdates.slug;

      if ('coverImage' in safeUpdates && !safeUpdates.coverImage) {
        safeUpdates.coverImage = '';
      }
      if ('specialOfferText' in safeUpdates && !safeUpdates.specialOfferText) {
        safeUpdates.specialOfferText = '';
      }
      if (typeof safeUpdates.whatsappNumber === 'string') {
        safeUpdates.whatsappNumber = normalizeWhatsAppNumber(safeUpdates.whatsappNumber);
      }
      if (safeUpdates.categoryId) {
        safeUpdates.categoryLabel =
          categories.find((c) => c.id === safeUpdates.categoryId)?.name ??
          safeUpdates.categoryLabel;
      }
      if (typeof safeUpdates.name === 'string' && safeUpdates.name.trim()) {
        safeUpdates.logoInitials = getInitials(safeUpdates.name);
      }

      setPersisted((prev) => ({
        ...prev,
        vendorOverrides: {
          ...prev.vendorOverrides,
          [vendorId]: {
            ...(prev.vendorOverrides[vendorId] ?? {}),
            ...safeUpdates,
          },
        },
      }));
    },
    [canManageVendor, categories]
  );

  const addVendorProduct = useCallback(
    (vendorId: string, input: CreateProductInput): Product | null => {
      if (!canManageVendor(vendorId)) return null;
      if (!vendors.some((v) => v.id === vendorId)) return null;

      const newProduct: Product = {
        id: `p-custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        vendorId,
        name: input.name.trim(),
        description: input.description.trim(),
        price: Math.max(0, Math.round(input.price)),
        originalPrice:
          input.originalPrice && input.originalPrice > input.price
            ? Math.round(input.originalPrice)
            : undefined,
        category: input.category.trim() || 'General',
        unitLabel: input.unitLabel.trim() || '1 unit',
        image: input.image || undefined,
        illustrationType: input.illustrationType,
        popular: input.popular,
        isSpecialOffer: input.isSpecialOffer,
        available: input.available,
      };

      setPersisted((prev) => ({
        ...prev,
        customProducts: [newProduct, ...prev.customProducts],
      }));

      return newProduct;
    },
    [canManageVendor, vendors]
  );

  const updateVendorProduct = useCallback(
    (vendorId: string, productId: string, updates: Partial<Product>) => {
      if (!canManageVendor(vendorId)) return;
      const target = products.find((p) => p.id === productId);
      if (!target || target.vendorId !== vendorId) return;

      const safeUpdates: Partial<Product> = { ...updates };
      delete safeUpdates.id;
      delete safeUpdates.vendorId;

      if ('image' in safeUpdates && !safeUpdates.image) {
        safeUpdates.image = '';
      }
      if ('originalPrice' in safeUpdates && !safeUpdates.originalPrice) {
        safeUpdates.originalPrice = 0;
      }

      setPersisted((prev) => ({
        ...prev,
        productOverrides: {
          ...prev.productOverrides,
          [productId]: {
            ...(prev.productOverrides[productId] ?? {}),
            ...safeUpdates,
          },
        },
      }));
    },
    [canManageVendor, products]
  );

  const deleteVendorProduct = useCallback(
    (vendorId: string, productId: string) => {
      if (!canManageVendor(vendorId)) return;
      const target = products.find((p) => p.id === productId);
      if (!target || target.vendorId !== vendorId) return;

      setPersisted((prev) => ({
        ...prev,
        customProducts: prev.customProducts.filter((p) => p.id !== productId),
        deletedProductIds: prev.deletedProductIds.includes(productId)
          ? prev.deletedProductIds
          : [...prev.deletedProductIds, productId],
      }));
    },
    [canManageVendor, products]
  );

  const customerOrders = useMemo(
    () =>
      orders.filter((order) => {
        if (currentUser && order.customerAccountId === currentUser.id) return true;
        return order.customerSessionId === customerSessionId;
      }),
    [orders, customerSessionId, currentUser]
  );

  const validatePromoCode = useCallback(
    (code: string, subtotal: number): PromoValidationResult => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) {
        return { valid: false, discountAmount: 0, error: 'Enter a promo code to apply.' };
      }

      const matched = promotions.find((p) => p.code.toUpperCase() === normalized);
      if (!matched) {
        return { valid: false, discountAmount: 0, error: `Promo code "${normalized}" was not found.` };
      }
      if (!matched.active) {
        return {
          valid: false,
          discountAmount: 0,
          error: `Promo code "${matched.code}" is currently inactive.`,
        };
      }

      if (matched.expiresAt) {
        const expiryMs = new Date(`${matched.expiresAt}T23:59:59`).getTime();
        if (Number.isFinite(expiryMs) && Date.now() > expiryMs) {
          return {
            valid: false,
            discountAmount: 0,
            error: `Promo code "${matched.code}" expired on ${matched.expiresAt}.`,
          };
        }
      }

      if (matched.minimumOrderAmount && subtotal < matched.minimumOrderAmount) {
        return {
          valid: false,
          discountAmount: 0,
          error: `Requires a minimum subtotal of ₦${matched.minimumOrderAmount.toLocaleString('en-NG')}.`,
        };
      }

      const rawDiscount =
        matched.discountType === 'percentage'
          ? Math.round((subtotal * matched.discountValue) / 100)
          : Math.round(matched.discountValue);
      const discountAmount = Math.max(0, Math.min(subtotal, rawDiscount));

      return {
        valid: true,
        promo: matched,
        discountAmount,
      };
    },
    [promotions]
  );

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order => {
      const now = new Date().toISOString();
      const existingIds = new Set(orders.map((o) => o.id));
      const orderId = createUniqueOrderId(existingIds);

      const safeSubtotal = Math.max(0, Math.round(input.subtotal));
      const safeDeliveryFee = Math.max(0, Math.round(input.deliveryFee));

      let appliedPromoCode: string | undefined;
      let discountAmount = 0;

      if (input.promoCode?.trim()) {
        const validation = validatePromoCode(input.promoCode, safeSubtotal);
        if (validation.valid && validation.promo) {
          appliedPromoCode = validation.promo.code;
          discountAmount = validation.discountAmount;
        }
      }

      const computedTotal = Math.max(0, safeSubtotal - discountAmount + safeDeliveryFee);

      const newOrder: Order = {
        id: orderId,
        customerSessionId,
        customerAccountId: currentUser?.id,
        vendorId: input.vendor.id,
        vendor: {
          id: input.vendor.id,
          slug: input.vendor.slug,
          name: input.vendor.name,
          area: input.vendor.area,
          whatsappNumber: normalizeWhatsAppNumber(input.vendor.whatsappNumber),
          phone: input.vendor.phone,
          businessAddress: input.vendor.businessAddress,
        },
        customer: {
          fullName: input.customer.fullName.trim(),
          phone: input.customer.phone.trim(),
          deliveryAddress: input.customer.deliveryAddress.trim(),
          deliveryInstructions: input.customer.deliveryInstructions.trim(),
        },
        deliveryAddress: input.customer.deliveryAddress.trim(),
        items: input.items.map((item) => {
          const unitPrice = Math.max(0, Math.round(item.price));
          const quantity = Math.max(1, Math.floor(item.quantity));
          return {
            productId: item.productId,
            name: item.name,
            unitLabel: item.unitLabel,
            quantity,
            unitPrice,
            lineTotal: unitPrice * quantity,
            image: item.image,
            illustrationType: item.illustrationType,
          };
        }),
        subtotal: safeSubtotal,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        promoCode: appliedPromoCode,
        deliveryFee: safeDeliveryFee,
        total: computedTotal,
        status: 'Pending',
        statusHistory: [
          {
            status: 'Pending',
            timestamp: now,
            actor: 'customer',
            note: appliedPromoCode
              ? `Order placed with promo code ${appliedPromoCode} (-₦${discountAmount.toLocaleString('en-NG')}).`
              : 'Order placed and awaiting vendor confirmation.',
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      setOrders((prev) => [newOrder, ...prev]);

      if (appliedPromoCode) {
        setPromotions((prev) =>
          prev.map((p) =>
            p.code === appliedPromoCode ? { ...p, usageCount: (p.usageCount || 0) + 1 } : p
          )
        );
      }

      return newOrder;
    },
    [orders, customerSessionId, currentUser, validatePromoCode]
  );

  const updateOrderStatusByVendor = useCallback(
    (vendorId: string, orderId: string, nextStatus: OrderStatus, note?: string): OrderActionResult => {
      if (!canManageVendor(vendorId)) {
        return { ok: false, error: 'Approved vendor account ownership required.' };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { ok: false, error: 'Order not found.' };
      }
      if (target.vendorId !== vendorId) {
        return { ok: false, error: 'You cannot modify orders belonging to another store.' };
      }
      if (!isValidVendorTransition(target.status, nextStatus, Boolean(target.assignedRiderId))) {
        return {
          ok: false,
          error: target.assignedRiderId
            ? 'This order is currently assigned to a delivery rider.'
            : `Cannot move order from "${target.status}" to "${nextStatus}".`,
        };
      }

      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId && order.vendorId === vendorId
            ? {
                ...order,
                status: nextStatus,
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: nextStatus,
                    timestamp: now,
                    actor: 'vendor',
                    note: note?.trim() || undefined,
                  },
                ],
              }
            : order
        )
      );
      return { ok: true };
    },
    [canManageVendor, orders]
  );

  const updateDeliveryStatusByRider = useCallback(
    (orderId: string, nextStatus: OrderStatus, note?: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'rider' || currentUser.status !== 'approved') {
        return { ok: false, error: 'Approved rider account required.' };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { ok: false, error: 'Order not found.' };
      }
      if (target.assignedRiderId !== currentUser.id) {
        return { ok: false, error: 'You can only update deliveries assigned to your rider account.' };
      }
      if (!isValidRiderTransition(target.status, nextStatus)) {
        return {
          ok: false,
          error: `Cannot move delivery from "${target.status}" to "${nextStatus}".`,
        };
      }

      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId && order.assignedRiderId === currentUser.id
            ? {
                ...order,
                status: nextStatus,
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: nextStatus,
                    timestamp: now,
                    actor: 'rider',
                    note: note?.trim() || `Updated to "${nextStatus}" by rider ${currentUser.fullName}.`,
                  },
                ],
              }
            : order
        )
      );
      return { ok: true };
    },
    [currentUser, orders]
  );

  const cancelOrderByCustomer = useCallback(
    (customerId: string, orderId: string, reason?: string): OrderActionResult => {
      if (currentUser?.status === 'suspended') {
        return { ok: false, error: 'Suspended accounts cannot modify orders.' };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { ok: false, error: 'Order not found.' };
      }
      const ownsOrder =
        target.customerSessionId === customerId ||
        Boolean(currentUser && target.customerAccountId === currentUser.id);
      if (!ownsOrder) {
        return { ok: false, error: 'You cannot cancel an order placed by another customer.' };
      }
      if (target.status !== 'Pending') {
        return {
          ok: false,
          error: `Only Pending orders can be cancelled (currently "${target.status}").`,
        };
      }

      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: 'Cancelled',
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: 'Cancelled',
                    timestamp: now,
                    actor: 'customer',
                    note: reason?.trim() || 'Cancelled by customer while pending.',
                  },
                ],
              }
            : order
        )
      );
      return { ok: true };
    },
    [currentUser, orders]
  );

  const adminCancelOrder = useCallback(
    (orderId: string, reason?: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { ok: false, error: 'Order not found.' };
      }
      if (TERMINAL_ORDER_STATUSES.has(target.status)) {
        return {
          ok: false,
          error: `Order is already in terminal state "${target.status}".`,
        };
      }

      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: 'Cancelled',
                updatedAt: now,
                statusHistory: [
                  ...order.statusHistory,
                  {
                    status: 'Cancelled',
                    timestamp: now,
                    actor: 'admin',
                    note: reason?.trim() || 'Cancelled by platform administrator.',
                  },
                ],
              }
            : order
        )
      );
      return { ok: true };
    },
    [currentUser, orders]
  );

  const createPromotion = useCallback(
    (input: CreatePromotionInput): OrderActionResult & { promotion?: PromotionCode } => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const normalizedCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (normalizedCode.length < 3) {
        return { ok: false, error: 'Promo code must be at least 3 alphanumeric characters.' };
      }
      if (promotions.some((p) => p.code.toUpperCase() === normalizedCode)) {
        return { ok: false, error: `Promo code "${normalizedCode}" already exists.` };
      }
      if (!Number.isFinite(input.discountValue) || input.discountValue <= 0) {
        return { ok: false, error: 'Discount value must be greater than 0.' };
      }
      if (input.discountType === 'percentage' && input.discountValue > 100) {
        return { ok: false, error: 'Percentage discount cannot exceed 100%.' };
      }

      const promotion: PromotionCode = {
        id: `promo-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`,
        code: normalizedCode,
        description: input.description.trim() || `${normalizedCode} marketplace promotion`,
        discountType: input.discountType,
        discountValue: Math.round(input.discountValue),
        minimumOrderAmount:
          input.minimumOrderAmount && input.minimumOrderAmount > 0
            ? Math.round(input.minimumOrderAmount)
            : undefined,
        expiresAt: input.expiresAt.trim(),
        active: input.active,
        createdAt: new Date().toISOString(),
        usageCount: 0,
      };

      setPromotions((prev) => [promotion, ...prev]);
      return { ok: true, promotion };
    },
    [currentUser, promotions]
  );

  const togglePromotionActive = useCallback(
    (promoId: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      if (!promotions.some((p) => p.id === promoId)) {
        return { ok: false, error: 'Promotion not found.' };
      }
      setPromotions((prev) =>
        prev.map((p) => (p.id === promoId ? { ...p, active: !p.active } : p))
      );
      return { ok: true };
    },
    [currentUser, promotions]
  );

  const deletePromotion = useCallback(
    (promoId: string): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      setPromotions((prev) => prev.filter((p) => p.id !== promoId));
      return { ok: true };
    },
    [currentUser]
  );

  const createCategory = useCallback(
    (input: CreateCategoryInput): OrderActionResult & { category?: CategoryInfo } => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      const cleanName = input.name.trim();
      if (cleanName.length < 2) {
        return { ok: false, error: 'Category name must be at least 2 characters.' };
      }
      const slugBase = (input.id?.trim() || cleanName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (!slugBase || slugBase === 'all') {
        return { ok: false, error: 'Provide a valid category name or slug.' };
      }
      if (categories.some((c) => c.id === slugBase || c.name.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: 'A category with that name or ID already exists.' };
      }

      const category: CategoryInfo = {
        id: slugBase,
        name: cleanName,
        shortDescription:
          input.shortDescription.trim() || `Local ${cleanName.toLowerCase()} & nearby stores`,
        active: true,
      };

      setPersisted((prev) => ({
        ...prev,
        customCategories: [...prev.customCategories, category],
      }));
      return { ok: true, category };
    },
    [categories, currentUser]
  );

  const updateCategory = useCallback(
    (
      categoryId: string,
      updates: Partial<Pick<CategoryInfo, 'name' | 'shortDescription' | 'active'>>
    ): OrderActionResult => {
      if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      if (!categories.some((c) => c.id === categoryId)) {
        return { ok: false, error: 'Category not found.' };
      }
      const safeUpdates: Partial<CategoryInfo> = {};
      if (typeof updates.name === 'string' && updates.name.trim().length >= 2) {
        safeUpdates.name = updates.name.trim();
      }
      if (typeof updates.shortDescription === 'string') {
        safeUpdates.shortDescription = updates.shortDescription.trim();
      }
      if (typeof updates.active === 'boolean') {
        safeUpdates.active = updates.active;
      }

      setPersisted((prev) => ({
        ...prev,
        categoryOverrides: {
          ...prev.categoryOverrides,
          [categoryId]: {
            ...(prev.categoryOverrides[categoryId] ?? {}),
            ...safeUpdates,
          },
        },
      }));
      return { ok: true };
    },
    [categories, currentUser]
  );

  const resetDemoStoreData = useCallback(() => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setPersisted(EMPTY_PERSISTED_DATA);
    setRiderApplications([]);
    setPromotions([]);
  }, [currentUser]);

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      vendors,
      products,
      categories,
      activeCategories,
      promotions,
      applications: persisted.applications,
      riderApplications,
      orders,
      customerSessionId,
      customerOrders,
      activeVendorSessionId,
      activeSessionVendor,
      submitVendorApplication,
      approveApplication,
      rejectApplication,
      adminToggleVendorSuspension,
      submitRiderApplication,
      approveRiderApplication,
      rejectRiderApplication,
      adminToggleRiderActiveStatus,
      setRiderAvailability,
      assignRiderToOrder,
      respondToAssignedOrderByRider,
      updateVendorProfile,
      addVendorProduct,
      updateVendorProduct,
      deleteVendorProduct,
      placeOrder,
      updateOrderStatusByVendor,
      updateDeliveryStatusByRider,
      cancelOrderByCustomer,
      adminCancelOrder,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      validatePromoCode,
      createCategory,
      updateCategory,
      resetDemoStoreData,
    }),
    [
      vendors,
      products,
      categories,
      activeCategories,
      promotions,
      persisted.applications,
      riderApplications,
      orders,
      customerSessionId,
      customerOrders,
      activeVendorSessionId,
      activeSessionVendor,
      submitVendorApplication,
      approveApplication,
      rejectApplication,
      adminToggleVendorSuspension,
      submitRiderApplication,
      approveRiderApplication,
      rejectRiderApplication,
      adminToggleRiderActiveStatus,
      setRiderAvailability,
      assignRiderToOrder,
      respondToAssignedOrderByRider,
      updateVendorProfile,
      addVendorProduct,
      updateVendorProduct,
      deleteVendorProduct,
      placeOrder,
      updateOrderStatusByVendor,
      updateDeliveryStatusByRider,
      cancelOrderByCustomer,
      adminCancelOrder,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      validatePromoCode,
      createCategory,
      updateCategory,
      resetDemoStoreData,
    ]
  );

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return ctx;
}
