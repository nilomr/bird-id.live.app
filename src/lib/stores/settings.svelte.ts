/**
 * Reactive settings store backed by localStorage.
 * All BirdNET user preferences with bn_ prefix.
 */

const LANG_LABELS: Record<string, string> = {
	en_us: 'English (US)', en_uk: 'English (UK)', de: 'Deutsch', fr: 'Français',
	es: 'Español', it: 'Italiano', nl: 'Nederlands', pt: 'Português',
	fi: 'Suomi', sv: 'Svenska', no: 'Norsk', da: 'Dansk', pl: 'Polski',
	ru: 'Русский', uk: 'Українська', cs: 'Čeština', sk: 'Slovenčina',
	sl: 'Slovenski', hu: 'Magyar', ro: 'Română', tr: 'Türkçe',
	ar: 'العربية', ja: '日本語', ko: '한국어', th: 'ไทย', zh: '中文',
	af: 'Afrikaans'
};

export const SUPPORTED_LABEL_LANGS = Object.keys(LANG_LABELS);
export { LANG_LABELS };

function mapBrowserLangToLabelLang(locale: string): string {
	if (!locale) return 'en_us';
	const l = locale.toLowerCase();
	if (SUPPORTED_LABEL_LANGS.includes(l)) return l;
	const base = l.split(/[-_]/)[0];
	const map: Record<string, string> = {
		en: l.includes('gb') || l.includes('uk') ? 'en_uk' : 'en_us',
		de: 'de', fr: 'fr', es: 'es', it: 'it', nl: 'nl', pt: 'pt',
		fi: 'fi', sv: 'sv', no: 'no', da: 'da', pl: 'pl', ru: 'ru',
		uk: 'uk', cs: 'cs', sk: 'sk', sl: 'sl', hu: 'hu', ro: 'ro',
		tr: 'tr', ar: 'ar', ja: 'ja', ko: 'ko', th: 'th', zh: 'zh', af: 'af'
	};
	return map[base] ?? 'en_us';
}

function stored<T>(key: string, fallback: T): { value: T } {
	const raw = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
	let initial: T;
	if (raw === null) {
		initial = fallback;
	} else if (typeof fallback === 'number') {
		initial = parseFloat(raw) as T;
	} else if (typeof fallback === 'boolean') {
		initial = (raw === 'true') as T;
	} else {
		initial = raw as T;
	}

	let current = $state(initial);

	return {
		get value() { return current; },
		set value(v: T) {
			current = v;
			if (typeof window !== 'undefined') {
				localStorage.setItem(key, String(v));
			}
		}
	};
}

function getDefaultLabelLang(): string {
	if (typeof navigator === 'undefined') return 'en_us';
	return mapBrowserLangToLabelLang(navigator.language);
}

function getDefaultUiLang(): string {
	if (typeof navigator === 'undefined') return 'en';
	const saved = localStorage.getItem('bn_ui_lang');
	if (saved) return saved;
	const base = navigator.language.split('-')[0];
	return ['de', 'fr', 'it', 'es', 'pt', 'nl', 'ru'].includes(base) ? base : 'en';
}

const DEFAULTS = {
	threshold: 0.6,
	sensitivity: 1.0,
	inferenceInterval: 50,
	inputGain: 1.0,
	rumbleFilterFreq: 200,
	geoEnabled: true,
	geoThreshold: 0.05,
	detectionLaneCount: 3,
	specMinFreq: 0,
	specMaxFreq: 12000,
	specMinDb: -120,
	specMaxDb: -40,
	specDuration: 20,
	specAxisTicks: 9,
	labelLang: getDefaultLabelLang(),
	uiLang: getDefaultUiLang(),
} as const;

// Detection & Model
export const threshold = stored<number>('bn_threshold', DEFAULTS.threshold);
export const sensitivity = stored<number>('bn_sensitivity', DEFAULTS.sensitivity);
export const inferenceInterval = stored<number>('bn_inference_interval', DEFAULTS.inferenceInterval);
export const inputGain = stored<number>('bn_input_gain', DEFAULTS.inputGain);
export const rumbleFilterFreq = stored<number>('bn_rumble_freq', DEFAULTS.rumbleFilterFreq);
export const geoEnabled = stored<boolean>('bn_geo_enabled', DEFAULTS.geoEnabled);
export const geoThreshold = stored<number>('bn_geo_threshold', DEFAULTS.geoThreshold);

// Detection display
export const detectionLaneCount = stored<number>('bn_lane_count', DEFAULTS.detectionLaneCount);

// Spectrogram
export const specMinFreq = stored<number>('bn_spec_min_freq', DEFAULTS.specMinFreq);
export const specMaxFreq = stored<number>('bn_spec_max_freq', DEFAULTS.specMaxFreq);
export const specMinDb = stored<number>('bn_spec_min_db', DEFAULTS.specMinDb);
export const specMaxDb = stored<number>('bn_spec_max_db', DEFAULTS.specMaxDb);
export const specDuration = stored<number>('bn_spec_duration', DEFAULTS.specDuration);
export const specAxisTicks = stored<number>('bn_spec_axis_ticks', DEFAULTS.specAxisTicks);

// Language
export const labelLang = stored<string>('bn_lang', DEFAULTS.labelLang);
export const uiLang = stored<string>('bn_ui_lang', DEFAULTS.uiLang);

export function resetSettingsToDefaults(): void {
	threshold.value = DEFAULTS.threshold;
	sensitivity.value = DEFAULTS.sensitivity;
	inferenceInterval.value = DEFAULTS.inferenceInterval;
	inputGain.value = DEFAULTS.inputGain;
	rumbleFilterFreq.value = DEFAULTS.rumbleFilterFreq;
	geoEnabled.value = DEFAULTS.geoEnabled;
	geoThreshold.value = DEFAULTS.geoThreshold;
	detectionLaneCount.value = DEFAULTS.detectionLaneCount;
	specMinFreq.value = DEFAULTS.specMinFreq;
	specMaxFreq.value = DEFAULTS.specMaxFreq;
	specMinDb.value = DEFAULTS.specMinDb;
	specMaxDb.value = DEFAULTS.specMaxDb;
	specDuration.value = DEFAULTS.specDuration;
	specAxisTicks.value = DEFAULTS.specAxisTicks;
	labelLang.value = DEFAULTS.labelLang;
	uiLang.value = DEFAULTS.uiLang;
}
