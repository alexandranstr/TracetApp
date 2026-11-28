using System.Text.Json;
using Tracet.Application.Common;
using Tracet.Domain.Constants;

namespace Tracet.Application.Pins;

public static class PinRules
{
    public const int MaxTitleLength = 200;
    public const int MaxJournalLength = 5000;
    public const int MaxPhotos = 10;
    private const string PhotoFolder = "pins";

    public static Error? ValidateCreate(CreatePinRequest request, string userId, StorageSettings storage)
    {
        if (request.Location is null)
            return Error.Validation("Invalid pin or location data.");
        if (string.IsNullOrWhiteSpace(request.Title))
            return Error.Validation("Title is required.");
        if (request.Location.Latitude is < -90 or > 90)
            return Error.Validation("Invalid latitude. Must be between -90 and 90.");
        if (request.Location.Longitude is < -180 or > 180)
            return Error.Validation("Invalid longitude. Must be between -180 and 180.");

        return ValidateContent(request.Title, request.JournalEntry, request.Category, request.Rating)
            ?? ValidatePhotos(request.PhotoUrlsJson, userId, storage);
    }

    public static Error? ValidateUpdate(UpdatePinRequest request, string userId, StorageSettings storage)
    {
        if (request.Title is not null && string.IsNullOrWhiteSpace(request.Title))
            return Error.Validation("Title is required.");

        return ValidateContent(request.Title, request.JournalEntry, request.Category, request.Rating)
            ?? ValidatePhotos(request.PhotoUrlsJson, userId, storage);
    }

    public static Error? ValidatePhotos(string? photoUrlsJson, string userId, StorageSettings storage)
    {
        if (photoUrlsJson is null)
            return null;

        List<string>? urls;
        try
        {
            urls = JsonSerializer.Deserialize<List<string>>(photoUrlsJson);
        }
        catch (JsonException)
        {
            urls = null;
        }

        if (urls is null)
            return Error.Validation("Photos must be a list of storage URLs.");
        if (urls.Count > MaxPhotos)
            return Error.Validation($"A pin can have at most {MaxPhotos} photos.");
        return urls.All(url => StorageUrl.IsUserFile(url, storage, PhotoFolder, userId))
            ? null
            : Error.Validation("Photos must be uploaded to your own Tracet storage first.");
    }

    private static Error? ValidateContent(string? title, string? journalEntry, string? category, int? rating)
    {
        if (title?.Length > MaxTitleLength)
            return Error.Validation($"Title is too long. Maximum {MaxTitleLength} characters.");
        if (journalEntry?.Length > MaxJournalLength)
            return Error.Validation($"Journal entry is too long. Maximum {MaxJournalLength} characters.");
        if (rating is < 1 or > 5)
            return Error.Validation("Rating must be between 1 and 5.");
        if (!string.IsNullOrEmpty(category) && !PinCategories.IsValid(category))
            return Error.Validation($"Invalid category. Must be one of: {string.Join(", ", PinCategories.All)}");

        return null;
    }
}
