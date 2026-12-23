'use client';

import React, { useState } from 'react';
import { ShieldAlert, UserPlus } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { AccountType } from '@/types/irams';

export default function UsersPage() {
  const { state, currentUser, addUser } = usePrototype();
  const { t } = useLanguage();
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [positionGrade, setPositionGrade] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [extensionNumber, setExtensionNumber] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [loginId, setLoginId] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('USER');

  if (!currentUser) return null;

  if (currentUser.Account_Type !== 'IT_STAFF') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center max-w-md mx-auto mt-10">
        <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto mb-2" />
        <h2 className="text-sm font-semibold text-[#0A1A3C]">{t('itStaffOnly')}</h2>
        <p className="text-xs text-slate-500 mt-1">
          User directory management is restricted to IT_STAFF accounts.
        </p>
      </div>
    );
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !loginId.trim() || !department.trim()) return;
    addUser({
      name,
      department,
      positionGrade: positionGrade || 'Staf Hospital',
      contactNumber: contactNumber || '012-0000000',
      extensionNumber,
      workLocation: workLocation || department,
      loginId,
      accountType,
    });
    setName('');
    setDepartment('');
    setPositionGrade('');
    setContactNumber('');
    setExtensionNumber('');
    setWorkLocation('');
    setLoginId('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight">
            {t('userDirectory')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {state.users.length} active accounts
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1857D6] hover:bg-[#0F2E7A] text-white text-xs font-medium transition"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {t('addUser')}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-xs"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('newUserAccount')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">{t('loginIdLabel')}</label>
              <input
                type="text"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. ahmad.wad4b"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Account Role</label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as AccountType)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
              >
                <option value="USER">USER (Hospital Staff)</option>
                <option value="CONTRACTOR">CONTRACTOR (Level 1)</option>
                <option value="IT_STAFF">IT_STAFF (Level 2 / Admin)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">{t('department')}</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Position / Grade</label>
              <input
                type="text"
                value={positionGrade}
                onChange={(e) => setPositionGrade(e.target.value)}
                placeholder="e.g. Jururawat U29"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">{t('contactExt')}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="012-..."
                  className="w-2/3 px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={extensionNumber}
                  onChange={(e) => setExtensionNumber(e.target.value)}
                  placeholder="Ext"
                  className="w-1/3 px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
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
              {t('createUser')}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E0F2FF]/40 border-b border-slate-200 text-[11px] font-medium text-[#0F2E7A] uppercase tracking-wider">
                <th className="py-2.5 px-4">Name &amp; Login ID</th>
                <th className="py-2.5 px-4">Department / Grade</th>
                <th className="py-2.5 px-4">{t('location')}</th>
                <th className="py-2.5 px-4">Contact</th>
                <th className="py-2.5 px-4">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {state.users.map((u) => (
                <tr key={u.User_ID} className="hover:bg-[#E0F2FF]/25 transition">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#0A1A3C]">{u.Name}</div>
                    <div className="text-[11px] font-mono text-slate-400">{u.Login_ID}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="text-slate-800">{u.Department}</div>
                    <div className="text-[11px] text-slate-500">{u.Position_Grade}</div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{u.Work_Location}</td>
                  <td className="py-2.5 px-4 text-slate-600 tabular-nums">
                    {u.Contact_Number} (Ext. {u.Extension_Number ?? '-'})
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium bg-[#E0F2FF] text-[#0F2E7A] border border-[#93C5FD]/60">
                      {u.Account_Type}
                    </span>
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
