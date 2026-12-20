import React from 'react';
import {Palette, Printer} from 'lucide-react';
import {
  CUSTOM_COLOR_SWATCHES,
  PRINT_TEMPLATE_PRESETS,
  type DocumentTemplateId,
  type DocumentTemplatePreference,
} from '../../lib/printTemplates';

interface Props {
  label?: string;
  value: DocumentTemplatePreference;
  onChange: (next: DocumentTemplatePreference) => void;
  compact?: boolean;
  darkToolbar?: boolean;
}

export const DocumentTemplateSelector: React.FC<Props> = ({
  label = 'Print Template',
  value,
  onChange,
  compact = false,
  darkToolbar = false,
}) => {
  const handleSelectId = (id: DocumentTemplateId) => {
    onChange({...value, id});
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex items-center gap-1.5">
          <Printer
            className={`w-3.5 h-3.5 shrink-0 ${darkToolbar ? 'text-amber-300' : 'text-slate-500'}`}
          />
          <select
            aria-label={label}
            value={value.id}
            onChange={(e) => handleSelectId(e.target.value as DocumentTemplateId)}
            className={`rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer min-h-[38px] ${
              darkToolbar
                ? 'border-white/25 bg-white/15 text-white [&>option]:text-slate-900 [&>option]:bg-white'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100'
            }`}
          >
            {PRINT_TEMPLATE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>
        {value.id === 'custom' && (
          <div className="inline-flex items-center gap-1.5 bg-white/10 rounded-lg px-2 py-1 border border-white/20">
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold">
              <span>Main</span>
              <input
                type="color"
                aria-label="Custom primary color"
                value={value.customPrimary}
                onChange={(e) => onChange({...value, customPrimary: e.target.value})}
                className="w-6 h-6 rounded border border-white/40 cursor-pointer bg-transparent"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold">
              <span>Accent</span>
              <input
                type="color"
                aria-label="Custom accent color"
                value={value.customAccent}
                onChange={(e) => onChange({...value, customAccent: e.target.value})}
                className="w-6 h-6 rounded border border-white/40 cursor-pointer bg-transparent"
              />
            </label>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
          <Palette className="w-3.5 h-3.5 text-amber-600" />
          <span>{label}</span>
        </div>
        <select
          aria-label={label}
          value={value.id}
          onChange={(e) => handleSelectId(e.target.value as DocumentTemplateId)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold sm:hidden"
        >
          {PRINT_TEMPLATE_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="hidden sm:flex flex-wrap gap-1.5">
        {PRINT_TEMPLATE_PRESETS.map((preset) => {
          const active = value.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              onClick={() => handleSelectId(preset.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                active
                  ? preset.isBW
                    ? 'border-black bg-white text-black ring-2 ring-black/20'
                    : 'border-amber-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-2 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              {preset.isBW ? (
                <span className="inline-flex w-4 h-3 rounded-xs border-2 border-black bg-white" />
              ) : (
                <span className="inline-flex">
                  <span
                    className="w-2.5 h-3 rounded-l-xs"
                    style={{
                      backgroundColor:
                        preset.id === 'custom' ? value.customPrimary : preset.primaryHex,
                    }}
                  />
                  <span
                    className="w-1.5 h-3 rounded-r-xs"
                    style={{
                      backgroundColor:
                        preset.id === 'custom' ? value.customAccent : preset.accentHex,
                    }}
                  />
                </span>
              )}
              <span>{preset.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {value.id === 'classic-bw' && (
        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          Laser Print Friendly: crisp pure black borders and white background — zero dark toner waste.
        </p>
      )}

      {value.id === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span>Primary:</span>
            <input
              type="color"
              value={value.customPrimary}
              onChange={(e) => onChange({...value, customPrimary: e.target.value})}
              className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
            />
            <span className="font-mono text-[10px] text-slate-500">{value.customPrimary}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span>Accent:</span>
            <input
              type="color"
              value={value.customAccent}
              onChange={(e) => onChange({...value, customAccent: e.target.value})}
              className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
            />
            <span className="font-mono text-[10px] text-slate-500">{value.customAccent}</span>
          </label>
          <div className="flex flex-wrap items-center gap-1">
            {CUSTOM_COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.name}
                type="button"
                title={sw.name}
                onClick={() =>
                  onChange({...value, id: 'custom', customPrimary: sw.primary, customAccent: sw.accent})
                }
                className="inline-flex rounded border border-slate-300 dark:border-slate-700 overflow-hidden cursor-pointer hover:scale-105 transition-transform"
              >
                <span className="w-3.5 h-4" style={{backgroundColor: sw.primary}} />
                <span className="w-2 h-4" style={{backgroundColor: sw.accent}} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
