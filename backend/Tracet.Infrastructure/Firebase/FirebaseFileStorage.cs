using System.Net;
using FirebaseAdmin;
using Google;
using Google.Cloud.Storage.V1;
using Microsoft.Extensions.Logging;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;

namespace Tracet.Infrastructure.Firebase;

public sealed class FirebaseFileStorage(StorageSettings storage, ILogger<FirebaseFileStorage> logger) : IFileStorage
{
    private readonly Lazy<StorageClient?> _client = new(CreateClient);

    public async Task DeleteUserFileAsync(string ownerId, string fileUrl, CancellationToken cancellationToken = default)
    {
        try
        {
            if (StorageUrl.TryParse(fileUrl, out var file) && file.Bucket == storage.Bucket && file.Owner == ownerId && _client.Value is { } client)
                await client.DeleteObjectAsync(file.Bucket, file.Name, cancellationToken: cancellationToken);
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
        {
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Could not delete file {FileUrl}", fileUrl);
        }
    }

    private static StorageClient? CreateClient() =>
        FirebaseApp.DefaultInstance?.Options.Credential is { } credential ? StorageClient.Create(credential) : null;
}
