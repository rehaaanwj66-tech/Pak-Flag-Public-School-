export type DocumentTemplateKind = 'result-card' | 'date-sheet' | 'roll-slip';

export type DocumentTemplateId =
  | 'classic-bw'
  | 'vip-navy-gold'
  | 'vip-emerald'
  | 'vip-maroon'
  | 'custom';

export interface DocumentTemplatePreference {
  id: DocumentTemplateId;
  customPrimary: string;
  customAccent: string;
}

export interface PrintTemplatePreset {
  id: DocumentTemplateId;
  label: string;
  shortLabel: string;
  description: string;
  primaryHex: string;
  accentHex: string;
  isBW?: boolean;
}

export interface ResolvedPrintTemplate {
  id: DocumentTemplateId;
  label: string;
  isBW: boolean;
  primaryHex: string;
  accentHex: string;
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  borderHex: string;
  borderRgb: [number, number, number];
  headerBgHex: string;
  headerBgRgb: [number, number, number];
  headerTextHex: string;
  headerTextRgb: [number, number, number];
  headerSubtextHex: string;
  headerSubtextRgb: [number, number, number];
  headerTitleHex: string;
  headerTitleRgb: [number, number, number];
  tableHeadBgHex: string;
  tableHeadBgRgb: [number, number, number];
  tableHeadTextHex: string;
  tableHeadTextRgb: [number, number, number];
  stripBgHex: string;
  stripBgRgb: [number, number, number];
  stripTextHex: string;
  stripTextRgb: [number, number, number];
  summaryHeadBgHex: string;
  summaryHeadBgRgb: [number, number, number];
  summaryHeadTextHex: string;
  summaryHeadTextRgb: [number, number, number];
  passBgHex: string;
  passBgRgb: [number, number, number];
  passTextHex: string;
  passTextRgb: [number, number, number];
  failBgHex: string;
  failBgRgb: [number, number, number];
  failTextHex: string;
  failTextRgb: [number, number, number];
  mutedTextHex: string;
  mutedTextRgb: [number, number, number];
  showWatermarkAllowed: boolean;
}

export const PRINT_TEMPLATE_PRESETS: PrintTemplatePreset[] = [
  {
    id: 'classic-bw',
    label: 'Classic B&W (Laser Friendly)',
    shortLabel: 'Classic B&W',
    description: 'High-contrast pure black borders, white background, saves toner on laser printers.',
    primaryHex: '#000000',
    accentHex: '#000000',
    isBW: true,
  },
  {
    id: 'vip-navy-gold',
    label: 'VIP Navy & Gold',
    shortLabel: 'Navy & Gold',
    description: 'Classic executive navy header with gold trim and crisp contrast.',
    primaryHex: '#0B1F3A',
    accentHex: '#D97706',
  },
  {
    id: 'vip-emerald',
    label: 'VIP Emerald & Charcoal',
    shortLabel: 'Emerald',
    description: 'Academic emerald green header paired with slate charcoal accents.',
    primaryHex: '#065F46',
    accentHex: '#334155',
  },
  {
    id: 'vip-maroon',
    label: 'VIP Royal Maroon & Slate',
    shortLabel: 'Royal Maroon',
    description: 'Distinguished royal maroon certificate style with cool slate borders.',
    primaryHex: '#7F1D1D',
    accentHex: '#475569',
  },
  {
    id: 'custom',
    label: 'Custom Color Choice',
    shortLabel: 'Custom',
    description: 'Pick your own school primary and accent colors.',
    primaryHex: '#1D4ED8',
    accentHex: '#0EA5E9',
  },
];

export const CUSTOM_COLOR_SWATCHES: Array<{name: string; primary: string; accent: string}> = [
  {name: 'Royal Blue', primary: '#1E3A8A', accent: '#F59E0B'},
  {name: 'Teal Slate', primary: '#0F766E', accent: '#334155'},
  {name: 'Deep Indigo', primary: '#312E81', accent: '#D97706'},
  {name: 'Forest Green', primary: '#14532D', accent: '#CA8A04'},
  {name: 'Burgundy', primary: '#6B1F31', accent: '#64748B'},
  {name: 'Charcoal', primary: '#1F2937', accent: '#B45309'},
];

const STORAGE_KEY = 'pakflag_doc_templates_v1';

const DEFAULT_PREF: DocumentTemplatePreference = {
  id: 'vip-navy-gold',
  customPrimary: '#1E3A8A',
  customAccent: '#D97706',
};

function sanitizeHex(hex: string | undefined, fallback: string): string {
  const raw = (hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return fallback;
}

export function hexToRgbTuple(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = (hex || '').replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return fallback;
}

function getRelativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function readAllPrefs(): Partial<Record<DocumentTemplateKind, DocumentTemplatePreference>> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<DocumentTemplateKind, DocumentTemplatePreference>>;
  } catch {
    return {};
  }
}

export function loadDocumentTemplatePref(kind: DocumentTemplateKind): DocumentTemplatePreference {
  const all = readAllPrefs();
  const saved = all[kind];
  if (!saved) return {...DEFAULT_PREF};
  const validIds: DocumentTemplateId[] = [
    'classic-bw',
    'vip-navy-gold',
    'vip-emerald',
    'vip-maroon',
    'custom',
  ];
  const id = validIds.includes(saved.id) ? saved.id : DEFAULT_PREF.id;
  return {
    id,
    customPrimary: sanitizeHex(saved.customPrimary, DEFAULT_PREF.customPrimary),
    customAccent: sanitizeHex(saved.customAccent, DEFAULT_PREF.customAccent),
  };
}

