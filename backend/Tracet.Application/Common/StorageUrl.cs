namespace Tracet.Application.Common;

public sealed record StorageSettings(string Bucket);

public readonly record struct StorageObject(string Bucket, string Name)
{
    public string? Folder => Name.Split('/') is [var folder, _, _, ..] ? folder : null;
    public string? Owner => Name.Split('/') is [_, var owner, _, ..] ? owner : null;
}

public static class StorageUrl
{
    private const string Host = "firebasestorage.googleapis.com";

    public static bool TryParse(string? url, out StorageObject storageObject)
    {
        storageObject = default;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || uri.Host != Host)
            return false;

        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var bucketIndex = Array.IndexOf(segments, "b");
        var objectIndex = Array.IndexOf(segments, "o");
        if (bucketIndex < 0 || objectIndex != bucketIndex + 2 || objectIndex + 1 >= segments.Length)
            return false;

        storageObject = new StorageObject(
            segments[bucketIndex + 1],
            Uri.UnescapeDataString(string.Join('/', segments[(objectIndex + 1)..])));
        return true;
    }

    public static bool IsUserFile(string? url, StorageSettings storage, string folder, string ownerId) =>
        TryParse(url, out var file)
        && file.Bucket == storage.Bucket
        && file.Folder == folder
        && file.Owner == ownerId;
}
