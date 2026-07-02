"use client";

import { useState } from "react";

const STEPS = [
  { id: "type", label: "Store type" },
  { id: "owner", label: "Owner details" },
  { id: "license", label: "License upload" },
  { id: "review", label: "Review & submit" },
];

export function AdminOnboardingPanel() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    type: "KIRANA" as "KIRANA" | "MEDICAL",
    name: "",
    ownerName: "",
    phone: "",
    whatsapp: "",
    address: "",
    city: "",
    pincode: "",
    licenseNumber: "",
    notes: "",
  });
  const [submitted, setSubmitted] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm({ ...form, [k]: v });
  }

  function submit() {
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="card p-8 text-center">
        <div className="mb-3 text-5xl">🎉</div>
        <h3 className="text-xl font-bold text-slate-900">Merchant application submitted</h3>
        <p className="mt-2 text-sm text-slate-600">
          <b>{form.name}</b> has been queued for KYC review. The platform admin will verify
          the license and approve within 24 hours.
        </p>
        <div className="mt-4 inline-flex rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
          Status: <b className="ml-1">Pending</b>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-emerald-900">
        <b>🧭 Vendor onboarding wizard.</b> Walk new merchants through store registration,
        license upload, and KYC submission — all in 4 guided steps.
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex flex-1 items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                  i < step
                    ? "bg-emerald-500 text-white"
                    : i === step
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <div className={`mt-1 text-[10px] font-semibold ${i <= step ? "text-slate-900" : "text-slate-500"}`}>
                {s.label}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`mx-2 h-0.5 flex-1 ${i < step ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Form steps */}
      <div className="card p-5">
        {step === 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">What kind of store?</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {(["KIRANA", "MEDICAL"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => update("type", t)}
                  className={`rounded-xl border-2 p-4 text-left ${form.type === t ? "border-indigo-500 bg-indigo-50/40" : "border-slate-200 hover:bg-slate-50"}`}
                >
                  <div className="text-2xl">{t === "KIRANA" ? "🛒" : "💊"}</div>
                  <div className="mt-2 font-bold">{t === "KIRANA" ? "Kirana / Grocery" : "Medical / Pharmacy"}</div>
                  <div className="text-xs text-slate-600">
                    {t === "KIRANA"
                      ? "FMCG, perishables, staples. FSSAI license required."
                      : "OTC + Rx drugs. Drug / Pharmacy Council license required."}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Owner details</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Store name" value={form.name} onChange={(v) => update("name", v)} />
              <Field label="Owner full name" value={form.ownerName} onChange={(v) => update("ownerName", v)} />
              <Field label="Phone" value={form.phone} onChange={(v) => update("phone", v)} placeholder="+91XXXXXXXXXX" />
              <Field label="WhatsApp" value={form.whatsapp} onChange={(v) => update("whatsapp", v)} placeholder="+91XXXXXXXXXX" />
              <Field label="Address" value={form.address} onChange={(v) => update("address", v)} className="md:col-span-2" />
              <Field label="City" value={form.city} onChange={(v) => update("city", v)} />
              <Field label="PIN code" value={form.pincode} onChange={(v) => update("pincode", v)} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              {form.type === "MEDICAL" ? "Drug license upload" : "FSSAI license"}
            </h3>
            <Field
              label="License number"
              value={form.licenseNumber}
              onChange={(v) => update("licenseNumber", v)}
              placeholder={form.type === "MEDICAL" ? "MH-PHARM-2026-XXXXX" : "FSSAI-XXXXXXXXXXXXXX"}
            />
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <div className="text-3xl">📄</div>
              <div className="mt-2 text-sm font-semibold text-slate-700">Upload license PDF / photo</div>
              <div className="text-xs text-slate-500">Drag & drop, or click to browse (demo: upload skipped)</div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Review & submit</h3>
            <dl className="grid gap-2 text-sm">
              <Row k="Store type" v={form.type === "MEDICAL" ? "💊 Medical" : "🛒 Kirana"} />
              <Row k="Store name" v={form.name} />
              <Row k="Owner" v={form.ownerName} />
              <Row k="Phone" v={form.phone} />
              <Row k="WhatsApp" v={form.whatsapp} />
              <Row k="Address" v={`${form.address}, ${form.city} ${form.pincode}`} />
              <Row k="License" v={form.licenseNumber} />
            </dl>
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              <b>⏱️ KYC review timeline:</b> Kirana stores are typically approved in 24 hours.
              Medical stores undergo manual license verification and take 48–72 hours.
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-between">
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            ← Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Continue →
            </button>
          ) : (
            <button
              onClick={submit}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Submit for KYC review ✓
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, placeholder, className,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3 rounded-lg bg-slate-50 px-3 py-2">
      <dt className="w-32 text-xs font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
      <dd className="flex-1 text-sm text-slate-900">{v || <span className="italic text-slate-400">—</span>}</dd>
    </div>
  );
}
