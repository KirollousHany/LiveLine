import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Language, TRANSLATIONS, TranslationKey } from './translations';

const STORAGE_KEY = 'liveline:lang';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly document = inject(DOCUMENT);
  private readonly currentLang = signal<Language>(this.readInitialLanguage());

  readonly lang = this.currentLang.asReadonly();
  readonly isRtl = computed(() => this.currentLang() === 'ar');

  constructor() {
    effect(() => {
      const lang = this.currentLang();
      const html = this.document.documentElement;
      html.lang = lang;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors in restricted private browsing modes
      }
    });
  }

  toggleLanguage(): void {
    this.currentLang.update((prev) => (prev === 'en' ? 'ar' : 'en'));
  }

  t(key: TranslationKey, params?: Record<string, string | number>): string {
    let text: string = TRANSLATIONS[this.currentLang()][key];
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{{${k}}}`, String(v));
      }
    }
    return text;
  }

  private readInitialLanguage(): Language {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'en';
  }
}
