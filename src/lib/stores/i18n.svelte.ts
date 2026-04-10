/**
 * Internationalization store.
 * Loads JSON translation files and provides a t() helper.
 */

let translations = $state<Record<string, string>>({});
let currentLocale = $state('en');

export function getLocale(): string {
	return currentLocale;
}

export function getTranslations(): Record<string, string> {
	return translations;
}

export async function loadTranslations(lang: string): Promise<void> {
	try {
		const res = await fetch(`/locales/${lang}.json`);
		if (!res.ok) throw new Error(`Failed to load ${lang}`);
		translations = await res.json();
		currentLocale = lang;
	} catch (e) {
		console.error('Translation load error:', e);
		if (lang !== 'en') await loadTranslations('en');
	}
}

export function t(key: string, ...args: (string | number)[]): string {
	let str = translations[key];
	if (!str) return '';
	args.forEach((arg, i) => {
		str = str.replace(`{${i}}`, String(arg));
	});
	return str;
}
