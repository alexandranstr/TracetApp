namespace Tracet.Tests.Infrastructure;

public static class StorageTestData
{
    public const string Bucket = "tracet-c5152.firebasestorage.app";

    public static string PinPhoto(string userId, string name = "a.jpg", string bucket = Bucket) =>
        Url(bucket, "pins", userId, name);

    public static string ChatImage(string userId, string name = "b.jpg", string bucket = Bucket) =>
        Url(bucket, "chat", userId, name);

    public static string Url(string bucket, string folder, string userId, string name) =>
        $"https://firebasestorage.googleapis.com/v0/b/{bucket}/o/{Uri.EscapeDataString($"{folder}/{userId}/{name}")}?alt=media&token=t";
}
