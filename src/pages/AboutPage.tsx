import React from 'react';
import {useTranslation} from 'react-i18next';
import {BrandSymbol} from '../components/BrandMark';

export const AboutPage: React.FC = () => {
  const {t} = useTranslation();

  return (
    <div className="mx-auto max-w-3xl px-3 sm:px-6 py-10 space-y-6">
      <div className="flex items-center gap-4">
        <BrandSymbol className="w-12 h-12 shrink-0" />
        <div className="min-w-0">
          <h1 className="type-h1 font-bold text-[#2B231D]">{t('about.title')}</h1>
          <p className="text-sm text-[#5C4E43]">{t('about.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 sm:p-6 space-y-1.5">
          <h2 className="text-xs font-bold uppercase text-[#7C6C5F]">{t('about.authorLabel')}</h2>
          <p className="text-base font-bold text-[#2B231D]">Thiago Pereira</p>
        </div>

        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 sm:p-6 space-y-1.5">
          <h2 className="text-xs font-bold uppercase text-[#7C6C5F]">{t('about.privacyLabel')}</h2>
          <p className="text-xs text-[#5C4E43] leading-relaxed">{t('about.privacyBody')}</p>
        </div>
      </div>

      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-sm font-bold text-[#2B231D]">{t('about.licenseLabel')}</h2>
        <pre className="text-xs font-mono whitespace-pre-wrap break-words text-[#5C4E43] leading-relaxed">
{`MIT License

Copyright (c) 2026 Thiago Pereira

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.`}
        </pre>
      </section>
    </div>
  );
};
