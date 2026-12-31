/**
 * Hospital Sungai Buloh Department (Jabatan) records (25 entries, Bahasa Melayu only).
 * Mirrors `src/lib/constants/positions.ts` conventions.
 * Selected values are stored in the existing `public."USER".department` text column — no DB changes.
 *
 * Note: No `LB001`–`LB025` table or extension numbers were found in the repo or live Supabase DB.
 * `extension` is kept as `null` until exact extension records are provided (do not invent values).
 */
export interface DepartmentRecord {
  id: string;
  name: string;
  extension: string | null;
}

export const IRAMS_DEPARTMENT_RECORDS: readonly DepartmentRecord[] = [
  { id: 'LB001', name: 'Jabatan Kecemasan & Trauma', extension: null },
  { id: 'LB002', name: 'Jabatan Anestesiologi & Rawatan Rapi', extension: null },
  { id: 'LB003', name: 'Jabatan Pembedahan Am', extension: null },
  { id: 'LB004', name: 'Jabatan Pembedahan Neuro', extension: null },
  { id: 'LB005', name: 'Jabatan Pembedahan Plastik & Rekonstruktif', extension: null },
  { id: 'LB006', name: 'Jabatan Ortopedik & Traumatologi', extension: null },
  { id: 'LB007', name: 'Jabatan Obstetrik & Ginekologi', extension: null },
  { id: 'LB008', name: 'Jabatan Oftalmologi', extension: null },
  { id: 'LB009', name: 'Jabatan Otorinolaringologi', extension: null },
  { id: 'LB010', name: 'Jabatan Bedah Mulut', extension: null },
  { id: 'LB011', name: 'Jabatan Pergigian Pediatrik', extension: null },
  { id: 'LB012', name: 'Jabatan Radiologi', extension: null },
  { id: 'LB013', name: 'Jabatan Patologi', extension: null },
  { id: 'LB014', name: 'Jabatan Forensik', extension: null },
  { id: 'LB015', name: 'Jabatan Farmasi', extension: null },
  { id: 'LB016', name: 'Jabatan Dietetik & Sajian', extension: null },
  { id: 'LB017', name: 'Jabatan Kesihatan Awam', extension: null },
  { id: 'LB018', name: 'Jabatan Rekod Perubatan', extension: null },
  { id: 'LB019', name: 'Jabatan Kerja Sosial Perubatan', extension: null },
  { id: 'LB020', name: 'Bahagian Pentadbiran & Pembangunan', extension: null },
  { id: 'LB021', name: 'Bahagian Kewangan', extension: null },
  { id: 'LB022', name: 'Bahagian Sumber Manusia', extension: null },
  { id: 'LB023', name: 'Bahagian Perolehan & Aset', extension: null },
  { id: 'LB024', name: 'Bahagian Teknologi Maklumat', extension: null },
  { id: 'LB025', name: 'Bahagian Kejuruteraan & Penswastaan', extension: null },
] as const;

export function isListedDepartment(value: string): boolean {
  return IRAMS_DEPARTMENT_RECORDS.some((d) => d.name === value || d.id === value);
}

export function getDepartmentDisplayLabel(value: string): string {
  const match = IRAMS_DEPARTMENT_RECORDS.find((d) => d.name === value || d.id === value);
  return match ? match.name : value;
}
