import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Store,
  Tag,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import { ProductVisual } from '@/src/components/ProductVisual';
import { DELIVERY_LOCATIONS } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';
import {
  AppRoute,
  CategoryId,
  IllustrationType,
  Order,
  OrderStatus,
  Product,
  Vendor,
} from '@/src/types/marketplace';
import { formatNaira, isValidPhoneNumber } from '@/src/utils/formatters';
import { processImageUpload } from '@/src/utils/imageUpload';
import { ALL_ORDER_STATUSES, TERMINAL_ORDER_STATUSES } from '@/src/utils/orders';
import {
  formatDisplayWhatsAppNumber,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
} from '@/src/utils/whatsapp';

interface VendorDashboardPageProps {
  vendor: Vendor;
  onNavigate: (route: AppRoute) => void;
}

type DashboardTab = 'overview' | 'orders' | 'products' | 'settings';
type VendorOrderGroupFilter = 'all' | 'pending' | 'active' | 'completed' | 'closed';

const ILLUSTRATION_OPTIONS: { value: IllustrationType; label: string }[] = [
  { value: 'jollof-bowl', label: 'Rice / Meal Bowl' },
  { value: 'grilled-skewers', label: 'Grilled Skewers' },
  { value: 'soup-swallow', label: 'Soup & Swallow' },
  { value: 'grilled-fish', label: 'Grilled Fish' },
  { value: 'burger', label: 'Burger' },
  { value: 'crispy-chicken', label: 'Crispy Chicken' },
  { value: 'wrap-shawarma', label: 'Wrap / Shawarma' },
  { value: 'fries', label: 'Fries / Sides' },
  { value: 'sourdough', label: 'Artisan Loaf' },
  { value: 'croissant', label: 'Croissant / Pastry' },
  { value: 'pastry-box', label: 'Pastry Box' },
  { value: 'cake-slice', label: 'Cake Slice' },
  { value: 'produce-crate', label: 'Fresh Produce Crate' },
  { value: 'pantry-bottle', label: 'Pantry Bottle / Oil' },
  { value: 'grains-bag', label: 'Grains / Flour Bag' },
  { value: 'dairy-eggs', label: 'Dairy & Eggs' },
  { value: 'hibiscus-bottle', label: 'Zobo / Bottled Drink' },
  { value: 'citrus-juice', label: 'Cold-Pressed Juice' },
  { value: 'iced-latte', label: 'Iced Coffee / Latte' },
  { value: 'spice-jar', label: 'Spice Jar' },
];

interface ProductFormState {
  name: string;
  description: string;
  category: string;
  unitLabel: string;
  price: string;
  originalPrice: string;
  illustrationType: IllustrationType;
  image?: string;
  popular: boolean;
  isSpecialOffer: boolean;
  available: boolean;
}

function getDefaultIllustration(categoryId: CategoryId): IllustrationType {
  switch (categoryId) {
    case 'restaurants':
      return 'jollof-bowl';
    case 'fast-food':
      return 'burger';
    case 'bakeries':
      return 'croissant';
    case 'drinks':
      return 'hibiscus-bottle';
    case 'supermarkets':
    case 'groceries':
    default:
      return 'produce-crate';
  }
}

