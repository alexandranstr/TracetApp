namespace Tracet.Application.Places;

public sealed record PlaceSuggestion(string PlaceId, string Name, string SecondaryText);

public sealed record PlaceDetails(
    double Latitude,
    double Longitude,
    string Address,
    string CityName,
    string CountryName,
    int EntityType);

public sealed record AddressLookup(string CityName, string CountryName, string Address);
