export type CategoryId = string;

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortDescription: string;
  active?: boolean;
}

export type IllustrationType =
  | 'jollof-bowl'
  | 'grilled-skewers'
  | 'soup-swallow'
  | 'grilled-fish'
  | 'burger'
  | 'crispy-chicken'
  | 'wrap-shawarma'
  | 'fries'
  | 'sourdough'
  | 'croissant'
  | 'pastry-box'
  | 'cake-slice'
  | 'produce-crate'
  | 'pantry-bottle'
  | 'grains-bag'
  | 'dairy-eggs'
  | 'hibiscus-bottle'
  | 'citrus-juice'
  | 'iced-latte'
  | 'spice-jar';

export interface Vendor {
  id: string;
  slug: string;
  name: string;
  categoryId: CategoryId;
  categoryLabel: string;
  description: string;
  coverImage?: string;
  coverIllustration?: IllustrationType;
  accentColor: string;
  logoInitials: string;
  isOpen: boolean;
  openingHours: string;
  deliveryTimeEstimate: string;
  deliveryFee: number;
  minimumOrder: number;
  area: string;
  /**
   * Demonstration WhatsApp number in international format (digits only, no '+').
   * Replace with the vendor's real business WhatsApp number before production launch.
   */
  whatsappNumber: string;
  ownerName?: string;
  email?: string;
  phone?: string;
  businessAddress?: string;
  featured: boolean;
  recentlyAdded: boolean;
  specialOfferText?: string;
  ratingText: string;
  reviewCount: number;
  isSuspended?: boolean;
}

export interface Product {
  id: string;
  vendorId: string;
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

export type VendorApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface VendorApplication {
  id: string;
  ownerAccountId?: string;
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
  status: VendorApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  approvedVendorId?: string;
}

export type UserRole = 'customer' | 'vendor' | 'rider' | 'admin';

export type AccountStatus = 'active' | 'pending' | 'approved' | 'rejected' | 'suspended';

export interface SavedAddress {
  id: string;
  label: string;
  streetAddress: string;
  area: string;
  isDefault: boolean;
}

export interface AuthAccount {
  id: string;
  role: UserRole;
  status: AccountStatus;
  fullName: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  vendorApplicationId?: string;
  approvedVendorId?: string;
  riderApplicationId?: string;
  savedAddresses?: SavedAddress[];
  favoriteVendorIds?: string[];
  favoriteProductIds?: string[];
}

export type RiderApplicationStatus = 'pending' | 'approved' | 'rejected';

export type RiderVehicleType = 'bicycle' | 'motorbike' | 'car' | 'van';

export interface RiderApplication {
  id: string;
  accountId: string;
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
  isAvailable: boolean;
  status: RiderApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface CartItem {
  productId: string;
  vendorId: string;
  vendorName: string;
  name: string;
  price: number;
  quantity: number;
  unitLabel: string;
  image?: string;
  illustrationType: IllustrationType;
  priceChanged?: boolean;
  previousPrice?: number;
}

export interface UnavailableCartItem {
  productId: string;
  name: string;
  quantity: number;
  reason: string;
}

export interface CartState {
  vendorId: string | null;
  vendorName: string | null;
  items: CartItem[];
}

export interface CustomerOrderDetails {
  fullName: string;
  phone: string;
  deliveryAddress: string;
  deliveryInstructions: string;
}

export interface DeliveryLocation {
  id: string;
  area: string;
  city: string;
  label: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Assigned'
  | 'Arrived at Pickup'
  | 'Picked Up'
  | 'On the Way'
  | 'Delivered'
  | 'Rejected'
  | 'Cancelled';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  unitLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image?: string;
  illustrationType: IllustrationType;
}

export interface OrderVendorSnapshot {
  id: string;
  slug: string;
  name: string;
  area: string;
  whatsappNumber: string;
  phone?: string;
  businessAddress?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  actor: 'customer' | 'vendor' | 'rider' | 'admin' | 'system';
  note?: string;
}

export interface Order {
  id: string;
  customerSessionId: string;
  customerAccountId?: string;
  vendorId: string;
  assignedRiderId?: string;
  assignedRiderName?: string;
  rejectedByRiderIds?: string[];
  vendor: OrderVendorSnapshot;
  customer: CustomerOrderDetails;
  deliveryAddress: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountAmount?: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type DiscountType = 'percentage' | 'fixed';

export interface PromotionCode {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minimumOrderAmount?: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
  usageCount: number;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'vendors'; category?: CategoryId | 'all'; query?: string; filter?: 'offers' | 'recent' }
  | { page: 'vendor'; slug: string }
  | { page: 'checkout' }
  | { page: 'my-orders' }
  | { page: 'become-vendor' }
  | { page: 'become-rider' }
  | { page: 'vendor-portal' }
  | { page: 'admin' }
  | { page: 'login' }
  | { page: 'register-customer' }
  | { page: 'register-vendor' }
  | { page: 'register-rider' }
  | { page: 'forgot-password' }
  | { page: 'reset-password'; token?: string; email?: string }
  | { page: 'verify-email'; email?: string }
  | { page: 'admin-login' }
  | { page: 'account' }
  | { page: 'rider-dashboard' }
  | { page: 'application-status' }
  | { page: 'restricted' };
