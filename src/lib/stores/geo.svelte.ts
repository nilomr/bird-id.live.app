/**
 * Geolocation state.
 */

export interface GeoPosition {
	lat: number;
	lon: number;
	accuracy: number;
	timestamp: number;
}

let geolocation = $state<GeoPosition | null>(null);
let geoWatchId: number | null = null;

export const geoState = {
	get geolocation() { return geolocation; },
	set geolocation(v: GeoPosition | null) { geolocation = v; },

	get isWatching() { return geoWatchId !== null; }
};

export function startGeoWatch(onUpdate: (pos: GeoPosition) => void, onError: () => void): void {
	if (!navigator.geolocation) {
		onError();
		return;
	}
	stopGeoWatch();

	geoWatchId = navigator.geolocation.watchPosition(
		(pos) => {
			const geo: GeoPosition = {
				lat: pos.coords.latitude,
				lon: pos.coords.longitude,
				accuracy: pos.coords.accuracy,
				timestamp: pos.timestamp
			};
			geolocation = geo;
			onUpdate(geo);
		},
		(err) => {
			console.warn('Geolocation error', err);
			geolocation = null;
			onError();
		},
		{
			enableHighAccuracy: true,
			maximumAge: 15000,
			timeout: 20000
		}
	);
}

export function stopGeoWatch(): void {
	if (geoWatchId !== null) {
		navigator.geolocation.clearWatch(geoWatchId);
		geoWatchId = null;
	}
}
