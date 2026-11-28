import { api } from '../../api/client';
import { placesApi } from './placesApi';

jest.mock('@react-native-firebase/auth', () => ({ getAuth: jest.fn() }));
jest.mock('../../api/client', () => ({
    ...jest.requireActual('../../api/client'),
    api: { get: jest.fn() },
}));

const get = api.get as jest.Mock;

afterEach(() => {
    jest.restoreAllMocks();
    get.mockReset();
});

describe('placesApi', () => {
    it('asks the backend for suggestions and never calls Google itself', async () => {
        const fetchSpy = jest.spyOn(globalThis, 'fetch');
        get.mockResolvedValue([{ placeId: 'p1', name: 'Brasov', secondaryText: 'Romania' }]);

        const suggestions = await placesApi.search('bra sov');

        expect(get).toHaveBeenCalledWith('/api/places/search?q=bra%20sov');
        expect(suggestions[0].name).toBe('Brasov');
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('asks the backend for the details of a place', async () => {
        get.mockResolvedValue({ latitude: 45.64, longitude: 25.58, address: 'Brasov', cityName: 'Brasov', countryName: 'Romania', entityType: 1 });

        const place = await placesApi.details('ChIJ1');

        expect(get).toHaveBeenCalledWith('/api/places/details?placeId=ChIJ1');
        expect(place.cityName).toBe('Brasov');
    });

    it('returns the address the backend found for a tapped spot', async () => {
        get.mockResolvedValue({ cityName: 'Brasov', countryName: 'Romania', address: 'Strada Republicii' });

        const address = await placesApi.reverseGeocode({ latitude: 45.64, longitude: 25.58 });

        expect(get).toHaveBeenCalledWith('/api/places/address?latitude=45.64&longitude=25.58');
        expect(address.address).toBe('Strada Republicii');
    });

    it('falls back to the coordinates when the address lookup fails', async () => {
        get.mockRejectedValue(new Error('offline'));

        await expect(placesApi.reverseGeocode({ latitude: 45.12347, longitude: 25.6789 }))
            .resolves.toEqual({ cityName: '', countryName: '', address: '45.1235, 25.6789' });
    });

    it('turns a GeoJSON city outline into map coordinates', async () => {
        jest.spyOn(globalThis, 'fetch').mockResolvedValue({
            json: async () => ({ features: [{ geometry: { type: 'Polygon', coordinates: [[[4.9, 52.3], [5.0, 52.4]]] } }] }),
        } as Response);

        await expect(placesApi.cityBoundary('Amsterdam')).resolves.toEqual([
            { latitude: 52.3, longitude: 4.9 },
            { latitude: 52.4, longitude: 5.0 },
        ]);
    });

    it('returns no outline when the lookup fails', async () => {
        jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));

        await expect(placesApi.cityBoundary('Amsterdam')).resolves.toEqual([]);
    });
});
