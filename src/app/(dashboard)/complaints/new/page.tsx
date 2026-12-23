'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';

export default function NewComplaintPage() {
  const router = useRouter();
  const { state, currentUser, submitComplaint } = usePrototype();
  const { t } = useLanguage();

  const [categoryId, setCategoryId] = useState<number>(1);
  const [otherCategoryDetail, setOtherCategoryDetail] = useState('');
  const [assetSerialOrCode, setAssetSerialOrCode] = useState('');
  const [complaintLocation, setComplaintLocation] = useState(currentUser?.Work_Location ?? '');
  const [problemDescription, setProblemDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser?.Work_Location) {
      setComplaintLocation(currentUser.Work_Location);
    }
  }, [currentUser?.Work_Location]);

  if (!currentUser) return null;

  const selectedCategory = state.categories.find((c) => c.Category_ID === categoryId);
  const isOtherCategory = selectedCategory?.Category_Name === 'Lain-lain';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!complaintLocation.trim() || !problemDescription.trim()) {
      setError('Sila lengkapkan Lokasi Bertugas dan Perincian Masalah.');
      return;
    }
    if (isOtherCategory && !otherCategoryDetail.trim()) {
      setError('Sila nyatakan jenis masalah untuk kategori Lain-lain.');
      return;
    }

    setSubmitting(true);
    setError('');

    const { complaint, error: submitErr } = await submitComplaint({
      categoryId,
      otherCategoryDetail: isOtherCategory ? otherCategoryDetail : undefined,
      assetSerialOrCode,
      complaintLocation,
      problemDescription,
    });

    setSubmitting(false);

    if (submitErr || !complaint) {
      setError(submitErr || 'Gagal menghantar aduan ke pangkalan data.');
      return;
    }

    router.push(`/complaints/${complaint.Complaint_ID}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F2E7A] hover:text-[#1857D6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t('back')}
        </Link>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#E0F2FF] text-[#0F2E7A] border border-[#93C5FD]/60">
          {t('formRef')}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-[#E0F2FF]/35">
          <h1 className="text-base font-semibold text-[#0A1A3C]">{t('formTitle')}</h1>
          <p className="text-xs text-slate-600 mt-0.5">{t('formDesc')}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Auto-populated User Details (6 fields) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-md bg-[#f4f7fb] border border-slate-200 text-xs">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('complainant')}
              </span>
              <span className="font-medium text-[#0A1A3C]">{currentUser.Name}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('department')}
              </span>
              <span className="font-medium text-[#0A1A3C]">{currentUser.Department}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('positionGrade')}
              </span>
              <span className="font-medium text-[#0A1A3C]">{currentUser.Position_Grade}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('contactNo')}
              </span>
              <span className="font-medium text-[#0A1A3C] tabular-nums">
                {currentUser.Contact_Number}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('extNo')}
              </span>
              <span className="font-medium text-[#0A1A3C] tabular-nums">
                {currentUser.Extension_Number ?? '-'}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                {t('workLocation')}
              </span>
              <span className="font-medium text-[#0A1A3C]">{currentUser.Work_Location}</span>
            </div>
          </div>

          {/* Editable Lokasi Bertugas (if issue is at specific room/ward) & Kategori Masalah */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('problemCategory')} <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  setError('');
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              >
                {state.categories.map((cat) => (
                  <option key={cat.Category_ID} value={cat.Category_ID}>
                    {cat.Category_Name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('workLocation')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={complaintLocation}
                onChange={(e) => {
                  setComplaintLocation(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Kaunter Jururawat Wad 6A"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                required
              />
            </div>
          </div>

          {/* Conditional Input when Lain-lain is selected */}
          {isOtherCategory && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('pleaseSpecify')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={otherCategoryDetail}
                onChange={(e) => {
                  setOtherCategoryDetail(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Sistem HIS, HRMIS, Telefon IP, Projektor..."
                className="w-full px-3 py-2 text-xs border border-[#3B82F6] rounded-md bg-[#E0F2FF]/20 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                required
              />
            </div>
          )}

          {/* Optional No. Siri Aset (jika berkenaan) */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('assetSerialOptional')}
            </label>
            <input
              type="text"
              value={assetSerialOrCode}
              onChange={(e) => setAssetSerialOrCode(e.target.value)}
              placeholder={t('assetSerialPlaceholder')}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          {/* Perincian Masalah */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('problemDetails')} <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={problemDescription}
              onChange={(e) => {
                setProblemDescription(e.target.value);
                setError('');
              }}
              placeholder="..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">{t('noUploadNote')}</p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              {t('cancel')}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-[#024950] hover:bg-[#003135] disabled:opacity-60 text-white text-xs font-medium transition"
            >
              {submitting ? 'Submitting...' : t('submitComplaint')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
