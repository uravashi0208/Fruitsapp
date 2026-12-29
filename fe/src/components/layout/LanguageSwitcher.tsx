import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { LANGUAGES } from '../../i18n';

/** Native <select>: keyboard + screen-reader friendly with zero extra code. */
export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find((l) => i18n.language?.startsWith(l.code))?.code ?? 'en';
  return (
    <label className={`d-inline-flex align-items-center gap-1 vf-lang ${className}`}>
      <Globe size={14} aria-hidden="true" />
      <span className="visually-hidden">{t('lang.label')}</span>
      <select className="form-select form-select-sm rounded-pill" style={{ width: 'auto', paddingRight: '1.75rem' }}
        value={current} onChange={(e) => i18n.changeLanguage(e.target.value)}>
        {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
};