export function saveDocumentTemplatePref(
  kind: DocumentTemplateKind,
  pref: DocumentTemplatePreference,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const all = readAllPrefs();
    all[kind] = {
      id: pref.id,
      customPrimary: sanitizeHex(pref.customPrimary, DEFAULT_PREF.customPrimary),
      customAccent: sanitizeHex(pref.customAccent, DEFAULT_PREF.customAccent),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export function resolvePrintTemplate(pref?: DocumentTemplatePreference): ResolvedPrintTemplate {
  const active = pref || DEFAULT_PREF;
  const preset =
    PRINT_TEMPLATE_PRESETS.find((p) => p.id === active.id) || PRINT_TEMPLATE_PRESETS[1];

  if (active.id === 'classic-bw') {
    const black: [number, number, number] = [0, 0, 0];
    const white: [number, number, number] = [255, 255, 255];
    const darkGray: [number, number, number] = [30, 30, 30];
    return {
      id: 'classic-bw',
      label: preset.label,
      isBW: true,
      primaryHex: '#000000',
      accentHex: '#000000',
      primaryRgb: black,
      accentRgb: black,
      borderHex: '#000000',
      borderRgb: black,
      headerBgHex: '#FFFFFF',
      headerBgRgb: white,
      headerTextHex: '#000000',
      headerTextRgb: black,
      headerSubtextHex: '#111111',
      headerSubtextRgb: [17, 17, 17],
      headerTitleHex: '#000000',
      headerTitleRgb: black,
      tableHeadBgHex: '#FFFFFF',
      tableHeadBgRgb: white,
      tableHeadTextHex: '#000000',
      tableHeadTextRgb: black,
      stripBgHex: '#FFFFFF',
      stripBgRgb: white,
      stripTextHex: '#000000',
      stripTextRgb: black,
      summaryHeadBgHex: '#FFFFFF',
      summaryHeadBgRgb: white,
      summaryHeadTextHex: '#000000',
      summaryHeadTextRgb: black,
      passBgHex: '#FFFFFF',
      passBgRgb: white,
      passTextHex: '#000000',
      passTextRgb: black,
      failBgHex: '#FFFFFF',
      failBgRgb: white,
      failTextHex: '#000000',
      failTextRgb: black,
      mutedTextHex: '#1E1E1E',
      mutedTextRgb: darkGray,
      showWatermarkAllowed: false,
    };
  }

  const primaryHex =
    active.id === 'custom'
      ? sanitizeHex(active.customPrimary, preset.primaryHex)
      : preset.primaryHex;
  const accentHex =
    active.id === 'custom'
      ? sanitizeHex(active.customAccent, preset.accentHex)
      : preset.accentHex;

  const primaryRgb = hexToRgbTuple(primaryHex, [11, 31, 58]);
  const accentRgb = hexToRgbTuple(accentHex, [217, 119, 6]);
  const isPrimaryLight = getRelativeLuminance(primaryRgb) > 0.55;
  const isAccentLight = getRelativeLuminance(accentRgb) > 0.55;

  const headerTextHex = isPrimaryLight ? '#0F172A' : '#FFFFFF';
  const headerTextRgb: [number, number, number] = isPrimaryLight ? [15, 23, 42] : [255, 255, 255];
  const headerSubtextHex = isPrimaryLight ? '#334155' : '#E2E8F0';
  const headerSubtextRgb: [number, number, number] = isPrimaryLight
    ? [51, 65, 85]
    : [226, 232, 240];
  const headerTitleHex =
    active.id === 'vip-navy-gold' ? '#FDE047' : isPrimaryLight ? primaryHex : '#FEF08A';
  const headerTitleRgb: [number, number, number] = hexToRgbTuple(
    headerTitleHex,
    [253, 224, 71],
  );
  const summaryHeadTextHex = isAccentLight ? '#0F172A' : '#FFFFFF';
  const summaryHeadTextRgb: [number, number, number] = isAccentLight
    ? [15, 23, 42]
    : [255, 255, 255];

  return {
    id: active.id,
    label: preset.label,
    isBW: false,
    primaryHex,
    accentHex,
    primaryRgb,
    accentRgb,
    borderHex: primaryHex,
    borderRgb: primaryRgb,
    headerBgHex: primaryHex,
    headerBgRgb: primaryRgb,
    headerTextHex,
    headerTextRgb,
    headerSubtextHex,
    headerSubtextRgb,
    headerTitleHex,
    headerTitleRgb,
    tableHeadBgHex: primaryHex,
    tableHeadBgRgb: primaryRgb,
    tableHeadTextHex: headerTextHex,
    tableHeadTextRgb: headerTextRgb,
    stripBgHex: '#F8FAFC',
    stripBgRgb: [248, 250, 252],
    stripTextHex: primaryHex,
    stripTextRgb: primaryRgb,
    summaryHeadBgHex: accentHex,
    summaryHeadBgRgb: accentRgb,
    summaryHeadTextHex,
    summaryHeadTextRgb,
    passBgHex: '#15803D',
    passBgRgb: [21, 128, 61],
    passTextHex: '#FFFFFF',
    passTextRgb: [255, 255, 255],
    failBgHex: '#B91C1C',
    failBgRgb: [185, 28, 28],
    failTextHex: '#FFFFFF',
    failTextRgb: [255, 255, 255],
    mutedTextHex: '#475569',
    mutedTextRgb: [71, 85, 105],
    showWatermarkAllowed: true,
  };
}
