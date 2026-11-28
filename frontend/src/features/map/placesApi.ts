import { api, query } from '../../api/client';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

export interface Coordinate {
    latitude: number;
    longitude: number;
}

export interface PlaceSuggestion {
    placeId: string;
    name: string;
    secondaryText: string;
}

export interface Place extends Coordinate {
    address: string;
    cityName: string;
    countryName: string;
    entityType: number;
}

export interface Address {
    cityName: string;
    countryName: string;
    address: string;
}

export const placesApi = {
    search: (text: string) => api.get<PlaceSuggestion[]>(`/api/places/search${query({ q: text })}`),

    details: (placeId: string) => api.get<Place>(`/api/places/details${query({ placeId })}`),

    async reverseGeocode({ latitude, longitude }: Coordinate): Promise<Address> {
        try {
            return await api.get<Address>(`/api/places/address${query({ latitude, longitude })}`);
        } catch {
            return { cityName: '', countryName: '', address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` };
        }
    },

    async cityBoundary(cityName: string): Promise<Coordinate[]> {
        try {
            const response = await fetch(
                `${NOMINATIM_URL}${query({ q: cityName, format: 'geojson', polygon_geojson: '1', limit: '1' })}`,
                { headers: { 'User-Agent': 'Tracet/1.0' } }
            );
            const data = await response.json();
            const geometry = data.features?.[0]?.geometry;
            const ring: number[][] =
                geometry?.type === 'Polygon' ? geometry.coordinates[0]
                : geometry?.type === 'MultiPolygon' ? geometry.coordinates[0][0]
                : [];
            return ring.map(([longitude, latitude]) => ({ latitude, longitude }));
        } catch {
            return [];
        }
    },
};
