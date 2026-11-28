using System.Globalization;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Tracet.Application.Abstractions;
using Tracet.Application.Places;
using Tracet.Domain.Enums;

namespace Tracet.Infrastructure.Google;

public sealed class GooglePlacesProvider(HttpClient http, IConfiguration configuration, ILogger<GooglePlacesProvider> logger)
    : IPlacesProvider
{
    public const string BaseAddress = "https://maps.googleapis.com/maps/api/";
    private const string ApiKeySetting = "GoogleMapsApiKey";

    public Task<IReadOnlyList<PlaceSuggestion>> SearchAsync(string text, CancellationToken cancellationToken = default) =>
        RequestAsync("place/autocomplete/json", [("input", text)], (status, root) =>
        {
            if (status != "OK" || !root.TryGetProperty("predictions", out var predictions))
                return [];

            return (IReadOnlyList<PlaceSuggestion>)predictions.EnumerateArray()
                .Select(p => new PlaceSuggestion(
                    Text(p, "place_id"),
                    Text(p, "structured_formatting", "main_text") is { Length: > 0 } main ? main : Text(p, "description"),
                    Text(p, "structured_formatting", "secondary_text")))
                .Where(s => s.PlaceId.Length > 0)
                .ToList();
        }, cancellationToken);

    public Task<PlaceDetails?> GetDetailsAsync(string placeId, CancellationToken cancellationToken = default) =>
        RequestAsync("place/details/json", [("place_id", placeId)], (status, root) =>
        {
            if (status != "OK" || !root.TryGetProperty("result", out var result)
                || !result.TryGetProperty("geometry", out var geometry)
                || !geometry.TryGetProperty("location", out var location))
                return null;

            var (city, country) = CityAndCountry(result);
            return new PlaceDetails(
                location.GetProperty("lat").GetDouble(),
                location.GetProperty("lng").GetDouble(),
                Text(result, "formatted_address"),
                city,
                country,
                (int)KindOf(result));
        }, cancellationToken, notFoundStatuses: ["NOT_FOUND", "INVALID_REQUEST"]);

    public async Task<AddressLookup> LookUpAddressAsync(double latitude, double longitude, CancellationToken cancellationToken = default)
    {
        var coordinates = string.Create(CultureInfo.InvariantCulture, $"{latitude:F4}, {longitude:F4}");
        var latlng = string.Create(CultureInfo.InvariantCulture, $"{latitude},{longitude}");

        return await RequestAsync("geocode/json", [("latlng", latlng)], (status, root) =>
        {
            if (status != "OK" || !root.TryGetProperty("results", out var results) || results.GetArrayLength() == 0)
                return new AddressLookup("", "", coordinates);

            var first = results[0];
            var (city, country) = CityAndCountry(first);
            return new AddressLookup(city, country, Text(first, "formatted_address") is { Length: > 0 } address ? address : coordinates);
        }, cancellationToken);
    }

    private async Task<T> RequestAsync<T>(
        string path,
        (string Name, string Value)[] query,
        Func<string?, JsonElement, T> read,
        CancellationToken cancellationToken,
        string[]? notFoundStatuses = null)
    {
        var apiKey = configuration[ApiKeySetting];
        if (string.IsNullOrEmpty(apiKey))
            throw new PlacesUnavailableException("Google Maps API key is not configured.");

        (string Name, string Value)[] parameters = [.. query, ("key", apiKey)];
        var url = path + "?" + string.Join('&', parameters.Select(p => $"{p.Name}={Uri.EscapeDataString(p.Value)}"));

        try
        {
            using var response = await http.GetAsync(url, cancellationToken);
            if (!response.IsSuccessStatusCode)
                throw new PlacesUnavailableException($"Google Maps returned {(int)response.StatusCode}.");

            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
            var status = document.RootElement.TryGetProperty("status", out var value) ? value.GetString() : null;
            if (status is not ("OK" or "ZERO_RESULTS") && notFoundStatuses?.Contains(status) != true)
            {
                logger.LogWarning("Google Maps {Path} answered {Status}: {Message}", path, status, Text(document.RootElement, "error_message"));
                throw new PlacesUnavailableException($"Google Maps answered {status}.");
            }

            return read(status, document.RootElement);
        }
        catch (Exception ex) when (ex is not PlacesUnavailableException and not OperationCanceledException { CancellationToken.IsCancellationRequested: true })
        {
            throw new PlacesUnavailableException("Google Maps could not be reached.", ex);
        }
    }

    private static string Text(JsonElement element, params string[] path)
    {
        foreach (var name in path)
        {
            if (element.ValueKind != JsonValueKind.Object || !element.TryGetProperty(name, out element))
                return string.Empty;
        }

        return element.ValueKind == JsonValueKind.String ? element.GetString() ?? string.Empty : string.Empty;
    }

    private static (string City, string Country) CityAndCountry(JsonElement place)
    {
        var components = place.TryGetProperty("address_components", out var list)
            ? list.EnumerateArray().Select(c => (Name: Text(c, "long_name"), Types: Types(c))).ToList()
            : [];

        var city = components.LastOrDefault(c => c.Types.Overlaps(["locality", "administrative_area_level_3"])).Name
                   ?? components.FirstOrDefault(c => c.Types.Overlaps(["sublocality", "political"])).Name;
        var country = components.LastOrDefault(c => c.Types.Contains("country")).Name;
        return (city ?? string.Empty, country ?? string.Empty);
    }

    private static EntityType KindOf(JsonElement place)
    {
        var types = Types(place);
        if (types.Overlaps(["locality", "administrative_area_level_1", "administrative_area_level_2"])) return EntityType.City;
        if (types.Overlaps(["route", "street_address"])) return EntityType.Street;
        if (types.Overlaps(["neighborhood", "sublocality"])) return EntityType.Area;
        return EntityType.POI;
    }

    private static HashSet<string> Types(JsonElement element) =>
        element.TryGetProperty("types", out var types) && types.ValueKind == JsonValueKind.Array
            ? types.EnumerateArray().Select(t => t.GetString() ?? string.Empty).ToHashSet()
            : [];
}
