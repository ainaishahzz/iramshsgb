'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, UserCircle } from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';
import { AccountType } from '@/types/irams';
import {
  HSGB_DEPARTMENT_RECORDS,
  formatDepartmentLabel,
  isListedDepartment,
} from '@/lib/departments';
import { IRAMS_POSITION_RECORDS, isListedPosition } from '@/lib/constants/positions';

const ROLE_DISPLAY: Record<AccountType, string> = {
  USER: 'Hospital Staff (USER)',
  CONTRACTOR: 'IT Contractor (Level 1 Support)',
  IT_STAFF: 'IT Department Staff (Level 2 & Admin)',
};

export default function ProfilePage() {
  const { currentUser, updateUserProfile } = usePrototype();
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [positionGrade, setPositionGrade] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [extensionNumber, setExtensionNumber] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileToast, setProfileToast] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordToast, setPasswordToast] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.Name);
    setDepartment(currentUser.Department);
    setPositionGrade(currentUser.Position_Grade);
    setContactNumber(currentUser.Contact_Number);
    setExtensionNumber(currentUser.Extension_Number ?? '');
    setWorkLocation(currentUser.Work_Location);
  }, [currentUser]);

  if (!currentUser) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!name.trim() || !department.trim() || !workLocation.trim()) {
      setProfileError('Full Name, Department, and Work Location are required.');
      return;
    }

    setSavingProfile(true);
    setProfileError('');
    setProfileToast('');

    const { error } = await updateUserProfile({
      name,
      department,
      positionGrade,
      contactNumber,
      extensionNumber,
      workLocation,
    });

    setSavingProfile(false);

    if (error) {
      setProfileError(error);
      return;
    }

    setProfileToast(t('profileSavedMsg'));
    setTimeout(() => setProfileToast(''), 4000);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordToast('');

    if (newPassword.length < 6) {
      setPasswordError(t('passwordLengthErr'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('passwordMismatchErr'));
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordError(error.message);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordToast(t('passwordUpdatedMsg'));
    setTimeout(() => setPasswordToast(''), 4000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-[#0A1A3C] tracking-tight flex items-center gap-2">
          <UserCircle className="w-5 h-5 text-[#1857D6]" />
          {t('profileTitle')}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">{t('profileSubtitle')}</p>
      </div>

      {/* Read-Only Account Identity */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          {t('accountIdentity')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-md bg-[#f4f7fb] border border-slate-200">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              {t('loginIdLabel')}
            </span>
            <span className="font-mono font-semibold text-[#0A1A3C] mt-0.5 block">
              {currentUser.Login_ID}
            </span>
          </div>
          <div className="p-3 rounded-md bg-[#f4f7fb] border border-slate-200">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              {t('accountRoleLabel')}
            </span>
            <span className="font-semibold text-[#1857D6] mt-0.5 block">
              {ROLE_DISPLAY[currentUser.Account_Type]}
            </span>
          </div>
        </div>
      </div>

      {/* Editable Profile Fields */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('editableDetails')}
          </h2>
        </div>

        {profileError && (
          <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {profileError}
          </div>
        )}
        {profileToast && (
          <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{profileToast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {t('fullName')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {t('deptUnit')} <span className="text-red-500">*</span>
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            >
              <option value="">-- Select Department / Pilih Jabatan --</option>
              {department && !isListedDepartment(department) && (
                <option value={department}>{department}</option>
              )}
              {HSGB_DEPARTMENT_RECORDS.map((dept) => (
                <option key={dept.id} value={dept.value}>
                  {formatDepartmentLabel(dept)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">{t('positionGrade')}</label>
            <select
              value={positionGrade}
              onChange={(e) => setPositionGrade(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            >
              <option value="">-- Pilih Jawatan --</option>
              {positionGrade && !isListedPosition(positionGrade) && (
                <option value={positionGrade}>{positionGrade}</option>
              )}
              {IRAMS_POSITION_RECORDS.map((pos) => (
                <option key={pos.id} value={pos.name}>
                  {pos.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">{t('workLocation')}</label>
            <input
              type="text"
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">{t('contactNo')}</label>
            <input
              type="text"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">{t('extNo')}</label>
            <input
              type="text"
              value={extensionNumber}
              onChange={(e) => setExtensionNumber(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 rounded-md bg-[#024950] hover:bg-[#003135] disabled:opacity-60 text-white text-xs font-medium transition"
          >
            {savingProfile ? 'Saving...' : t('saveProfile')}
          </button>
        </div>
      </form>

      {/* Optional Change Password Form */}
      <form
        onSubmit={handleUpdatePassword}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <Lock className="w-3.5 h-3.5 text-[#1857D6]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t('changePassword')}
          </h2>
        </div>

        {passwordError && (
          <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {passwordError}
          </div>
        )}
        {passwordToast && (
          <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{passwordToast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {t('currentPassword')}
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">{t('newPassword')}</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {t('confirmNewPassword')}
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              required
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#0A1A3C] hover:bg-[#0F2E7A] text-white text-xs font-medium transition"
          >
            {t('updatePasswordBtn')}
          </button>
        </div>
      </form>
    </div>
  );
}
