'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Eye,
  Pencil,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { usePrototype } from '@/lib/prototype-store';
import { useLanguage } from '@/lib/i18n';
import { AccountStatus, AccountType, User } from '@/types/irams';
import {
  HSGB_DEPARTMENT_RECORDS,
  formatDepartmentLabel,
  getDepartmentDisplayLabel,
  isListedDepartment,
} from '@/lib/departments';
import {
  IRAMS_POSITION_RECORDS,
  getPositionDisplayLabel,
  isListedPosition,
} from '@/lib/constants/positions';

type DbRole = 'Hospital Staff' | 'IT Staff' | 'IT Contractor';

function accountTypeToDbRole(t: AccountType): DbRole {
  if (t === 'IT_STAFF') return 'IT Staff';
  if (t === 'CONTRACTOR') return 'IT Contractor';
  return 'Hospital Staff';
}

export default function UsersPage() {
  const { state, currentUser, registerUser, updateUserRecord } = usePrototype();
  const { lang, t } = useLanguage();

  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editMode, setEditMode] = useState(false);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regStaffId, setRegStaffId] = useState('');
  const [regDepartment, setRegDepartment] = useState('');
  const [regPosition, setRegPosition] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regExt, setRegExt] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<DbRole>('Hospital Staff');
  const [regStatus, setRegStatus] = useState<AccountStatus>('Active');
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState('');
  const [pageToast, setPageToast] = useState('');

  // Edit Form State
  const [editName, setEditName] = useState('');
  const [editStaffId, setEditStaffId] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editExt, setEditExt] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editRole, setEditRole] = useState<DbRole>('Hospital Staff');
  const [editStatus, setEditStatus] = useState<AccountStatus>('Active');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  if (!currentUser) return null;

  // Hospital Staff cannot access Manage User Information
  if (currentUser.Account_Type === 'USER') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center max-w-md mx-auto mt-10 space-y-3">
        <ShieldAlert className="w-7 h-7 text-amber-600 mx-auto" />
        <h2 className="text-sm font-semibold text-[#003135]">{t('accessRestricted')}</h2>
        <p className="text-xs text-slate-500">
          {lang === 'bm'
            ? 'Pengurusan Maklumat Pengguna hanya untuk Staf IT dan Kontraktor IT (maklumat berkaitan aduan).'
            : 'Manage User Information is restricted to IT Staff and IT Contractors. You can manage your own profile in Profile.'}
        </p>
        <Link
          href="/profile"
          className="inline-block px-4 py-2 rounded-md bg-[#024950] text-white text-xs font-medium"
        >
          {t('navProfile')}
        </Link>
      </div>
    );
  }

  const isItStaff = currentUser.Account_Type === 'IT_STAFF';

  const filteredUsers = state.users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const hay = [
      String(u.User_ID),
      u.Staff_ID ?? '',
      u.Name,
      getDepartmentDisplayLabel(u.Department),
      u.Login_ID,
      u.Work_Location,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const openUserModal = (u: User, startInEdit: boolean) => {
    setSelectedUser(u);
    setEditMode(isItStaff && startInEdit);
    setEditName(u.Name);
    setEditStaffId(u.Staff_ID ?? '');
    setEditDepartment(u.Department);
    setEditPosition(u.Position_Grade);
    setEditPhone(u.Contact_Number);
    setEditExt(u.Extension_Number ?? '');
    setEditLocation(u.Work_Location);
    setEditRole(accountTypeToDbRole(u.Account_Type));
    setEditStatus(u.Account_Status ?? 'Active');
    setEditError('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regSubmitting) return;

    if (!regName.trim() || !regEmail.trim() || !regDepartment.trim() || !regPassword) {
      setRegError('Full Name, Email (Login ID), Password, and Department are required.');
      return;
    }

    setRegSubmitting(true);
    setRegError('');

    const { error } = await registerUser({
      full_name: regName,
      email: regEmail,
      password: regPassword,
      staff_id: regStaffId,
      department: regDepartment,
      position: regPosition || 'Hospital Staff',
      phone_number: regPhone || '-',
      extension_number: regExt,
      work_location: regLocation || regDepartment,
      role: regRole,
      account_status: regStatus,
    });

    setRegSubmitting(false);

    if (error) {
      setRegError(error);
      return;
    }

    setRegName('');
    setRegStaffId('');
    setRegDepartment('');
    setRegPosition('');
    setRegPhone('');
    setRegExt('');
    setRegLocation('');
    setRegEmail('');
    setRegPassword('');
    setRegRole('Hospital Staff');
    setRegStatus('Active');
    setShowAdd(false);
    setPageToast(
      lang === 'bm'
        ? 'Akaun pengguna berjaya didaftarkan dalam Supabase.'
        : 'User account successfully registered in Supabase.'
    );
    setTimeout(() => setPageToast(''), 4000);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || editSubmitting) return;

    setEditSubmitting(true);
    setEditError('');

    const { error } = await updateUserRecord(selectedUser.User_ID, {
      full_name: editName,
      staff_id: editStaffId,
      department: editDepartment,
      position: editPosition,
      phone_number: editPhone,
      extension_number: editExt,
      work_location: editLocation,
      role: editRole,
      account_status: editStatus,
    });

    setEditSubmitting(false);

    if (error) {
      setEditError(error);
      return;
    }

    setSelectedUser(null);
    setEditMode(false);
    setPageToast(
      lang === 'bm'
        ? 'Maklumat pengguna berjaya dikemaskini.'
        : 'User information updated successfully.'
    );
    setTimeout(() => setPageToast(''), 4000);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#003135] tracking-tight">
            {lang === 'bm' ? 'Pengurusan Maklumat Pengguna' : 'Manage User Information'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {filteredUsers.length} {lang === 'bm' ? 'rekod pengguna' : 'user records'}
          </p>
        </div>

        {isItStaff && (
          <button
            type="button"
            onClick={() => {
              setShowAdd((s) => !s);
              setRegError('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#024950] hover:bg-[#003135] text-white text-xs font-medium transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {t('addUser')}
          </button>
        )}
      </div>

      {pageToast && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{pageToast}</span>
        </div>
      )}

      {/* 4-Section User Registration Form (IT Staff Only) */}
      {isItStaff && showAdd && (
        <form
          onSubmit={handleRegister}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#024950]">
              {t('newUserAccount')}
            </span>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {regError && (
            <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {regError}
            </div>
          )}

          {/* Section 1: Personal Information */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Personal Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {t('fullName')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  User ID / Staff ID
                </label>
                <input
                  type="text"
                  value={regStaffId}
                  onChange={(e) => setRegStaffId(e.target.value)}
                  placeholder="e.g. HSGB-1042"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Department & Employment */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Department &amp; Employment Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {t('department')} <span className="text-red-500">*</span>
                </label>
                <select
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                  required
                >
                  <option value="">-- Select Department / Pilih Jabatan --</option>
                  {HSGB_DEPARTMENT_RECORDS.map((dept) => (
                    <option key={dept.id} value={dept.value}>
                      {formatDepartmentLabel(dept)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {t('positionGrade')}
                </label>
                <select
                  value={regPosition}
                  onChange={(e) => setRegPosition(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="">-- Pilih Jawatan --</option>
                  {IRAMS_POSITION_RECORDS.map((pos) => (
                    <option key={pos.id} value={pos.name}>
                      {pos.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {t('workLocation')}
                </label>
                <input
                  type="text"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                  placeholder="e.g. Wad 6A"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Contact Information */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Contact Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">{t('contactNo')}</label>
                <input
                  type="text"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="012-..."
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">{t('extNo')}</label>
                <input
                  type="text"
                  value={regExt}
                  onChange={(e) => setRegExt(e.target.value)}
                  placeholder="e.g. 4351"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Account Information */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Account Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Login ID (Email) <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="user@hospital.gov.my"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Account Type</label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as DbRole)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Hospital Staff">Hospital Staff</option>
                  <option value="IT Contractor">IT Contractor</option>
                  <option value="IT Staff">IT Staff</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Account Status</label>
                <select
                  value={regStatus}
                  onChange={(e) => setRegStatus(e.target.value as AccountStatus)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-1.5 rounded-md border border-slate-300 text-slate-700"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={regSubmitting}
              className="px-4 py-1.5 rounded-md bg-[#024950] hover:bg-[#003135] disabled:opacity-60 text-white font-medium"
            >
              {regSubmitting ? 'Registering...' : t('createUser')}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'bm'
                ? 'Cari mengikut ID Staf, Nama, Jabatan atau E-mel...'
                : 'Search by User/Staff ID, Name, Department, or Login ID...'
            }
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0FA4AF]"
          />
        </div>
      </div>

      {/* User Records Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#AFDDE5]/25 border-b border-slate-200 text-[11px] font-medium text-[#024950] uppercase tracking-wider">
                <th className="py-2.5 px-4">User ID</th>
                <th className="py-2.5 px-4">Name &amp; Login ID</th>
                <th className="py-2.5 px-4">Department &amp; Grade</th>
                <th className="py-2.5 px-4">Contact</th>
                <th className="py-2.5 px-4">Work Location</th>
                <th className="py-2.5 px-4">Account Type</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    {lang === 'bm' ? 'Tiada rekod pengguna ditemui.' : 'No user records found.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const status = u.Account_Status ?? 'Active';
                  return (
                    <tr key={u.User_ID} className="hover:bg-[#AFDDE5]/15 transition">
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 tabular-nums">
                        {u.Staff_ID || `USR-${String(u.User_ID).padStart(3, '0')}`}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#003135]">{u.Name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{u.Login_ID}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-800">
                          {getDepartmentDisplayLabel(u.Department)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {getPositionDisplayLabel(u.Position_Grade)}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {u.Contact_Number} (Ext. {u.Extension_Number ?? '-'})
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{u.Work_Location}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium bg-[#AFDDE5]/35 text-[#024950] border border-[#0FA4AF]/30">
                          {accountTypeToDbRole(u.Account_Type)}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${
                            status === 'Active'
                              ? 'bg-[#22C55E]/10 text-[#15803D] border-[#22C55E]/30'
                              : 'bg-[#6B7280]/10 text-[#374151] border-[#6B7280]/30'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openUserModal(u, false)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#024950] hover:text-[#0FA4AF]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                          {isItStaff && (
                            <button
                              type="button"
                              onClick={() => openUserModal(u, true)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0FA4AF] hover:text-[#024950]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Details / Edit Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#003135]/45 p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-[#AFDDE5]/25">
              <div>
                <h2 className="text-sm font-semibold text-[#003135]">
                  {editMode ? 'Edit User Information' : 'User Details'}
                </h2>
                <p className="text-[11px] font-mono text-slate-500">{selectedUser.Login_ID}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editMode ? (
              <div className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 block">Name</span>
                    <span className="font-semibold text-[#003135]">{selectedUser.Name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">User / Staff ID</span>
                    <span className="font-mono text-[#003135]">
                      {selectedUser.Staff_ID || `USR-${String(selectedUser.User_ID).padStart(3, '0')}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Department</span>
                    <span className="text-slate-800">
                      {getDepartmentDisplayLabel(selectedUser.Department)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Position / Grade</span>
                    <span className="text-slate-800">
                      {getPositionDisplayLabel(selectedUser.Position_Grade)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Contact &amp; Ext</span>
                    <span className="text-slate-800 tabular-nums">
                      {selectedUser.Contact_Number} (Ext. {selectedUser.Extension_Number ?? '-'})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Work Location</span>
                    <span className="text-slate-800">{selectedUser.Work_Location}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Account Type</span>
                    <span className="font-medium text-[#024950]">
                      {accountTypeToDbRole(selectedUser.Account_Type)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Account Status</span>
                    <span className="font-medium">{selectedUser.Account_Status ?? 'Active'}</span>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  {isItStaff && (
                    <button
                      type="button"
                      onClick={() => setEditMode(true)}
                      className="px-3.5 py-1.5 rounded-md bg-[#024950] text-white font-medium"
                    >
                      Edit User
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedUser(null)}
                    className="px-3.5 py-1.5 rounded-md border border-slate-300 text-slate-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} className="p-5 space-y-3 text-xs">
                {editError && (
                  <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                    {editError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Staff ID</label>
                    <input
                      type="text"
                      value={editStaffId}
                      onChange={(e) => setEditStaffId(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Department</label>
                    <select
                      value={editDepartment}
                      onChange={(e) => setEditDepartment(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                      required
                    >
                      <option value="">-- Select Department / Pilih Jabatan --</option>
                      {editDepartment && !isListedDepartment(editDepartment) && (
                        <option value={editDepartment}>{editDepartment}</option>
                      )}
                      {HSGB_DEPARTMENT_RECORDS.map((dept) => (
                        <option key={dept.id} value={dept.value}>
                          {formatDepartmentLabel(dept)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Position / Grade</label>
                    <select
                      value={editPosition}
                      onChange={(e) => setEditPosition(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">-- Pilih Jawatan --</option>
                      {editPosition && !isListedPosition(editPosition) && (
                        <option value={editPosition}>{editPosition}</option>
                      )}
                      {IRAMS_POSITION_RECORDS.map((pos) => (
                        <option key={pos.id} value={pos.name}>
                          {pos.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Contact Number</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Extension</label>
                    <input
                      type="text"
                      value={editExt}
                      onChange={(e) => setEditExt(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Work Location</label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Account Type</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as DbRole)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Hospital Staff">Hospital Staff</option>
                      <option value="IT Contractor">IT Contractor</option>
                      <option value="IT Staff">IT Staff</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Account Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="px-3.5 py-1.5 rounded-md border border-slate-300 text-slate-700"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-4 py-1.5 rounded-md bg-[#024950] hover:bg-[#003135] disabled:opacity-60 text-white font-medium"
                  >
                    {editSubmitting ? 'Saving...' : 'Update User'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
