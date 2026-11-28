using Tracet.Application.Common;

namespace Tracet.Application.Places;

public static class PlaceRules
{
    public const int MinQueryLength = 2;
    public const int MaxQueryLength = 200;
    public const int MaxPlaceIdLength = 300;

    public static Error? ValidateQuery(string? text)
    {
        var length = text?.Trim().Length ?? 0;
        if (length < MinQueryLength)
            return Error.Validation($"Type at least {MinQueryLength} characters to search.");
        return length > MaxQueryLength
            ? Error.Validation($"Search text is too long. Maximum {MaxQueryLength} characters.")
            : null;
    }

    public static Error? ValidatePlaceId(string? placeId) =>
        !string.IsNullOrEmpty(placeId) && placeId.Length <= MaxPlaceIdLength && placeId.All(IsIdCharacter)
            ? null
            : Error.Validation("Invalid place id.");

    public static Error? ValidateCoordinates(double latitude, double longitude)
    {
        if (double.IsNaN(latitude) || latitude is < -90 or > 90)
            return Error.Validation("Invalid latitude. Must be between -90 and 90.");
        if (double.IsNaN(longitude) || longitude is < -180 or > 180)
            return Error.Validation("Invalid longitude. Must be between -180 and 180.");
        return null;
    }

    private static bool IsIdCharacter(char c) => char.IsAsciiLetterOrDigit(c) || c is '-' or '_';
}