export function VendorDashboardPage({ vendor, onNavigate }: VendorDashboardPageProps) {
  const { logout } = useAuth();
  const {
    products,
    orders,
    activeCategories,
    updateVendorProfile,
    addVendorProduct,
    updateVendorProduct,
    deleteVendorProduct,
    updateOrderStatusByVendor,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Orders Tab State
  const [orderGroupFilter, setOrderGroupFilter] = useState<VendorOrderGroupFilter>('all');
  const [exactStatusFilter, setExactStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderStatusNote, setOrderStatusNote] = useState('');
  const orderModalRef = useRef<HTMLDivElement>(null);

  // Add / Edit Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>({
    name: '',
    description: '',
    category: '',
    unitLabel: '',
    price: '',
    originalPrice: '',
    illustrationType: getDefaultIllustration(vendor.categoryId),
    image: undefined,
    popular: false,
    isSpecialOffer: false,
    available: true,
  });
  const [productFormErrors, setProductFormErrors] = useState<Record<string, string>>({});
  const [productImageUploading, setProductImageUploading] = useState(false);
  const [productImageError, setProductImageError] = useState<string | null>(null);
  const productModalRef = useRef<HTMLDivElement>(null);
  const productFileInputRef = useRef<HTMLInputElement>(null);

  // Delete Confirmation Modal State
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const deleteModalRef = useRef<HTMLDivElement>(null);

  useDialogAccessibility(productModalOpen, () => setProductModalOpen(false), productModalRef);
  useDialogAccessibility(
    Boolean(productToDelete),
    () => setProductToDelete(null),
    deleteModalRef
  );

  // Store Settings Form State
  const [settingsForm, setSettingsForm] = useState({
    name: vendor.name,
    ownerName: vendor.ownerName ?? '',
    email: vendor.email ?? '',
    phone: vendor.phone ?? '',
    whatsappNumber: vendor.whatsappNumber,
    categoryId: vendor.categoryId,
    area: vendor.area,
    businessAddress: vendor.businessAddress ?? '',
    openingHours: vendor.openingHours,
    deliveryTimeEstimate: vendor.deliveryTimeEstimate,
    deliveryFee: String(vendor.deliveryFee),
    minimumOrder: String(vendor.minimumOrder),
    specialOfferText: vendor.specialOfferText ?? '',
    description: vendor.description,
    coverImage: vendor.coverImage,
    isOpen: vendor.isOpen,
  });
  const [settingsErrors, setSettingsErrors] = useState<Record<string, string>>({});
  const [settingsImageUploading, setSettingsImageUploading] = useState(false);
  const [settingsImageError, setSettingsImageError] = useState<string | null>(null);
  const settingsFileInputRef = useRef<HTMLInputElement>(null);

  // Sync settings form when switching between vendors while mounted
  const [lastSyncedVendorId, setLastSyncedVendorId] = useState(vendor.id);
  if (vendor.id !== lastSyncedVendorId) {
    setLastSyncedVendorId(vendor.id);
    setSettingsForm({
      name: vendor.name,
      ownerName: vendor.ownerName ?? '',
      email: vendor.email ?? '',
      phone: vendor.phone ?? '',
      whatsappNumber: vendor.whatsappNumber,
      categoryId: vendor.categoryId,
      area: vendor.area,
      businessAddress: vendor.businessAddress ?? '',
      openingHours: vendor.openingHours,
      deliveryTimeEstimate: vendor.deliveryTimeEstimate,
      deliveryFee: String(vendor.deliveryFee),
      minimumOrder: String(vendor.minimumOrder),
      specialOfferText: vendor.specialOfferText ?? '',
      description: vendor.description,
      coverImage: vendor.coverImage,
      isOpen: vendor.isOpen,
    });
    setSettingsErrors({});
    setStatusMessage(null);
  }

  // Strictly scoped to signed-in vendor's products
  const vendorProducts = useMemo(
    () => products.filter((p) => p.vendorId === vendor.id),
    [products, vendor.id]
  );

  const productCategories = useMemo(() => {
    const set = new Set<string>();
    vendorProducts.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [vendorProducts]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return vendorProducts.filter((product) => {
      if (productCategoryFilter !== 'all' && product.category !== productCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q)
      );
    });
  }, [vendorProducts, productCategoryFilter, productSearch]);

  // Strictly scoped to signed-in vendor's orders
  const vendorOrders = useMemo(
    () => orders.filter((o) => o.vendorId === vendor.id),
    [orders, vendor.id]
  );

  const selectedOrder = useMemo<Order | null>(
    () => (selectedOrderId ? vendorOrders.find((o) => o.id === selectedOrderId) ?? null : null),
    [vendorOrders, selectedOrderId]
  );

  useDialogAccessibility(
    Boolean(selectedOrder),
    () => {
      setSelectedOrderId(null);
      setOrderStatusNote('');
    },
    orderModalRef
  );

  const orderStats = useMemo(() => {
    let pending = 0;
    let active = 0;
    let completed = 0;
    let closed = 0;
    for (const order of vendorOrders) {
      if (order.status === 'Pending') pending += 1;
      else if (order.status === 'Delivered') completed += 1;
      else if (order.status === 'Rejected' || order.status === 'Cancelled') closed += 1;
      else active += 1;
    }
    return {
      total: vendorOrders.length,
      pending,
      active,
      completed,
      closed,
    };
  }, [vendorOrders]);

  const filteredOrders = useMemo(() => {
    return vendorOrders.filter((order) => {
      if (exactStatusFilter !== 'all' && order.status !== exactStatusFilter) {
        return false;
      }
      if (orderGroupFilter === 'pending') return order.status === 'Pending';
      if (orderGroupFilter === 'active') {
        return order.status !== 'Pending' && !TERMINAL_ORDER_STATUSES.has(order.status);
      }
      if (orderGroupFilter === 'completed') return order.status === 'Delivered';
      if (orderGroupFilter === 'closed') {
        return order.status === 'Rejected' || order.status === 'Cancelled';
      }
      return true;
    });
  }, [vendorOrders, orderGroupFilter, exactStatusFilter]);

  const stats = useMemo(() => {
    const total = vendorProducts.length;
    const available = vendorProducts.filter((p) => p.available).length;
    const outOfStock = total - available;
    const offers = vendorProducts.filter((p) => p.isSpecialOffer).length;
    return { total, available, outOfStock, offers };
  }, [vendorProducts]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
  };

  const handleVendorOrderTransition = (
    orderId: string,
    nextStatus: OrderStatus,
    note?: string
  ) => {
    const result = updateOrderStatusByVendor(vendor.id, orderId, nextStatus, note);
    if (result.ok) {
      setOrderStatusNote('');
      showToast(`Order ${orderId} updated to "${nextStatus}".`);
    } else if (result.error) {
      showToast(result.error);
    }
  };

  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      description: '',
      category: productCategories[0] ?? 'Signature Items',
      unitLabel: '1 unit',
      price: '',
      originalPrice: '',
      illustrationType: getDefaultIllustration(vendor.categoryId),
      image: undefined,
      popular: false,
      isSpecialOffer: false,
      available: true,
    });
    setProductFormErrors({});
    setProductImageError(null);
    setProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description,
      category: product.category,
      unitLabel: product.unitLabel,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      illustrationType: product.illustrationType,
      image: product.image,
      popular: product.popular,
      isSpecialOffer: product.isSpecialOffer,
      available: product.available,
    });
    setProductFormErrors({});
    setProductImageError(null);
    setProductModalOpen(true);
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProductImageError(null);
    setProductImageUploading(true);
    const result = await processImageUpload(file, 640, 0.78);
    setProductImageUploading(false);

    if (result.error) {
      setProductImageError(result.error);
      return;
    }

    if (result.dataUrl) {
      setProductForm((prev) => ({ ...prev, image: result.dataUrl }));
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (productForm.name.trim().length < 2) {
      errs.name = 'Enter a product name (at least 2 characters).';
    }
    if (productForm.category.trim().length < 2) {
      errs.category = 'Specify a product category.';
    }
    if (productForm.unitLabel.trim().length < 1) {
      errs.unitLabel = 'Specify a portion or pack size (e.g. 1 plate, 500g).';
    }
    const priceNum = Number(productForm.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      errs.price = 'Enter a valid price greater than ₦0.';
    }
    const origNum = productForm.originalPrice.trim()
      ? Number(productForm.originalPrice)
      : undefined;
    if (origNum !== undefined && (!Number.isFinite(origNum) || origNum <= priceNum)) {
      errs.originalPrice = 'Original price must be greater than the sale price.';
    }
    if (productForm.description.trim().length < 8) {
      errs.description = 'Add a short description (at least 8 characters).';
    }

    if (Object.keys(errs).length > 0) {
      setProductFormErrors(errs);
      return;
    }

    if (editingProduct) {
      updateVendorProduct(vendor.id, editingProduct.id, {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        category: productForm.category.trim(),
        unitLabel: productForm.unitLabel.trim(),
        price: Math.round(priceNum),
        originalPrice: origNum ? Math.round(origNum) : undefined,
        illustrationType: productForm.illustrationType,
        image: productForm.image || undefined,
        popular: productForm.popular,
        isSpecialOffer: productForm.isSpecialOffer,
        available: productForm.available,
      });
      showToast(`Updated "${productForm.name.trim()}".`);
    } else {
      addVendorProduct(vendor.id, {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        category: productForm.category.trim(),
        unitLabel: productForm.unitLabel.trim(),
        price: Math.round(priceNum),
        originalPrice: origNum ? Math.round(origNum) : undefined,
        illustrationType: productForm.illustrationType,
        image: productForm.image || undefined,
        popular: productForm.popular,
        isSpecialOffer: productForm.isSpecialOffer,
        available: productForm.available,
      });
      showToast(`Added "${productForm.name.trim()}" to your storefront.`);
    }

    setProductModalOpen(false);
  };

  const handleToggleProductAvailability = (product: Product) => {
    updateVendorProduct(vendor.id, product.id, { available: !product.available });
    showToast(
      `"${product.name}" marked as ${!product.available ? 'Available' : 'Unavailable'}.`
    );
  };

  const handleConfirmDeleteProduct = () => {
    if (!productToDelete) return;
    const deletedName = productToDelete.name;
    deleteVendorProduct(vendor.id, productToDelete.id);
    setProductToDelete(null);
    showToast(`Deleted "${deletedName}" from your catalog.`);
  };

  const handleSettingsImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsImageError(null);
    setSettingsImageUploading(true);
    const result = await processImageUpload(file, 800, 0.78);
    setSettingsImageUploading(false);

    if (result.error) {
      setSettingsImageError(result.error);
      return;
    }
    if (result.dataUrl) {
      setSettingsForm((prev) => ({ ...prev, coverImage: result.dataUrl }));
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (settingsForm.name.trim().length < 2) {
      errs.name = 'Business name must be at least 2 characters.';
    }
    if (settingsForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settingsForm.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (settingsForm.phone.trim() && !isValidPhoneNumber(settingsForm.phone)) {
      errs.phone = 'Enter a valid phone number.';
    }
    if (!isValidWhatsAppNumber(settingsForm.whatsappNumber)) {
      errs.whatsappNumber = 'Enter a valid WhatsApp number (e.g. 0803 123 4567).';
    }
    if (settingsForm.area.trim().length < 2) {
      errs.area = 'Enter your neighbourhood or delivery zone.';
    }
    if (settingsForm.openingHours.trim().length < 4) {
      errs.openingHours = 'Enter your opening hours.';
    }
    if (settingsForm.description.trim().length < 15) {
      errs.description = 'Description must be at least 15 characters.';
    }
    const fee = Number(settingsForm.deliveryFee);
    if (!Number.isFinite(fee) || fee < 0) {
      errs.deliveryFee = 'Enter a valid delivery fee.';
    }
    const minOrder = Number(settingsForm.minimumOrder);
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      errs.minimumOrder = 'Enter a valid minimum order amount.';
    }

    if (Object.keys(errs).length > 0) {
      setSettingsErrors(errs);
      return;
    }

    updateVendorProfile(vendor.id, {
      name: settingsForm.name.trim(),
      ownerName: settingsForm.ownerName.trim() || undefined,
      email: settingsForm.email.trim() || undefined,
      phone: settingsForm.phone.trim() || undefined,
      whatsappNumber: settingsForm.whatsappNumber,
      categoryId: settingsForm.categoryId,
      area: settingsForm.area.trim(),
      businessAddress: settingsForm.businessAddress.trim() || undefined,
      openingHours: settingsForm.openingHours.trim(),
      deliveryTimeEstimate: settingsForm.deliveryTimeEstimate.trim() || '25–40 min',
      deliveryFee: Math.round(fee),
      minimumOrder: Math.round(minOrder),
      specialOfferText: settingsForm.specialOfferText.trim() || undefined,
      description: settingsForm.description.trim(),
      coverImage: settingsForm.coverImage || undefined,
      isOpen: settingsForm.isOpen,
    });

    setSettingsErrors({});
    showToast('Store settings saved and synced with your live storefront.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Top Vendor Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {vendor.coverImage ? (
              <img
                src={vendor.coverImage}
                alt={vendor.name}
                className="w-14 h-14 rounded-xl object-cover border border-stone-200 shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-xl text-white font-display text-lg font-semibold flex items-center justify-center shrink-0"
                style={{ backgroundColor: vendor.accentColor }}
              >
                {vendor.logoInitials}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold text-stone-900 truncate">
                  {vendor.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${
                    vendor.isOpen
                      ? 'bg-emerald-50 text-[#14532D] border border-emerald-200'
                      : 'bg-stone-100 text-stone-700 border border-stone-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      vendor.isOpen ? 'bg-[#15803D]' : 'bg-stone-400'
                    }`}
                  />
                  {vendor.isOpen ? 'Open for Orders' : 'Closed'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5 truncate">
                {vendor.categoryLabel} · {vendor.area} · WhatsApp{' '}
                <span className="tabular-nums">
                  {formatDisplayWhatsAppNumber(vendor.whatsappNumber)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendor', slug: vendor.slug })}
              className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Storefront
            </button>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => onNavigate({ page: 'login' }));
              }}
              className="h-10 px-4 rounded-xl border border-stone-300 bg-stone-50 text-stone-700 text-xs font-semibold hover:bg-stone-100 transition-colors inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-stone-500 shrink-0" />
            <span>
              Demo workspace persisted in browser <code className="font-mono">localStorage</code>.
              You can manage only <strong>{vendor.name}</strong>&apos;s products and store details
              here.
            </span>
          </div>
          {statusMessage && (
            <div
              role="status"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#14532D] font-medium shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                aria-label="Dismiss notification"
                className="ml-1 text-emerald-800 hover:text-emerald-950"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Layout: Sidebar + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Clean Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-stone-200 p-3 shadow-xs">
          <nav
            aria-label="Vendor dashboard sections"
            className="flex lg:flex-col gap-1 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'overview'
                  ? 'bg-[#14532D] text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[#14532D] text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 shrink-0" />
                Orders
              </span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-md tabular-nums ${
                  activeTab === 'orders'
                    ? 'bg-white/20 text-white'
                    : orderStats.pending > 0
                      ? 'bg-amber-100 text-amber-900 font-semibold'
                      : 'bg-stone-100 text-stone-700'
                }`}
              >
                {orderStats.pending > 0 ? `${orderStats.pending} new` : orderStats.total}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'products'
                  ? 'bg-[#14532D] text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Package className="w-4 h-4 shrink-0" />
                Products
              </span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-md tabular-nums ${
                  activeTab === 'products'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                {stats.total}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#14532D] text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              Store Settings
            </button>
          </nav>

          <div className="hidden lg:block mt-4 pt-4 border-t border-stone-200 px-2 space-y-2 text-xs text-stone-600">
            <div className="flex items-center justify-between">
              <span>Store status</span>
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !vendor.isOpen;
                  updateVendorProfile(vendor.id, { isOpen: nextOpen });
                  setSettingsForm((prev) => ({ ...prev, isOpen: nextOpen }));
                  showToast(`Storefront set to ${nextOpen ? 'Open' : 'Closed'}.`);
                }}
                className={`px-2 py-0.5 rounded-md font-semibold border transition-colors ${
                  vendor.isOpen
                    ? 'border-emerald-200 bg-emerald-50 text-[#14532D]'
                    : 'border-stone-300 bg-stone-100 text-stone-700'
                }`}
              >
                {vendor.isOpen ? 'Open' : 'Closed'}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span>Delivery fee</span>
              <span className="font-medium text-stone-900 tabular-nums">
                {vendor.deliveryFee === 0 ? 'Free' : formatNaira(vendor.deliveryFee)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Min. order</span>
              <span className="font-medium text-stone-900 tabular-nums">
                {formatNaira(vendor.minimumOrder)}
              </span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              {orderStats.pending > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-sm text-amber-950">
                    <ClipboardList className="w-5 h-5 text-amber-800 shrink-0" />
                    <span>
                      You have <strong className="tabular-nums">{orderStats.pending}</strong>{' '}
                      pending {orderStats.pending === 1 ? 'order' : 'orders'} awaiting acceptance.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderGroupFilter('pending');
                      setExactStatusFilter('all');
                      setActiveTab('orders');
                    }}
                    className="h-9 px-4 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-amber-950 transition-colors shrink-0 self-start sm:self-auto"
                  >
                    Review Pending Orders
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
                  <p className="text-xs font-medium text-stone-500">Total Orders</p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-stone-900 tabular-nums">
                    {orderStats.total}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
                  <p className="text-xs font-medium text-stone-500">Pending Orders</p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-amber-800 tabular-nums">
                    {orderStats.pending}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
                  <p className="text-xs font-medium text-stone-500">Catalog Items</p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#14532D] tabular-nums">
                    {stats.total}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
                  <p className="text-xs font-medium text-stone-500">Completed Orders</p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-stone-900 tabular-nums">
                    {orderStats.completed}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-stone-900">
                      Store Profile Summary
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="text-xs font-semibold text-[#14532D] hover:underline"
                    >
                      Edit Details
                    </button>
                  </div>
                  <dl className="space-y-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-xs text-stone-500">Opening Hours</dt>
                        <dd className="font-medium text-stone-900">{vendor.openingHours}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MessageSquare className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-xs text-stone-500">WhatsApp Order Number</dt>
                        <dd className="font-medium text-stone-900 tabular-nums">
                          {formatDisplayWhatsAppNumber(vendor.whatsappNumber)}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                      <div>
                        <dt className="text-xs text-stone-500">Location</dt>
                        <dd className="font-medium text-stone-900">
                          {vendor.businessAddress
                            ? `${vendor.businessAddress}, ${vendor.area}`
                            : vendor.area}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-stone-900">
                      Quick Actions
                    </h2>
                    <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                      Add new menu items, adjust prices, upload photos, or toggle store open/closed
                      status. Updates appear immediately in customer search and checkout.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('products');
                        openAddProductModal();
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add New Product
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Settings className="w-4 h-4" />
                      Store Settings
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-semibold text-stone-900">
                    Storefront Catalog Preview
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="text-xs font-semibold text-[#14532D] hover:underline"
                  >
                    Manage All ({stats.total})
                  </button>
                </div>

                {vendorProducts.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-stone-200 rounded-xl bg-[#FAF9F6] px-4">
                    <Package className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-stone-900">No products listed yet</p>
                    <p className="text-xs text-stone-600 mt-1 max-w-md mx-auto">
                      Your store is live, so adding your first product will allow customers to
                      browse and order from you via WhatsApp.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('products');
                        openAddProductModal();
                      }}
                      className="mt-4 h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add First Product
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {vendorProducts.slice(0, 5).map((item) => (
                      <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                            <ProductVisual
                              image={item.image}
                              illustrationType={item.illustrationType}
                              alt={item.name}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-stone-900 truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">
                              {item.category} · {item.unitLabel}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-semibold text-stone-900 tabular-nums">
                            {formatNaira(item.price)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              item.available
                                ? 'bg-emerald-50 text-[#14532D]'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {item.available ? 'In stock' : 'Unavailable'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    Store Orders
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Incoming and completed customer orders placed exclusively with {vendor.name}.
                  </p>
                </div>

                <select
                  value={exactStatusFilter}
                  onChange={(e) =>
                    setExactStatusFilter(e.target.value as 'all' | OrderStatus)
                  }
                  aria-label="Filter orders by exact status"
                  className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-medium bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
                >
                  <option value="all">All Statuses</option>
                  {ALL_ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {/* Group Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `All (${orderStats.total})` },
                    { id: 'pending', label: `Pending (${orderStats.pending})` },
                    { id: 'active', label: `In Progress (${orderStats.active})` },
                    { id: 'completed', label: `Completed (${orderStats.completed})` },
                    { id: 'closed', label: `Rejected / Cancelled (${orderStats.closed})` },
                  ] as { id: VendorOrderGroupFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setOrderGroupFilter(tab.id);
                      setExactStatusFilter('all');
                    }}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                      orderGroupFilter === tab.id && exactStatusFilter === 'all'
                        ? 'bg-[#14532D] text-white border-[#14532D]'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-stone-200 rounded-xl bg-[#FAF9F6] px-4">
                  <ClipboardList className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-900">
                    {vendorOrders.length === 0
                      ? 'No orders received yet'
                      : 'No orders match this status filter'}
                  </p>
                  <p className="text-xs text-stone-600 mt-1 max-w-md mx-auto">
                    {vendorOrders.length === 0
                      ? `When customers place orders from ${vendor.name} at checkout, they will appear here for acceptance and preparation updates.`
                      : 'Select another status tab or clear the exact status filter.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredOrders.map((order) => {
                    const itemUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);

                    return (
                      <article
                        key={order.id}
                        className="rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3.5 hover:border-stone-300 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                                {order.id}
                              </span>
                              <OrderStatusBadge status={order.status} />
                            </div>
                            <h3 className="text-base font-semibold text-stone-900">
                              {order.customer.fullName} ·{' '}
                              <span className="font-normal text-stone-600">
                                {order.customer.phone}
                              </span>
                            </h3>
                            <p className="text-xs text-stone-600">
                              {order.deliveryAddress} · {itemUnits}{' '}
                              {itemUnits === 1 ? 'item' : 'items'} ·{' '}
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <p className="text-base font-semibold text-stone-900 tabular-nums">
                              {formatNaira(order.total)}
                            </p>
                            <p className="text-[11px] text-stone-500 tabular-nums">
                              Subtotal {formatNaira(order.subtotal)}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-stone-700 bg-[#FAF9F6] border border-stone-100 rounded-lg px-3 py-2">
                          {order.items
                            .map((i) => `${i.quantity}x ${i.name} (${formatNaira(i.lineTotal)})`)
                            .join(' · ')}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {order.assignedRiderId ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#14532D]">
                                Rider Assigned: {order.assignedRiderName || 'Courier'} · Delivery managed by rider
                              </span>
                            ) : (
                              <>
                                {order.status === 'Pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleVendorOrderTransition(
                                          order.id,
                                          'Accepted',
                                          'Order accepted by vendor.'
                                        )
                                      }
                                      className="h-9 px-3.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Accept Order
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleVendorOrderTransition(
                                          order.id,
                                          'Rejected',
                                          'Order could not be fulfilled.'
                                        )
                                      }
                                      className="h-9 px-3.5 rounded-lg border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      Reject Order
                                    </button>
                                  </>
                                )}

                                {order.status === 'Accepted' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleVendorOrderTransition(order.id, 'Preparing')
                                      }
                                      className="h-9 px-3.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                                    >
                                      Mark Preparing
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleVendorOrderTransition(order.id, 'Rejected')
                                      }
                                      className="h-9 px-3.5 rounded-lg border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}

                                {order.status === 'Preparing' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVendorOrderTransition(order.id, 'Ready for Pickup')
                                    }
                                    className="h-9 px-3.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                                  >
                                    Mark Ready for Pickup
                                  </button>
                                )}

                                {order.status === 'Ready for Pickup' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVendorOrderTransition(order.id, 'Picked Up')
                                    }
                                    className="h-9 px-3.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                                  >
                                    Mark Picked Up
                                  </button>
                                )}

                                {order.status === 'Picked Up' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVendorOrderTransition(order.id, 'On the Way')
                                    }
                                    className="h-9 px-3.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                                  >
                                    Mark On the Way
                                  </button>
                                )}

                                {order.status === 'On the Way' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVendorOrderTransition(order.id, 'Delivered')
                                    }
                                    className="h-9 px-3.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                                  >
                                    Mark Delivered
                                  </button>
                                )}
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className="h-9 px-3.5 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50"
                          >
                            View Details
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    Product Catalog
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Add, update, price, or pause products for {vendor.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddProductModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>

              {/* Filter Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Filter your products by name or category..."
                    aria-label="Filter your products"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                </div>
                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  aria-label="Filter by product category"
                  className="h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
                >
                  <option value="all">All Categories ({vendorProducts.length})</option>
                  {productCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Product List */}
              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-stone-200 rounded-xl bg-[#FAF9F6] px-4">
                  <Package className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-900">
                    {vendorProducts.length === 0
                      ? 'Your catalog is empty'
                      : 'No matching products'}
                  </p>
                  <p className="text-xs text-stone-600 mt-1">
                    {vendorProducts.length === 0
                      ? 'Create your first product so customers can discover and order from your store.'
                      : 'Try clearing your search filter or switching categories.'}
                  </p>
                  {vendorProducts.length === 0 && (
                    <button
                      type="button"
                      onClick={openAddProductModal}
                      className="mt-4 h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add First Product
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-stone-300 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                          <ProductVisual
                            image={product.image}
                            illustrationType={product.illustrationType}
                            alt={product.name}
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-stone-900 truncate">
                              {product.name}
                            </h3>
                            {product.isSpecialOffer && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                                <Tag className="w-3 h-3" />
                                Offer
                              </span>
                            )}
                            {!product.available && (
                              <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[11px] font-semibold">
                                Out of stock
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">
                            {product.category} · {product.unitLabel}
                          </p>
                          <p className="text-xs text-stone-600 line-clamp-1">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                        <div className="text-left sm:text-right mr-2">
                          <p className="text-sm font-semibold text-stone-900 tabular-nums">
                            {formatNaira(product.price)}
                          </p>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <p className="text-[11px] text-stone-400 line-through tabular-nums">
                              {formatNaira(product.originalPrice)}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleProductAvailability(product)}
                          className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            product.available
                              ? 'border-emerald-200 bg-emerald-50 text-[#14532D] hover:bg-emerald-100'
                              : 'border-stone-300 bg-stone-100 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          {product.available ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              Available
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Unavailable
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditProductModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-medium hover:bg-stone-50 inline-flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setProductToDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          className="h-9 w-9 rounded-lg border border-stone-300 bg-white text-stone-600 hover:text-red-700 hover:border-red-300 inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STORE SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              noValidate
              className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    Store Settings
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Changes update your live MarketHub storefront and WhatsApp checkout line.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3 py-2 rounded-xl border border-stone-200 bg-[#FAF9F6]">
                  <input
                    type="checkbox"
                    checked={settingsForm.isOpen}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, isOpen: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span className="text-xs font-semibold text-stone-800">
                    Store Open for Orders
                  </span>
                </label>
              </div>

              {/* Cover / Logo Upload */}
              <div>
                <label
                  htmlFor="settings-cover-upload"
                  className="block text-sm font-medium text-stone-800 mb-1.5"
                >
                  Storefront Cover / Logo Image
                </label>
                <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {settingsForm.coverImage ? (
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={settingsForm.coverImage}
                        alt={settingsForm.name}
                        className="w-24 h-16 rounded-lg object-cover border border-stone-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-900">Store image active</p>
                        <p className="text-xs text-stone-500">Displayed on cards and banner.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-500">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-stone-800">
                          No custom cover uploaded
                        </p>
                        <p className="text-xs text-stone-500">
                          Upload JPG, PNG, or WebP up to 10 MB
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={settingsFileInputRef}
                      id="settings-cover-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleSettingsImageUpload}
                      className="sr-only"
                    />
                    <label
                      htmlFor="settings-cover-upload"
                      className="cursor-pointer inline-flex items-center justify-center h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50"
                    >
                      {settingsImageUploading
                        ? 'Processing...'
                        : settingsForm.coverImage
                          ? 'Change Image'
                          : 'Upload Image'}
                    </label>
                    {settingsForm.coverImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsForm((prev) => ({ ...prev, coverImage: undefined }));
                          if (settingsFileInputRef.current) settingsFileInputRef.current.value = '';
                        }}
                        aria-label="Remove store cover image"
                        className="h-10 w-10 rounded-lg border border-stone-300 bg-white text-stone-600 hover:text-red-700 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                {settingsImageError && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {settingsImageError}
                  </p>
                )}
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-name"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Business Name
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    value={settingsForm.name}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.name && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-owner"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Owner&apos;s Name
                  </label>
                  <input
                    id="settings-owner"
                    type="text"
                    value={settingsForm.ownerName}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, ownerName: e.target.value }))
                    }
                    placeholder="Optional"
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Contact Email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.email && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-phone"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Phone Number
                  </label>
                  <input
                    id="settings-phone"
                    type="tel"
                    value={settingsForm.phone}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.phone && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-whatsapp"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    WhatsApp Order Line
                  </label>
                  <input
                    id="settings-whatsapp"
                    type="tel"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.whatsappNumber ? (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.whatsappNumber}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-stone-500">
                      Normalized: +{normalizeWhatsAppNumber(settingsForm.whatsappNumber)}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="settings-category"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Store Category
                  </label>
                  <select
                    id="settings-category"
                    value={settingsForm.categoryId}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        categoryId: e.target.value as CategoryId,
                      }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  >
                    {activeCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="settings-area"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Area / Zone
                  </label>
                  <input
                    id="settings-area"
                    type="text"
                    list="settings-area-list"
                    value={settingsForm.area}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, area: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  <datalist id="settings-area-list">
                    {DELIVERY_LOCATIONS.map((loc) => (
                      <option key={loc.id} value={loc.area} />
                    ))}
                  </datalist>
                  {settingsErrors.area && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.area}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-hours"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Opening Hours
                  </label>
                  <input
                    id="settings-hours"
                    type="text"
                    value={settingsForm.openingHours}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, openingHours: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.openingHours && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.openingHours}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-address"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Business Address
                  </label>
                  <input
                    id="settings-address"
                    type="text"
                    value={settingsForm.businessAddress}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, businessAddress: e.target.value }))
                    }
                    placeholder="Street address or landmark"
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-offer-text"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Special Offer Banner (optional)
                  </label>
                  <input
                    id="settings-offer-text"
                    type="text"
                    value={settingsForm.specialOfferText}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, specialOfferText: e.target.value }))
                    }
                    placeholder="e.g. Free delivery on orders above ₦15,000"
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="settings-delivery-fee"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Delivery Fee (₦)
                  </label>
                  <input
                    id="settings-delivery-fee"
                    type="number"
                    min={0}
                    step={100}
                    value={settingsForm.deliveryFee}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, deliveryFee: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white tabular-nums focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.deliveryFee && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.deliveryFee}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-min-order"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Minimum Order (₦)
                  </label>
                  <input
                    id="settings-min-order"
                    type="number"
                    min={0}
                    step={100}
                    value={settingsForm.minimumOrder}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, minimumOrder: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white tabular-nums focus:outline-none focus:border-[#14532D]"
                  />
                  {settingsErrors.minimumOrder && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {settingsErrors.minimumOrder}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="settings-delivery-time"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Delivery Estimate
                  </label>
                  <input
                    id="settings-delivery-time"
                    type="text"
                    value={settingsForm.deliveryTimeEstimate}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        deliveryTimeEstimate: e.target.value,
                      }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-description"
                  className="block text-sm font-medium text-stone-800 mb-1.5"
                >
                  Business Description
                </label>
                <textarea
                  id="settings-description"
                  rows={3}
                  value={settingsForm.description}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
                {settingsErrors.description && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {settingsErrors.description}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-stone-200 flex justify-end">
                <button
                  type="submit"
                  disabled={settingsImageUploading}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60 transition-colors"
                >
                  Save Store Settings
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => setProductModalOpen(false)}
          />
          <div
            ref={productModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-editor-title"
            tabIndex={-1}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-stone-200 pb-4">
              <h2 id="product-editor-title" className="font-display text-2xl font-semibold text-stone-900">
                {editingProduct ? `Edit "${editingProduct.name}"` : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Close product dialog"
                className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prod-name"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Product Name *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    value={productForm.name}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Smoky Party Jollof & Beef"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#14532D]"
                  />
                  {productFormErrors.name && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productFormErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-category"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Product Category *
                  </label>
                  <input
                    id="prod-category"
                    type="text"
                    list="prod-category-suggestions"
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="e.g. Main Dishes, Pastries, Produce"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#14532D]"
                  />
                  <datalist id="prod-category-suggestions">
                    {productCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                    <option value="Main Dishes" />
                    <option value="Sides" />
                    <option value="Drinks" />
                    <option value="Pastries" />
                    <option value="Fresh Produce" />
                    <option value="Pantry Staples" />
                  </datalist>
                  {productFormErrors.category && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productFormErrors.category}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="prod-price"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Price (₦) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={50}
                    step={50}
                    value={productForm.price}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="4500"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#14532D]"
                  />
                  {productFormErrors.price && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productFormErrors.price}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-orig-price"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Original Price (optional)
                  </label>
                  <input
                    id="prod-orig-price"
                    type="number"
                    min={0}
                    step={50}
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, originalPrice: e.target.value }))
                    }
                    placeholder="5500"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#14532D]"
                  />
                  {productFormErrors.originalPrice && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productFormErrors.originalPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-unit"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Unit / Portion *
                  </label>
                  <input
                    id="prod-unit"
                    type="text"
                    value={productForm.unitLabel}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, unitLabel: e.target.value }))
                    }
                    placeholder="1 bowl, 500ml, 1kg"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#14532D]"
                  />
                  {productFormErrors.unitLabel && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productFormErrors.unitLabel}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-desc"
                  className="block text-sm font-medium text-stone-800 mb-1"
                >
                  Description *
                </label>
                <textarea
                  id="prod-desc"
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe ingredients, preparation, or pack contents..."
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#14532D]"
                />
                {productFormErrors.description && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {productFormErrors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label
                    htmlFor="prod-illustration"
                    className="block text-sm font-medium text-stone-800 mb-1"
                  >
                    Fallback Artwork Style
                  </label>
                  <select
                    id="prod-illustration"
                    value={productForm.illustrationType}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        illustrationType: e.target.value as IllustrationType,
                      }))
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                  >
                    {ILLUSTRATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-sm font-medium text-stone-800 mb-1">
                    Product Photo (optional)
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      ref={productFileInputRef}
                      id="prod-image-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleProductImageUpload}
                      className="sr-only"
                    />
                    <label
                      htmlFor="prod-image-upload"
                      className="cursor-pointer flex-1 h-10 px-3 rounded-xl border border-stone-300 bg-[#FAF9F6] text-xs font-semibold text-stone-800 hover:bg-stone-100 inline-flex items-center justify-center gap-1.5"
                    >
                      <ImagePlus className="w-4 h-4" />
                      {productImageUploading
                        ? 'Processing...'
                        : productForm.image
                          ? 'Replace Photo'
                          : 'Upload Photo'}
                    </label>
                    {productForm.image && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductForm((prev) => ({ ...prev, image: undefined }));
                          if (productFileInputRef.current) productFileInputRef.current.value = '';
                        }}
                        aria-label="Remove product photo"
                        className="h-10 w-10 rounded-xl border border-stone-300 text-stone-600 hover:text-red-700 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {productImageError && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {productImageError}
                    </p>
                  )}
                </div>
              </div>

              {productForm.image && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                  <img
                    src={productForm.image}
                    alt="Product preview"
                    className="w-16 h-14 rounded-lg object-cover border border-stone-200"
                  />
                  <span className="text-xs text-stone-600">Uploaded product photo preview</span>
                </div>
              )}

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.available}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, available: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  Available for order
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isSpecialOffer}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, isSpecialOffer: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  Mark as Special Offer
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.popular}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, popular: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  Highlight as Popular
                </label>
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={productImageUploading}
                  className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60"
                >
                  {editingProduct ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => {
              setSelectedOrderId(null);
              setOrderStatusNote('');
            }}
          />
          <div
            ref={orderModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vendor-order-detail-title"
            tabIndex={-1}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                    {selectedOrder.id}
                  </span>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
                <h2
                  id="vendor-order-detail-title"
                  className="font-display text-2xl font-semibold text-stone-900"
                >
                  Order from {selectedOrder.customer.fullName}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrderId(null);
                  setOrderStatusNote('');
                }}
                aria-label="Close order details dialog"
                className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <OrderLifecycleTracker
              status={selectedOrder.status}
              hasAssignedRider={Boolean(selectedOrder.assignedRiderId)}
            />

            {/* Customer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                <p className="font-semibold text-stone-500 uppercase tracking-wider">Customer</p>
                <p className="text-sm font-semibold text-stone-900 inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-stone-500" />
                  {selectedOrder.customer.fullName}
                </p>
                <p className="text-stone-700 inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-stone-500" />
                  {selectedOrder.customer.phone}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                <p className="font-semibold text-stone-500 uppercase tracking-wider">
                  Delivery Address
                </p>
                <p className="text-stone-800 leading-relaxed">{selectedOrder.deliveryAddress}</p>
                {selectedOrder.customer.deliveryInstructions && (
                  <p className="text-stone-600">
                    Note: {selectedOrder.customer.deliveryInstructions}
                  </p>
                )}
              </div>
            </div>

            {/* Ordered Items */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-stone-900">Items Ordered</h3>
              <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-4">
                {selectedOrder.items.map((item) => (
                  <li key={item.productId} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                        <ProductVisual
                          image={item.image}
                          illustrationType={item.illustrationType}
                          alt={item.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">
                          <span className="font-semibold tabular-nums">{item.quantity}x</span>{' '}
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500 tabular-nums">
                          {formatNaira(item.unitPrice)} · {item.unitLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-stone-900 tabular-nums shrink-0">
                      {formatNaira(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-stone-900">
                    {formatNaira(selectedOrder.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Delivery fee</span>
                  <span className="tabular-nums font-medium text-stone-900">
                    {selectedOrder.deliveryFee === 0
                      ? 'Free'
                      : formatNaira(selectedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-200 flex justify-between font-semibold text-stone-900">
                  <span>Total</span>
                  <span className="tabular-nums text-base">{formatNaira(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Status History */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-stone-900">Status Timeline</h3>
              <ol className="space-y-1.5 border-l-2 border-stone-200 ml-2 pl-4 text-xs">
                {selectedOrder.statusHistory.map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`}>
                    <span className="font-semibold text-stone-900">{entry.status}</span>{' '}
                    <span className="text-stone-500">
                      · {new Date(entry.timestamp).toLocaleString()}
                    </span>
                    {entry.note && <p className="text-stone-600">{entry.note}</p>}
                  </li>
                ))}
              </ol>
            </div>

            {/* Status Update Actions */}
            {!TERMINAL_ORDER_STATUSES.has(selectedOrder.status) && selectedOrder.assignedRiderId && (
              <div className="pt-3 border-t border-stone-200">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#14532D] font-medium">
                  Assigned to rider <strong>{selectedOrder.assignedRiderName || 'Courier'}</strong>.
                  Pickup and delivery status updates are now managed from the Rider Dashboard.
                </div>
              </div>
            )}

            {!TERMINAL_ORDER_STATUSES.has(selectedOrder.status) && !selectedOrder.assignedRiderId && (
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <input
                  type="text"
                  value={orderStatusNote}
                  onChange={(e) => setOrderStatusNote(e.target.value)}
                  placeholder="Optional note for this status update (e.g. Packed and sealed)..."
                  aria-label="Status update note"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-[#14532D]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  {selectedOrder.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleVendorOrderTransition(
                            selectedOrder.id,
                            'Accepted',
                            orderStatusNote || 'Order accepted by vendor.'
                          )
                        }
                        className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                      >
                        Accept Order
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleVendorOrderTransition(
                            selectedOrder.id,
                            'Rejected',
                            orderStatusNote || 'Rejected by vendor.'
                          )
                        }
                        className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50"
                      >
                        Reject Order
                      </button>
                    </>
                  )}
                  {selectedOrder.status === 'Accepted' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleVendorOrderTransition(
                            selectedOrder.id,
                            'Preparing',
                            orderStatusNote
                          )
                        }
                        className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                      >
                        Mark as Preparing
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleVendorOrderTransition(
                            selectedOrder.id,
                            'Rejected',
                            orderStatusNote || 'Rejected by vendor.'
                          )
                        }
                        className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50"
                      >
                        Reject Order
                      </button>
                    </>
                  )}
                  {selectedOrder.status === 'Preparing' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleVendorOrderTransition(
                          selectedOrder.id,
                          'Ready for Pickup',
                          orderStatusNote
                        )
                      }
                      className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                    >
                      Mark Ready for Pickup
                    </button>
                  )}
                  {selectedOrder.status === 'Ready for Pickup' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleVendorOrderTransition(
                          selectedOrder.id,
                          'Picked Up',
                          orderStatusNote
                        )
                      }
                      className="h-10 px-4 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                    >
                      Mark Picked Up
                    </button>
                  )}
                  {selectedOrder.status === 'Picked Up' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleVendorOrderTransition(
                          selectedOrder.id,
                          'On the Way',
                          orderStatusNote
                        )
                      }
                      className="h-10 px-4 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                    >
                      Mark On the Way
                    </button>
                  )}
                  {selectedOrder.status === 'On the Way' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleVendorOrderTransition(
                          selectedOrder.id,
                          'Delivered',
                          orderStatusNote
                        )
                      }
                      className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => setProductToDelete(null)}
          />
          <div
            ref={deleteModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            tabIndex={-1}
            className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="delete-product-title" className="font-display text-xl font-semibold text-stone-900">
                  Delete &ldquo;{productToDelete.name}&rdquo;?
                </h3>
                <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                  This removes the product from your storefront catalog immediately. Customer carts
                  containing it will automatically mark it unavailable.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Keep Product
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProduct}
                className="h-10 px-4 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
