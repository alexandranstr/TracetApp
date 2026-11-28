using System.Collections.Concurrent;
using Tracet.Application.Abstractions;
using Tracet.Application.Places;

namespace Tracet.Tests.Infrastructure;

public sealed class FakeIdentityProvider : IIdentityProvider
{
    public ConcurrentBag<string> DeletedUsers { get; } = [];

    public Task DeleteUserAsync(string userId, CancellationToken cancellationToken = default)
    {
        DeletedUsers.Add(userId);
        return Task.CompletedTask;
    }
}

public sealed class FakeFileStorage : IFileStorage
{
    public ConcurrentBag<(string OwnerId, string Url)> DeletedFiles { get; } = [];

    public Task DeleteUserFileAsync(string ownerId, string fileUrl, CancellationToken cancellationToken = default)
    {
        DeletedFiles.Add((ownerId, fileUrl));
        return Task.CompletedTask;
    }
}

public sealed class FakeAiModel(string provider) : IAiModel
{
    public string Provider { get; } = provider;
    public bool Available { get; set; } = true;
    public ConcurrentQueue<AiPrompt> Prompts { get; } = new();

    public Task<string> GenerateAsync(AiPrompt prompt, CancellationToken cancellationToken = default)
    {
        Prompts.Enqueue(prompt);
        return Available
            ? Task.FromResult($"{Provider} reply to: {prompt.Conversation[^1].Text}")
            : throw new AiUnavailableException($"{Provider} is down");
    }
}

public sealed class FakePlacesProvider : IPlacesProvider
{
    public bool Available { get; set; } = true;
    public ConcurrentQueue<string> Searches { get; } = new();

    public Task<IReadOnlyList<PlaceSuggestion>> SearchAsync(string text, CancellationToken cancellationToken = default)
    {
        EnsureAvailable();
        Searches.Enqueue(text);
        return Task.FromResult<IReadOnlyList<PlaceSuggestion>>([new PlaceSuggestion("place-1", "Brasov", "Romania")]);
    }

    public Task<PlaceDetails?> GetDetailsAsync(string placeId, CancellationToken cancellationToken = default)
    {
        EnsureAvailable();
        return Task.FromResult<PlaceDetails?>(placeId == "missing"
            ? null
            : new PlaceDetails(45.64, 25.58, "Brasov, Romania", "Brasov", "Romania", 1));
    }

    public Task<AddressLookup> LookUpAddressAsync(double latitude, double longitude, CancellationToken cancellationToken = default)
    {
        EnsureAvailable();
        return Task.FromResult(new AddressLookup("Brasov", "Romania", "Strada Republicii, Brasov"));
    }

    private void EnsureAvailable()
    {
        if (!Available) throw new PlacesUnavailableException("Google said REQUEST_DENIED for key AIza-secret-detail");
    }
}
