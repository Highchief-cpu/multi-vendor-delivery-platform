import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  FileCheck2,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { DELIVERY_LOCATIONS, MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute, RiderApplication, RiderVehicleType } from '@/src/types/marketplace';
import { isValidPhoneNumber } from '@/src/utils/formatters';
import { processImageUpload } from '@/src/utils/imageUpload';

interface BecomeRiderPageProps {
  onNavigate: (route: AppRoute) => void;
}

interface RiderFormValues {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  area: string;
  vehicleType: RiderVehicleType;
  plateNumber: string;
  emergencyContact: string;
  availabilityHours: string;
  governmentIdRef: string;
  profilePicture?: string;
}

type RiderFormErrors = Partial<Record<keyof RiderFormValues, string>>;

export function BecomeRiderPage({ onNavigate }: BecomeRiderPageProps) {
  const { currentUser } = useAuth();
  const { riderApplications, submitRiderApplication } = useMarketplace();

  const existingProfile = currentUser
    ? riderApplications.find((r) => r.accountId === currentUser.id)
    : undefined;

  const [values, setValues] = useState<RiderFormValues>(() => ({
    fullName: existingProfile?.fullName ?? (currentUser?.role === 'rider' ? currentUser.fullName : ''),
    phone: existingProfile?.phone ?? (currentUser?.role === 'rider' ? currentUser.phone : ''),
    email: existingProfile?.email ?? (currentUser?.role === 'rider' ? currentUser.email : ''),
    address: existingProfile?.address ?? '',
    area: existingProfile?.area ?? (DELIVERY_LOCATIONS[0]?.area ?? 'Lekki Phase 1'),
    vehicleType: existingProfile?.vehicleType ?? 'motorbike',
    plateNumber:
      existingProfile?.plateNumber && existingProfile.plateNumber !== 'N/A (BICYCLE)'
        ? existingProfile.plateNumber
        : '',
    emergencyContact: existingProfile?.emergencyContact ?? '',
    availabilityHours: existingProfile?.availabilityHours ?? '9:00 AM – 8:00 PM',
    governmentIdRef: existingProfile?.governmentIdRef ?? '',
    profilePicture: existingProfile?.profilePicture,
  }));

  const [errors, setErrors] = useState<RiderFormErrors>({});
  const [imageError, setImageError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [submittedApplication, setSubmittedApplication] = useState<RiderApplication | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof RiderFormValues>(key: K, value: RiderFormValues[K]) => {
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
    const result = await processImageUpload(file, 600, 0.8);
    setIsUploadingImage(false);

    if (result.error) {
      setImageError(result.error);
      return;
    }

    if (result.dataUrl) {
      updateField('profilePicture', result.dataUrl);
    }
  };

  const handleRemoveImage = () => {
    updateField('profilePicture', undefined);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): RiderFormErrors => {
    const next: RiderFormErrors = {};
    if (values.fullName.trim().length < 2) {
      next.fullName = 'Enter your full legal name.';
    }
    if (!isValidPhoneNumber(values.phone)) {
      next.phone = 'Enter a valid phone number (e.g. 0803 123 4567).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (values.address.trim().length < 6) {
      next.address = 'Enter your residential street address.';
    }
    if (values.area.trim().length < 2) {
      next.area = 'Select or specify your primary delivery zone.';
    }
    if (values.vehicleType !== 'bicycle' && values.plateNumber.trim().length < 3) {
      next.plateNumber = 'Enter your vehicle registration / plate number.';
    }
    if (!isValidPhoneNumber(values.emergencyContact)) {
      next.emergencyContact = 'Enter a valid emergency contact phone number.';
    }
    if (values.availabilityHours.trim().length < 4) {
      next.availabilityHours = 'Enter your typical daily availability hours.';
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

    const created = submitRiderApplication({
      fullName: values.fullName,
      phone: values.phone,
      email: values.email,
      address: values.address,
      area: values.area,
      profilePicture: values.profilePicture,
      vehicleType: values.vehicleType,
      plateNumber:
        values.vehicleType === 'bicycle' ? 'N/A (BICYCLE)' : values.plateNumber,
      emergencyContact: values.emergencyContact,
      availabilityHours: values.availabilityHours,
      governmentIdRef: values.governmentIdRef || undefined,
    });

    if (created) {
      setSubmittedApplication(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (submittedApplication) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="bg-[#14532D] text-white px-6 sm:px-8 py-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200 mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Rider Application Received
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Thanks, {submittedApplication.fullName}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-emerald-100 leading-relaxed">
              Your delivery rider application has been saved with status{' '}
              <strong>Pending Verification</strong>.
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
                Pending Verification
              </span>
            </div>

            {submittedApplication.profilePicture && (
              <div className="flex items-center gap-4 p-3 rounded-xl border border-stone-200 bg-stone-50">
                <img
                  src={submittedApplication.profilePicture}
                  alt={submittedApplication.fullName}
                  className="w-16 h-16 rounded-full object-cover border border-stone-200 shrink-0"
                />
                <div className="text-xs text-stone-600">
                  <p className="font-semibold text-stone-900">Uploaded Rider Profile Photo</p>
                  <p>Shown on your Rider Dashboard and assignment summary once approved.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">Rider Contact</p>
                <p className="font-semibold text-stone-900">{submittedApplication.fullName}</p>
                <p className="text-stone-600">{submittedApplication.phone}</p>
                <p className="text-stone-600">{submittedApplication.email}</p>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <p className="text-xs text-stone-500">Vehicle &amp; Registration</p>
                <p className="font-semibold text-stone-900 uppercase">
                  {submittedApplication.vehicleType}
                </p>
                <p className="text-stone-600 font-mono text-xs">
                  Reg: {submittedApplication.plateNumber}
                </p>
                <p className="text-stone-600">Emergency: {submittedApplication.emergencyContact}</p>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1 sm:col-span-2">
                <p className="text-xs text-stone-500">Residential Address &amp; Delivery Zone</p>
                <p className="font-medium text-stone-900">{submittedApplication.address}</p>
                <p className="text-stone-600">
                  Zone: {submittedApplication.area} · Hours: {submittedApplication.availabilityHours}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 flex items-start gap-3 text-xs text-stone-700 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-stone-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-stone-900">Pending Administrator Verification</p>
                <p className="mt-0.5">
                  Delivery dispatch and rider assignment stay locked until reviewed and approved by a
                  platform administrator. Track live status anytime from Application Status.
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

  if (!currentUser || currentUser.role !== 'rider') {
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
              Delivery Partner Onboarding · Step 1 of 2
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
              Create your Delivery Rider account first
            </h1>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Riders create a Rider account before submitting vehicle registration, residential
              address, emergency contact, and profile photo for verification.
              {currentUser && currentUser.role !== 'rider' && (
                <>
                  {' '}
                  You are currently signed in as a <strong>{currentUser.role}</strong>; register or
                  sign in with a rider account to apply.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'register-rider' })}
              className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
            >
              Register Rider Account
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="flex-1 min-h-[46px] px-5 py-3 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 transition-colors"
            >
              Sign In to Existing Rider Account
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
        {/* Left: Onboarding Checklist */}
        <div className="lg:col-span-4 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-2">
              Deliver with {MARKETPLACE_CONFIG.brandName}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight leading-tight">
              Become a verified delivery partner
            </h1>
            <p className="mt-3 text-sm text-stone-600 leading-relaxed">
              Deliver prepared meals, bakery boxes, and daily groceries from trusted local stores
              to neighbourhood customers on your schedule.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-stone-900">How rider onboarding works</h2>
            <ol className="space-y-3 text-xs text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  <strong className="text-stone-900">Complete rider profile:</strong> Submit your
                  profile picture, residential address, vehicle details, and emergency contact.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  <strong className="text-stone-900">Admin verification:</strong> Applications enter
                  the pending review queue for approval or feedback.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#14532D]/10 text-[#14532D] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  <strong className="text-stone-900">Accept assigned deliveries:</strong> Toggle your
                  availability online to receive assigned pickup requests and track routes.
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4 text-xs text-stone-600 space-y-2">
            <p className="font-semibold text-stone-900">Already submitted your details?</p>
            <p className="leading-relaxed">
              Check your review status or open your dashboard once approved.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'application-status' })}
                className="font-semibold text-[#14532D] hover:underline"
              >
                View Application Status →
              </button>
            </div>
          </div>
        </div>

        {/* Right: Rider Application Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="border-b border-stone-200 pb-4">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Become a Rider Application
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Fields marked with <span className="text-red-600">*</span> are required for courier
              verification.
            </p>
          </div>

          {/* Profile Picture Upload */}
          <div>
            <label
              htmlFor="rider-photo-upload"
              className="block text-sm font-medium text-stone-800 mb-1.5"
            >
              Profile Picture (optional)
            </label>
            <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {values.profilePicture ? (
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={values.profilePicture}
                    alt="Rider profile preview"
                    className="w-16 h-16 rounded-full object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">
                      Profile photo ready
                    </p>
                    <p className="text-xs text-stone-500">
                      Compressed automatically for browser persistence.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-white border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-stone-800">Upload a clear headshot</p>
                    <p className="text-xs text-stone-500">JPG, PNG, or WebP up to 10 MB</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  id="rider-photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="sr-only"
                />
                <label
                  htmlFor="rider-photo-upload"
                  className="cursor-pointer inline-flex items-center justify-center h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
                >
                  {isUploadingImage
                    ? 'Processing...'
                    : values.profilePicture
                      ? 'Replace Photo'
                      : 'Choose Photo'}
                </label>
                {values.profilePicture && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    aria-label="Remove profile picture"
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

          {/* Personal Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="rider-full-name"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-full-name"
                  type="text"
                  value={values.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="e.g. Tunde Adebayo"
                  aria-invalid={Boolean(errors.fullName)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.fullName
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.fullName && (
                <p role="alert" className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rider-phone"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Phone Number <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-phone"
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
                htmlFor="rider-email"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="rider@example.com"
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
          </div>

          {/* Address & Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="rider-address"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Residential Address <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-address"
                  type="text"
                  value={values.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="e.g. 14 Kusenla Road, Ikate, Lekki"
                  aria-invalid={Boolean(errors.address)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.address
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.address && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.address}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rider-area"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Delivery Zone <span className="text-red-600">*</span>
              </label>
              <select
                id="rider-area"
                value={values.area}
                onChange={(e) => updateField('area', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 focus:outline-none focus:border-[#14532D]"
              >
                {DELIVERY_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.area}>
                    {loc.label}
                  </option>
                ))}
              </select>
              {errors.area && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.area}
                </p>
              )}
            </div>
          </div>

          {/* Vehicle Type & Registration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="rider-vehicle-type"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Vehicle Type <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Bike className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="rider-vehicle-type"
                  value={values.vehicleType}
                  onChange={(e) => updateField('vehicleType', e.target.value as RiderVehicleType)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 focus:outline-none focus:border-[#14532D]"
                >
                  <option value="motorbike">Dispatch Motorbike</option>
                  <option value="bicycle">Bicycle</option>
                  <option value="car">Compact Car</option>
                  <option value="van">Delivery Van</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="rider-plate"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Vehicle Registration Details{' '}
                {values.vehicleType === 'bicycle' ? '(Optional)' : <span className="text-red-600">*</span>}
              </label>
              <input
                id="rider-plate"
                type="text"
                disabled={values.vehicleType === 'bicycle'}
                value={values.vehicleType === 'bicycle' ? 'N/A (BICYCLE)' : values.plateNumber}
                onChange={(e) => updateField('plateNumber', e.target.value)}
                placeholder="e.g. LND-482-KD · Bajaj Boxer"
                aria-invalid={Boolean(errors.plateNumber)}
                className={`w-full h-11 px-3 rounded-xl border text-sm bg-white disabled:bg-stone-50 focus:outline-none ${
                  errors.plateNumber
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-stone-300 focus:border-[#14532D]'
                }`}
              />
              {errors.plateNumber && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.plateNumber}
                </p>
              )}
            </div>
          </div>

          {/* Emergency Contact, Hours & ID Ref */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="rider-emergency-contact"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Emergency Contact <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <PhoneCall className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-emergency-contact"
                  type="tel"
                  value={values.emergencyContact}
                  onChange={(e) => updateField('emergencyContact', e.target.value)}
                  placeholder="0803 987 6543"
                  aria-invalid={Boolean(errors.emergencyContact)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.emergencyContact
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.emergencyContact && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.emergencyContact}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rider-hours"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Availability Hours <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-hours"
                  type="text"
                  value={values.availabilityHours}
                  onChange={(e) => updateField('availabilityHours', e.target.value)}
                  placeholder="9:00 AM – 8:00 PM"
                  aria-invalid={Boolean(errors.availabilityHours)}
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm bg-white focus:outline-none ${
                    errors.availabilityHours
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
              </div>
              {errors.availabilityHours && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {errors.availabilityHours}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rider-id-ref"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Licence / ID Ref (optional)
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rider-id-ref"
                  type="text"
                  value={values.governmentIdRef}
                  onChange={(e) => updateField('governmentIdRef', e.target.value)}
                  placeholder="e.g. DL-9284102"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-stone-500">
              Demo rider records persist locally in this browser&apos;s{' '}
              <code className="font-mono">localStorage</code>.
            </p>
            <button
              type="submit"
              disabled={isUploadingImage}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
            >
              Submit Rider Application
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
