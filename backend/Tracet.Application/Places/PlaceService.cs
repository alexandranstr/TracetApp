using Tracet.Application.Abstractions;
using Tracet.Application.Common;

namespace Tracet.Application.Places;

public interface IPlaceService
{
    Task<Result<PlaceSuggestion[]>> SearchAsync(string? text, CancellationToken cancellationToken = default);

    Task<Result<PlaceDetails>> GetDetailsAsync(string? placeId, CancellationToken cancellationToken = default);

    Task<Result<AddressLookup>> LookUpAddressAsync(double latitude, double longitude, CancellationToken cancellationToken = default);
}

public sealed class PlaceService(IPlacesProvider provider) : IPlaceService
{
    private static readonly Error Unavailable = Error.Unavailable("Place search is temporarily unavailable. Please try again.");

    public async Task<Result<PlaceSuggestion[]>> SearchAsync(string? text, CancellationToken cancellationToken = default)
    {
        if (PlaceRules.ValidateQuery(text) is { } error)
            return error;

        try
        {
            return (await provider.SearchAsync(text!.Trim(), cancellationToken)).ToArray();
        }
        catch (PlacesUnavailableException)
        {
            return Unavailable;
        }
    }

    public async Task<Result<PlaceDetails>> GetDetailsAsync(string? placeId, CancellationToken cancellationToken = default)
    {
        if (PlaceRules.ValidatePlaceId(placeId) is { } error)
            return error;

        try
        {
            return await provider.GetDetailsAsync(placeId!, cancellationToken) is { } details
                ? details
                : Error.NotFound("Place not found.");
        }
        catch (PlacesUnavailableException)
        {
            return Unavailable;
        }
    }

    public async Task<Result<AddressLookup>> LookUpAddressAsync(
        double latitude, double longitude, CancellationToken cancellationToken = default)
    {
        if (PlaceRules.ValidateCoordinates(latitude, longitude) is { } error)
            return error;

        try
        {
            return await provider.LookUpAddressAsync(latitude, longitude, cancellationToken);
        }
        catch (PlacesUnavailableException)
        {
            return Unavailable;
        }
    }
}
