'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { createMerchant, updateMerchantKyc, getMerchantByUserId } from '@/lib/store-actions';

type Step = 'basic' | 'kyc' | 'review';

export default function OnboardingPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [step, setStep] = useState<Step>('basic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [merchantCreated, setMerchantCreated] = useState(false);

  const [formData, setFormData] = useState({
    storeName: '',
    storeType: 'KIRANA' as 'KIRANA' | 'MEDICAL',
    address: '',
    city: '',
    pincode: '',
    phone: '',
    licenseNumber: '',
    licenseDocUrl: '',
  });

  // Check if user already has a merchant
  useEffect(() => {
    if (isLoaded && user) {
      checkExistingMerchant();
    }
  }, [isLoaded, user]);

  async function checkExistingMerchant() {
    if (!user?.id) return;

    const merchant = await getMerchantByUserId(user.id);
    if (merchant) {
      // User already has a merchant, redirect to dashboard
      router.push('/marketplace');
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  async function handleBasicInfo() {
    setError(null);
    setLoading(true);

    // Validation
    if (!formData.storeName || !formData.city || !formData.pincode || !formData.phone) {
      setError('Please fill all required fields');
      setLoading(false);
      return;
    }

    try {
      const result = await createMerchant({
        name: formData.storeName,
        type: formData.storeType,
        address: formData.address,
        city: formData.city,
        pincode: formData.pincode,
        phone: formData.phone,
      });

      if (result.ok) {
        setMerchantCreated(true);
        setStep('kyc');
      } else {
        setError(result.error || 'Failed to create store');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleKycUpload() {
    setError(null);
    setLoading(true);

    if (!formData.licenseNumber || !formData.licenseDocUrl) {
      setError('Please provide license number and upload document');
      setLoading(false);
      return;
    }

    try {
      const result = await updateMerchantKyc({
        licenseNumber: formData.licenseNumber,
        licenseDocUrl: formData.licenseDocUrl,
        businessAddress: formData.address,
      });

      if (result.ok) {
        setStep('review');
      } else {
        setError(result.error || 'Failed to update KYC');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleComplete() {
    router.push('/marketplace');
  }

  if (!isLoaded) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <div className="flex min-h-screen items-center justify-center">Please sign in first</div>;
  }

  const progressPercent = step === 'basic' ? 33 : step === 'kyc' ? 66 : 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between">
            <h1 className="text-2xl font-black text-slate-900">Store Onboarding</h1>
            <span className="text-sm font-semibold text-slate-600">{progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Step 1: Basic Info */}
        {step === 'basic' && (
          <div className="rounded-2xl bg-white p-8 shadow-lg">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">Tell us about your store</h2>
              <p className="mt-1 text-sm text-slate-600">Basic information to get started</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Store Name *</label>
                <input
                  type="text"
                  name="storeName"
                  value={formData.storeName}
                  onChange={handleInputChange}
                  placeholder="e.g., Sharma General Store"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Store Type *</label>
                <select
                  name="storeType"
                  value={formData.storeType}
                  onChange={handleInputChange}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="KIRANA">Kirana (Grocery)</option>
                  <option value="MEDICAL">Medical (Pharmacy)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Street address"
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="e.g., Pune"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700">Pincode *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    placeholder="e.g., 411001"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+9198XXXXXXXX"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <button
                onClick={handleBasicInfo}
                disabled={loading}
                className="mt-6 w-full rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'Creating store...' : 'Next: KYC Details →'}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: KYC */}
        {step === 'kyc' && (
          <div className="rounded-2xl bg-white p-8 shadow-lg">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">KYC & License Details</h2>
              <p className="mt-1 text-sm text-slate-600">Upload your business license for verification</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">License Number *</label>
                <input
                  type="text"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleInputChange}
                  placeholder="e.g., FD/2024/0001"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">License Document URL *</label>
                <input
                  type="text"
                  name="licenseDocUrl"
                  value={formData.licenseDocUrl}
                  onChange={handleInputChange}
                  placeholder="https://r2.dev/... (will be auto-filled after upload)"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-xs text-slate-500">You can upload files after initial setup</p>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('basic')}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ← Back
                </button>
                <button
                  onClick={handleKycUpload}
                  disabled={loading}
                  className="flex-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {loading ? 'Saving...' : 'Next: Review →'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 'review' && (
          <div className="rounded-2xl bg-white p-8 shadow-lg">
            <div className="mb-6 text-center">
              <div className="mb-4 text-4xl">✅</div>
              <h2 className="text-2xl font-bold text-slate-900">You're all set!</h2>
              <p className="mt-2 text-sm text-slate-600">Your store has been created and KYC is under review</p>
            </div>

            <div className="space-y-4 rounded-lg bg-slate-50 p-4">
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Store Name</span>
                <span className="font-semibold text-slate-900">{formData.storeName}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-600">Type</span>
                <span className="font-semibold text-slate-900">{formData.storeType}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-600">City</span>
                <span className="font-semibold text-slate-900">{formData.city}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-600">Status</span>
                <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  KYC Pending
                </span>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <p className="font-semibold">What happens next?</p>
              <ul className="mt-2 space-y-1 text-xs">
                <li>✓ Our team will review your KYC documents</li>
                <li>✓ You'll get an approval email (usually within 24 hours)</li>
                <li>✓ Once approved, you can start adding products and scanning inventory</li>
              </ul>
            </div>

            <button
              onClick={handleComplete}
              className="mt-6 w-full rounded-lg bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-3 text-sm font-semibold text-white"
            >
              Go to Marketplace →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
