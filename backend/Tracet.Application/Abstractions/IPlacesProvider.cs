using Tracet.Application.Places;

namespace Tracet.Application.Abstractions;

public interface IPlacesProvider
{
    Task<IReadOnlyList<PlaceSuggestion>> SearchAsync(string text, CancellationToken cancellationToken = default);

    Task<PlaceDetails?> GetDetailsAsync(string placeId, CancellationToken cancellationToken = default);

    Task<AddressLookup> LookUpAddressAsync(double latitude, double longitude, CancellationToken cancellationToken = default);
}

public sealed class PlacesUnavailableException(string message, Exception? innerException = null)
    : Exception(message, innerException);
