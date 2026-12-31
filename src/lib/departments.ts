/**
 * Official Hospital Sungai Buloh departments (25 entries) with bilingual display labels.
 * The stored `value` stays in `public."USER".department` (text) — no extra table or column required.
 */
export interface HsgbDepartmentRecord {
  id: number;
  value: string;
  en: string;
  bm: string;
}

export const HSGB_DEPARTMENT_RECORDS: readonly HsgbDepartmentRecord[] = [
  {
    id: 1,
    value: 'Jabatan Kecemasan & Trauma',
    en: 'Emergency & Trauma Department',
    bm: 'Jabatan Kecemasan & Trauma',
  },
  {
    id: 2,
    value: 'Jabatan Anestesiologi & Rawatan Rapi',
    en: 'Anaesthesiology & Intensive Care Department',
    bm: 'Jabatan Anestesiologi & Rawatan Rapi',
  },
  {
    id: 3,
    value: 'Jabatan Pembedahan Am',
    en: 'General Surgery Department',
    bm: 'Jabatan Pembedahan Am',
  },
  {
    id: 4,
    value: 'Jabatan Pembedahan Neuro',
    en: 'Neurosurgery Department',
    bm: 'Jabatan Pembedahan Neuro',
  },
  {
    id: 5,
    value: 'Jabatan Pembedahan Plastik & Rekonstruktif',
    en: 'Plastic & Reconstructive Surgery Department',
    bm: 'Jabatan Pembedahan Plastik & Rekonstruktif',
  },
  {
    id: 6,
    value: 'Jabatan Ortopedik & Traumatologi',
    en: 'Orthopaedics & Traumatology Department',
    bm: 'Jabatan Ortopedik & Traumatologi',
  },
  {
    id: 7,
    value: 'Jabatan Obstetrik & Ginekologi',
    en: 'Obstetrics & Gynaecology Department',
    bm: 'Jabatan Obstetrik & Ginekologi',
  },
  {
    id: 8,
    value: 'Jabatan Oftalmologi',
    en: 'Ophthalmology Department',
    bm: 'Jabatan Oftalmologi',
  },
  {
    id: 9,
    value: 'Jabatan Otorinolaringologi',
    en: 'Otorhinolaryngology (ENT) Department',
    bm: 'Jabatan Otorinolaringologi',
  },
  {
    id: 10,
    value: 'Jabatan Bedah Mulut',
    en: 'Oral Surgery Department',
    bm: 'Jabatan Bedah Mulut',
  },
  {
    id: 11,
    value: 'Jabatan Pergigian Pediatrik',
    en: 'Paediatric Dentistry Department',
    bm: 'Jabatan Pergigian Pediatrik',
  },
  {
    id: 12,
    value: 'Jabatan Radiologi',
    en: 'Radiology Department',
    bm: 'Jabatan Radiologi',
  },
  {
    id: 13,
    value: 'Jabatan Patologi',
    en: 'Pathology Department',
    bm: 'Jabatan Patologi',
  },
  {
    id: 14,
    value: 'Jabatan Forensik',
    en: 'Forensics Department',
    bm: 'Jabatan Forensik',
  },
  {
    id: 15,
    value: 'Jabatan Farmasi',
    en: 'Pharmacy Department',
    bm: 'Jabatan Farmasi',
  },
  {
    id: 16,
    value: 'Jabatan Dietetik & Sajian',
    en: 'Dietetics & Food Service Department',
    bm: 'Jabatan Dietetik & Sajian',
  },
  {
    id: 17,
    value: 'Jabatan Kesihatan Awam',
    en: 'Public Health Department',
    bm: 'Jabatan Kesihatan Awam',
  },
  {
    id: 18,
    value: 'Jabatan Rekod Perubatan',
    en: 'Medical Records Department',
    bm: 'Jabatan Rekod Perubatan',
  },
  {
    id: 19,
    value: 'Jabatan Kerja Sosial Perubatan',
    en: 'Medical Social Work Department',
    bm: 'Jabatan Kerja Sosial Perubatan',
  },
  {
    id: 20,
    value: 'Bahagian Pentadbiran & Pembangunan',
    en: 'Administration & Development Division',
    bm: 'Bahagian Pentadbiran & Pembangunan',
  },
  {
    id: 21,
    value: 'Bahagian Kewangan',
    en: 'Finance Division',
    bm: 'Bahagian Kewangan',
  },
  {
    id: 22,
    value: 'Bahagian Sumber Manusia',
    en: 'Human Resources Division',
    bm: 'Bahagian Sumber Manusia',
  },
  {
    id: 23,
    value: 'Bahagian Perolehan & Aset',
    en: 'Procurement & Asset Division',
    bm: 'Bahagian Perolehan & Aset',
  },
  {
    id: 24,
    value: 'Bahagian Teknologi Maklumat',
    en: 'Information Technology Division',
    bm: 'Bahagian Teknologi Maklumat',
  },
  {
    id: 25,
    value: 'Bahagian Kejuruteraan & Penswastaan',
    en: 'Engineering & Privatization Division',
    bm: 'Bahagian Kejuruteraan & Penswastaan',
  },
] as const;

export const HSGB_DEPARTMENTS = HSGB_DEPARTMENT_RECORDS.map((d) => d.value);

export function formatDepartmentLabel(dept: HsgbDepartmentRecord): string {
  return `${dept.en} / ${dept.bm}`;
}

export function isListedDepartment(value: string): boolean {
  return HSGB_DEPARTMENT_RECORDS.some((d) => d.value === value);
}

export function getDepartmentDisplayLabel(value: string): string {
  const match = HSGB_DEPARTMENT_RECORDS.find((d) => d.value === value);
  return match ? formatDepartmentLabel(match) : value;
}
