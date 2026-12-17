import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  ImagePlus,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { DELIVERY_LOCATIONS, MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute, CategoryId, VendorApplication } from '@/src/types/marketplace';
import { formatNaira, isValidPhoneNumber } from '@/src/utils/formatters';
import { processImageUpload } from '@/src/utils/imageUpload';
import {
  formatDisplayWhatsAppNumber,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
} from '@/src/utils/whatsapp';

interface BecomeVendorPageProps {
  onNavigate: (route: AppRoute) => void;
}

interface FormValues {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  businessAddress: string;
  area: string;
  categoryId: CategoryId;
  description: string;
  openingHours: string;
  deliveryFee: string;
  minimumOrder: string;
  deliveryTimeEstimate: string;
  logoOrCoverImage?: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL_VALUES: FormValues = {
  businessName: '',
  ownerName: '',
  email: '',
  phone: '',
  whatsappNumber: '',
  businessAddress: '',
  area: DELIVERY_LOCATIONS[0]?.area ?? 'Lekki Phase 1',
  categoryId: 'restaurants',
  description: '',
  openingHours: '8:00 AM – 9:00 PM',
  deliveryFee: '1200',
  minimumOrder: '3000',
  deliveryTimeEstimate: '25–40 min',
  logoOrCoverImage: undefined,
};

export function BecomeVendorPage({ onNavigate }: BecomeVendorPageProps) {
  const { currentUser } = useAuth();
  const { submitVendorApplication, categories, activeCategories } = useMarketplace();
  const [values, setValues] = useState<FormValues>(() => ({
    ...INITIAL_VALUES,
    ownerName: currentUser?.role === 'vendor' ? currentUser.fullName : '',
    email: currentUser?.role === 'vendor' ? currentUser.email : '',
    phone: currentUser?.role === 'vendor' ? currentUser.phone : '',
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [imageError, setImageError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [submittedApplication, setSubmittedApplication] = useState<VendorApplication | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    setIsUploadingImage(true);
    const result = await processImageUpload(file, 800, 0.78);
    setIsUploadingImage(false);

    if (result.error) {
      setImageError(result.error);
      return;
    }

    if (result.dataUrl) {
      updateField('logoOrCoverImage', result.dataUrl);
    }
  };

  const handleRemoveImage = () => {
    updateField('logoOrCoverImage', undefined);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (values.businessName.trim().length < 2) {
      next.businessName = 'Enter your registered or trading business name.';
    }
    if (values.ownerName.trim().length < 2) {
      next.ownerName = "Enter the business owner's full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = 'Enter a valid business email address.';
    }
    if (!isValidPhoneNumber(values.phone)) {
      next.phone = 'Enter a valid phone number (e.g. 0803 123 4567).';
    }
    if (!isValidWhatsAppNumber(values.whatsappNumber)) {
      next.whatsappNumber =
        'Enter a valid WhatsApp business number (e.g. 0803 123 4567 or +234 803 123 4567).';
    }
    if (values.businessAddress.trim().length < 6) {
      next.businessAddress = 'Enter a complete street address or landmark.';
    }
    if (values.area.trim().length < 2) {
      next.area = 'Specify the neighbourhood or delivery zone.';
    }
    if (values.description.trim().length < 20) {
      next.description = 'Describe what your store sells in at least 20 characters.';
    }
    if (values.openingHours.trim().length < 4) {
      next.openingHours = 'Specify your daily opening hours (e.g. 8:00 AM – 9:00 PM).';
    }

    const fee = Number(values.deliveryFee);
    if (!Number.isFinite(fee) || fee < 0) {
      next.deliveryFee = 'Enter a valid delivery fee (0 or higher).';
    }

    const minOrder = Number(values.minimumOrder);
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      next.minimumOrder = 'Enter a valid minimum order amount (0 or higher).';
    }

    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const created = submitVendorApplication({
      businessName: values.businessName,
      ownerName: values.ownerName,
      email: values.email,
      phone: values.phone,
      whatsappNumber: values.whatsappNumber,
      businessAddress: values.businessAddress,
      area: values.area,
      categoryId: values.categoryId,
      description: values.description,
      logoOrCoverImage: values.logoOrCoverImage,
      openingHours: values.openingHours,
      deliveryFee: Number(values.deliveryFee) || 0,
      minimumOrder: Number(values.minimumOrder) || 0,
      deliveryTimeEstimate: values.deliveryTimeEstimate || '25–40 min',
    });

    setSubmittedApplication(created);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const normalizedWhatsAppPreview = normalizeWhatsAppNumber(values.whatsappNumber);
  const whatsappLooksValid =
    values.whatsappNumber.trim().length > 0 && isValidWhatsAppNumber(values.whatsappNumber);

  if (submittedApplication) {
    const categoryName =
      categories.find((c) => c.id === submittedApplication.categoryId)?.name ??
      submittedApplication.categoryId;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="bg-[#14532D] text-white px-6 sm:px-8 py-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200 mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Application Received
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Thanks, {submittedApplication.ownerName}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-emerald-100 leading-relaxed">
              Your vendor application for <strong>{submittedApplication.businessName}</strong> has
              been saved with status <strong>Pending Review</strong>.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200">
              <div>
                <p className="text-xs uppercase tracking-wider text-stone-500">Application Reference</p>
                <p className="text-lg font-semibold text-stone-900 tabular-nums">
                  {submittedApplication.id}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5" />
                Pending Review
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">Business &amp; Category</p>
                <p className="font-semibold text-stone-900">{submittedApplication.businessName}</p>
                <p className="text-stone-600">{categoryName}</p>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">WhatsApp Order Line</p>
                <p className="font-semibold text-stone-900 tabular-nums">
                  {formatDisplayWhatsAppNumber(submittedApplication.whatsappNumber)}
                </p>
                <p className="text-stone-600">{submittedApplication.email}</p>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">Store Location</p>
                <p className="font-medium text-stone-900">{submittedApplication.businessAddress}</p>
                <p className="text-stone-600">{submittedApplication.area}</p>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">Hours &amp; Delivery Terms</p>
                <p className="font-medium text-stone-900">{submittedApplication.openingHours}</p>
                <p className="text-stone-600">
                  Delivery {formatNaira(submittedApplication.deliveryFee)} · Min. order{' '}
                  {formatNaira(submittedApplication.minimumOrder)}
                </p>
              </div>
            </div>

            {submittedApplication.logoOrCoverImage && (
              <div className="flex items-center gap-4 p-3 rounded-xl border border-stone-200 bg-stone-50">
                <img
                  src={submittedApplication.logoOrCoverImage}
                  alt={submittedApplication.businessName}
                  className="w-20 h-16 rounded-lg object-cover border border-stone-200 shrink-0"
                />
                <div className="text-xs text-stone-600">
                  <p className="font-semibold text-stone-900">Uploaded Storefront Image</p>
                  <p>Will appear as your store banner once approved.</p>
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 flex items-start gap-3 text-xs text-stone-700 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-stone-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-stone-900">Pending Administrator Approval</p>
                <p className="mt-0.5">
                  Your storefront will remain offline until reviewed and approved by a platform
                  administrator. Track live updates anytime from your Application Status page.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'application-status' })}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
              >
                <FileCheck2 className="w-4 h-4" />
                View Application Status
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4" />
                Return to Marketplace
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'vendor') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </button>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-10 space-y-6 shadow-xs">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-2">
              Vendor Onboarding · Step 1 of 2
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
              Create your Vendor Partner account first
            </h1>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Business owners create a Vendor account before submitting store details. Registration
              creates a pending account and unlocks the business application form; storefront access
              activates after administrator approval.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'register-vendor' })}
              className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
            >
              Register Vendor Account
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="flex-1 min-h-[46px] px-5 py-3 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 transition-colors"
            >
              Sign In to Existing Vendor Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6 min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Onboarding Pitch & Checklist */}
        <div className="lg:col-span-4 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-2">
              Partner with {MARKETPLACE_CONFIG.brandName}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight leading-tight">
              Bring your local store online in minutes
            </h1>
            <p className="mt-3 text-sm text-stone-600 leading-relaxed">
              Reach neighbourhood customers browsing restaurants, bakeries, groceries, and daily
              essentials. Receive clean, itemized orders straight on your WhatsApp business line.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-stone-900">How vendor onboarding works</h2>
            <ol className="space-y-3 text-xs text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  <strong className="text-stone-900">Submit business profile:</strong> Provide store
                  details, opening hours, logo/image, and your WhatsApp order line.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  <strong className="text-stone-900">Application review:</strong> Applications enter
                  a pending queue until approved by an admin.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  <strong className="text-stone-900">Manage products &amp; go live:</strong> Once
                  approved, your storefront appears in discovery and you can add products from the
                  Vendor Dashboard.
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4 text-xs text-stone-600 space-y-2">
            <p className="font-semibold text-stone-900">Already submitted an application?</p>
            <p className="leading-relaxed">
              Check your review progress anytime on your Application Status page.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'application-status' })}
                className="font-semibold text-[#14532D] hover:underline"
              >
                Application Status →
              </button>
            </div>
          </div>
        </div>

        {/* Right: Registration Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="border-b border-stone-200 pb-4">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Vendor Registration Application
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Fields marked with <span className="text-red-600">*</span> are required for store
              verification.
            </p>
          </div>

          {/* Business Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="vendor-business-name"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Business Name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-business-name"
                  type="text"
                  value={values.businessName}
                  onChange={(e) => updateField('businessName', e.target.value)}
                  placeholder="e.g. Eko Spice Kitchen"
                  aria-invalid={Boolean(errors.businessName)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.businessName
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.businessName && (
                <p role="alert" className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.businessName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-owner-name"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Owner&apos;s Full Name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-owner-name"
                  type="text"
                  value={values.ownerName}
                  onChange={(e) => updateField('ownerName', e.target.value)}
                  placeholder="e.g. Adaobi Nwosu"
                  aria-invalid={Boolean(errors.ownerName)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.ownerName
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.ownerName && (
                <p role="alert" className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.ownerName}
                </p>
              )}
            </div>
          </div>

          {/* Contact & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="vendor-email"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Business Email <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="orders@store.ng"
                  aria-invalid={Boolean(errors.email)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.email
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.email && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-phone"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Phone Number <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-phone"
                  type="tel"
                  value={values.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="0803 123 4567"
                  aria-invalid={Boolean(errors.phone)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.phone
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.phone && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-whatsapp"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                WhatsApp Business <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <MessageSquare className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-whatsapp"
                  type="tel"
                  value={values.whatsappNumber}
                  onChange={(e) => updateField('whatsappNumber', e.target.value)}
                  placeholder="0803 123 4567"
                  aria-invalid={Boolean(errors.whatsappNumber)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.whatsappNumber
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.whatsappNumber ? (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.whatsappNumber}
                </p>
              ) : (
                normalizedWhatsAppPreview && (
                  <p
                    className={`mt-1 text-[11px] ${
                      whatsappLooksValid ? 'text-[#14532D]' : 'text-stone-500'
                    }`}
                  >
                    Normalized: +{normalizedWhatsAppPreview}
                  </p>
                )
              )}
            </div>
          </div>

          {/* Address & Area */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="vendor-address"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Business Address <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-address"
                  type="text"
                  value={values.businessAddress}
                  onChange={(e) => updateField('businessAddress', e.target.value)}
                  placeholder="e.g. 24 Admiralty Way, near First Bank"
                  aria-invalid={Boolean(errors.businessAddress)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.businessAddress
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.businessAddress && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.businessAddress}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-area"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Neighbourhood / Area <span className="text-red-600">*</span>
              </label>
              <input
                id="vendor-area"
                type="text"
                list="vendor-area-suggestions"
                value={values.area}
                onChange={(e) => updateField('area', e.target.value)}
                placeholder="e.g. Lekki Phase 1"
                aria-invalid={Boolean(errors.area)}
                className={`w-full h-11 px-3 rounded-xl border text-sm bg-white focus:outline-none ${
                  errors.area
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-stone-300 focus:border-[#14532D]'
                }`}
              />
              <datalist id="vendor-area-suggestions">
                {DELIVERY_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.area} />
                ))}
              </datalist>
              {errors.area && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.area}
                </p>
              )}
            </div>
          </div>

          {/* Category & Opening Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="vendor-category"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Business Category <span className="text-red-600">*</span>
              </label>
              <select
                id="vendor-category"
                value={values.categoryId}
                onChange={(e) => updateField('categoryId', e.target.value as CategoryId)}
                className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 focus:outline-none focus:border-[#14532D]"
              >
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="vendor-hours"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Opening Hours <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vendor-hours"
                  type="text"
                  value={values.openingHours}
                  onChange={(e) => updateField('openingHours', e.target.value)}
                  placeholder="e.g. 8:00 AM – 9:00 PM"
                  aria-invalid={Boolean(errors.openingHours)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.openingHours
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.openingHours && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.openingHours}
                </p>
              )}
            </div>
          </div>

          {/* Delivery Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="vendor-delivery-fee"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Delivery Fee (₦)
              </label>
              <input
                id="vendor-delivery-fee"
                type="number"
                min={0}
                step={100}
                value={values.deliveryFee}
                onChange={(e) => updateField('deliveryFee', e.target.value)}
                aria-invalid={Boolean(errors.deliveryFee)}
                className={`w-full h-11 px-3 rounded-xl border text-sm bg-white tabular-nums focus:outline-none ${
                  errors.deliveryFee
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-stone-300 focus:border-[#14532D]'
                }`}
              />
              {errors.deliveryFee && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.deliveryFee}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-min-order"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Minimum Order (₦)
              </label>
              <input
                id="vendor-min-order"
                type="number"
                min={0}
                step={100}
                value={values.minimumOrder}
                onChange={(e) => updateField('minimumOrder', e.target.value)}
                aria-invalid={Boolean(errors.minimumOrder)}
                className={`w-full h-11 px-3 rounded-xl border text-sm bg-white tabular-nums focus:outline-none ${
                  errors.minimumOrder
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-stone-300 focus:border-[#14532D]'
                }`}
              />
              {errors.minimumOrder && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.minimumOrder}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vendor-prep-time"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Delivery Estimate
              </label>
              <input
                id="vendor-prep-time"
                type="text"
                value={values.deliveryTimeEstimate}
                onChange={(e) => updateField('deliveryTimeEstimate', e.target.value)}
                placeholder="25–40 min"
                className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="vendor-description"
              className="block text-sm font-medium text-stone-800 mb-1.5"
            >
              Business Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="vendor-description"
              rows={3}
              value={values.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Tell customers about your specialties, freshly prepared dishes, or pantry selection..."
              aria-invalid={Boolean(errors.description)}
              className={`w-full p-3 rounded-xl border text-sm bg-white focus:outline-none ${
                errors.description
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-stone-300 focus:border-[#14532D]'
              }`}
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs text-red-700">
                {errors.description}
              </p>
            )}
          </div>

          {/* Business Logo / Cover Image Upload */}
          <div>
            <label
              htmlFor="vendor-image-upload"
              className="block text-sm font-medium text-stone-800 mb-1.5"
            >
              Business Logo or Storefront Image (optional)
            </label>
            <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {values.logoOrCoverImage ? (
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={values.logoOrCoverImage}
                    alt="Uploaded store preview"
                    className="w-24 h-18 rounded-lg object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">Image ready</p>
                    <p className="text-xs text-stone-500">
                      Compressed automatically for browser persistence.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-stone-800">Upload a store photo or logo</p>
                    <p className="text-xs text-stone-500">JPG, PNG, or WebP up to 10 MB</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  id="vendor-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="sr-only"
                />
                <label
                  htmlFor="vendor-image-upload"
                  className="cursor-pointer inline-flex items-center justify-center h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
                >
                  {isUploadingImage
                    ? 'Processing...'
                    : values.logoOrCoverImage
                      ? 'Replace Image'
                      : 'Choose Image'}
                </label>
                {values.logoOrCoverImage && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    aria-label="Remove uploaded store image"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-stone-300 bg-white text-stone-600 hover:text-red-700 hover:border-red-300 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            {imageError && (
              <p role="alert" className="mt-1.5 text-xs text-red-700">
                {imageError}
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-stone-500">
              Demo application data is stored in this browser&apos;s{' '}
              <code className="font-mono">localStorage</code>.
            </p>
            <button
              type="submit"
              disabled={isUploadingImage}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
            >
              Submit Vendor Application
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
