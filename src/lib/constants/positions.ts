/**
 * Hospital Sungai Buloh Position (Jawatan) records (25 entries, Bahasa Melayu only).
 * Original IDs (`JW001`–`JW025`) and names are preserved verbatim for application-level display.
 * Selected values are stored in the existing `public."USER".position` text column — no DB changes.
 */
export interface PositionRecord {
  id: string;
  name: string;
}

export const IRAMS_POSITION_RECORDS: readonly PositionRecord[] = [
  { id: 'JW001', name: 'Atendan Kesihatan U3' },
  { id: 'JW002', name: 'Atendan Kesihatan U5' },
  { id: 'JW003', name: 'Atendan Kesihatan U6' },
  { id: 'JW004', name: 'Jusa A' },
  { id: 'JW005', name: 'Jusa B' },
  { id: 'JW006', name: 'Jusa C' },
  { id: 'JW007', name: 'Kaunselor S41' },
  { id: 'JW008', name: 'Kaunselor S44' },
  { id: 'JW009', name: 'Kaunselor S48' },
  { id: 'JW010', name: 'Kaunselor S52' },
  { id: 'JW011', name: 'Kaunselor S54' },
  { id: 'JW012', name: 'Jurutera J41' },
  { id: 'JW013', name: 'Jurutera J44' },
  { id: 'JW014', name: 'Jurutera J48' },
  { id: 'JW015', name: 'Jurutera J52' },
  { id: 'JW016', name: 'Jurutera J54' },
  { id: 'JW017', name: 'Juruteknik Kejuruteraan J19' },
  { id: 'JW018', name: 'Juruteknik Kejuruteraan J22' },
  { id: 'JW019', name: 'Juruteknik Kejuruteraan J26' },
  { id: 'JW020', name: 'Juruteknik Komputer FT19' },
  { id: 'JW021', name: 'Juruteknik Komputer FT22' },
  { id: 'JW022', name: 'Juruteknik Komputer FT26' },
  { id: 'JW023', name: 'Juruteknologi Makmal Perubatan U29' },
  { id: 'JW024', name: 'Juruteknologi Makmal Perubatan U32' },
  { id: 'JW025', name: 'Juruteknologi Makmal Perubatan U36' },
] as const;

export function isListedPosition(value: string): boolean {
  return IRAMS_POSITION_RECORDS.some((p) => p.name === value || p.id === value);
}

export function getPositionDisplayLabel(value: string): string {
  const match = IRAMS_POSITION_RECORDS.find((p) => p.name === value || p.id === value);
  return match ? match.name : value;
}
