/**
 * Official Hospital Sungai Buloh departments (25 entries) for application dropdowns.
 * Stored in the existing `public."USER".department` text column — no extra table required.
 */
export const HSGB_DEPARTMENTS = [
  'Jabatan Kecemasan & Trauma',
  'Jabatan Anestesiologi & Rawatan Rapi',
  'Jabatan Pembedahan Am',
  'Jabatan Pembedahan Neuro',
  'Jabatan Pembedahan Plastik & Rekonstruktif',
  'Jabatan Ortopedik & Traumatologi',
  'Jabatan Obstetrik & Ginekologi',
  'Jabatan Oftalmologi',
  'Jabatan Otorinolaringologi',
  'Jabatan Bedah Mulut',
  'Jabatan Pergigian Pediatrik',
  'Jabatan Radiologi',
  'Jabatan Patologi',
  'Jabatan Forensik',
  'Jabatan Farmasi',
  'Jabatan Dietetik & Sajian',
  'Jabatan Kesihatan Awam',
  'Jabatan Rekod Perubatan',
  'Jabatan Kerja Sosial Perubatan',
  'Bahagian Pentadbiran & Pembangunan',
  'Bahagian Kewangan',
  'Bahagian Sumber Manusia',
  'Bahagian Perolehan & Aset',
  'Bahagian Teknologi Maklumat',
  'Bahagian Kejuruteraan & Penswastaan',
] as const;

export type HsgbDepartment = (typeof HSGB_DEPARTMENTS)[number];

export function isListedDepartment(value: string): boolean {
  return HSGB_DEPARTMENTS.includes(value as HsgbDepartment);
}
