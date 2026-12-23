'use client';

import React, { useState } from 'react';
import { Plus, Search, ShieldAlert } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { ContractBadge } from '@/components/ui/StatusBadge';
import { ContractCoverageStatus } from '@/types/irams';

export default function AssetsPage() {
  const { state, currentUser, addAsset } = usePrototype();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [coverageFilter, setCoverageFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [assetType, setAssetType] = useState('Desktop PC');
  const [serialNumber, setSerialNumber] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [assetLocation, setAssetLocation] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [contractStatus, setContractStatus] = useState<ContractCoverageStatus>('Under Contract');

  if (!currentUser) return null;

  if (currentUser.Account_Type === 'USER') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center max-w-md mx-auto mt-10">
        <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto mb-2" />
        <h2 className="text-sm font-semibold text-[#0A1A3C]">{t('accessRestricted')}</h2>
        <p className="text-xs text-slate-500 mt-1">
          ICT Asset Registry is restricted to IT Department Staff and IT Contractors.
        </p>
      </div>
    );
  }

  const filtered = state.assets.filter((a) => {
    if (coverageFilter !== 'ALL' && a.Contract_Coverage_Status !== coverageFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = [
        a.Asset_Code,
        a.Serial_Number,
        a.Asset_Type,
        a.Asset_Location,
        a.Device_ID ?? '',
        a.IP_Address ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialNumber.trim() || !assetCode.trim() || !assetLocation.trim()) return;
    addAsset({
      assetType,
      serialNumber,
      assetCode,
      assetLocation,
      deviceId,
      ipAddress,
      contractCoverageStatus: contractStatus,
    });
    setSerialNumber('');
    setAssetCode('');
    setAssetLocation('');
    setDeviceId('');
    setIpAddress('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">
            {t('assetRegistry')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{filtered.length} assets</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white text-xs font-medium transition"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('registerAsset')}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-xs"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('newAssetRecord')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Asset Type</label>
              <input
                type="text"
                value={assetType}
                onChange={(e) => setAssetType(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Asset Code (HSgB)</label>
              <input
                type="text"
                value={assetCode}
                onChange={(e) => setAssetCode(e.target.value)}
                placeholder="HSGBC-PC-2026-0001"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Serial Number</label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="SN-..."
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">{t('location')}</label>
              <input
                type="text"
                value={assetLocation}
                onChange={(e) => setAssetLocation(e.target.value)}
                placeholder="e.g. Wad 6A"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Device ID / IP</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  placeholder="Device ID"
                  className="w-1/2 px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={ipAddress}
                  onChange={(e) => setIpAddress(e.target.value)}
                  placeholder="10.18.x.x"
                  className="w-1/2 px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Contract Coverage</label>
              <select
                value={contractStatus}
                onChange={(e) => setContractStatus(e.target.value as ContractCoverageStatus)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
              >
                <option value="Under Contract">Under Contract</option>
                <option value="KKM Asset">KKM Asset</option>
                <option value="Out of Contract">Out of Contract</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-[#1857D6] text-white font-medium"
            >
              {t('saveAsset')}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('filterPlaceholder')}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>
        <select
          value={coverageFilter}
          onChange={(e) => setCoverageFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
        >
          <option value="ALL">{t('allCoverage')}</option>
          <option value="Under Contract">Under Contract</option>
          <option value="KKM Asset">KKM Asset</option>
          <option value="Out of Contract">Out of Contract</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
                <th className="py-2.5 px-4">Asset Code</th>
                <th className="py-2.5 px-4">Type &amp; Serial</th>
                <th className="py-2.5 px-4">{t('location')}</th>
                <th className="py-2.5 px-4">Device / IP</th>
                <th className="py-2.5 px-4">Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((a) => (
                <tr key={a.Asset_ID} className="hover:bg-[#E0F2FF]/25 transition">
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#1857D6]">
                    {a.Asset_Code}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#0A1A3C]">{a.Asset_Type}</div>
                    <div className="text-[11px] font-mono text-slate-400">{a.Serial_Number}</div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{a.Asset_Location}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 tabular-nums">
                    {a.Device_ID ?? '-'} / {a.IP_Address ?? '-'}
                  </td>
                  <td className="py-2.5 px-4">
                    <ContractBadge status={a.Contract_Coverage_Status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
