using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Pins;

public class PinPhotoTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public PinPhotoTests(TracetApiFactory api) => _api = api;

    private static string Photos(params string[] urls) => JsonSerializer.Serialize(urls);

    private static object PinWithPhotos(string photosJson) => new
    {
        title = "With photos",
        category = "Cafe",
        rating = 4,
        visitedAt = DateTime.UtcNow,
        location = new { latitude = 10.0, longitude = 20.0, cityName = "Brasov", countryName = "Romania" },
        photoUrlsJson = photosJson,
        tagsVectorJson = "[]"
    };

    [Fact]
    public async Task Photos_in_the_users_own_storage_folder_are_accepted_on_create_and_update()
    {
        var alice = await _api.CreateUserAsync("alice");
        var client = _api.ClientFor(alice);

        var created = await client.PostAsJsonAsync("/api/pins", PinWithPhotos(Photos(StorageTestData.PinPhoto(alice))));
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
        var updated = await client.PutAsJsonAsync($"/api/pins/{id}", new { photoUrlsJson = Photos(StorageTestData.PinPhoto(alice, "b.jpg")) });

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
    }

    [Theory]
    [InlineData("other host")]
    [InlineData("other bucket")]
    [InlineData("other users folder")]
    [InlineData("chat folder")]
    [InlineData("plain http")]
    [InlineData("no object path")]
    public async Task Photos_outside_the_users_own_pin_folder_are_rejected(string kind)
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        var url = kind switch
        {
            "other host" => "https://evil.example/tracker.gif",
            "other bucket" => StorageTestData.PinPhoto(alice, bucket: "attacker-project.firebasestorage.app"),
            "other users folder" => StorageTestData.PinPhoto(bob),
            "chat folder" => StorageTestData.ChatImage(alice),
            "plain http" => StorageTestData.PinPhoto(alice).Replace("https://", "http://"),
            _ => "https://firebasestorage.googleapis.com/v0/b/tracet-c5152.firebasestorage.app/o/"
        };
        var client = _api.ClientFor(alice);

        var create = await client.PostAsJsonAsync("/api/pins", PinWithPhotos(Photos(url)));
        var existing = await client.PostAsJsonAsync("/api/pins", PinWithPhotos("[]"));
        var id = (await existing.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
        var update = await client.PutAsJsonAsync($"/api/pins/{id}", new { photoUrlsJson = Photos(url) });

        Assert.Equal(HttpStatusCode.BadRequest, create.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, update.StatusCode);
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("{\"a\":1}")]
    [InlineData("[1,2]")]
    public async Task Photo_lists_must_be_a_json_array_of_urls(string photosJson)
    {
        var alice = await _api.CreateUserAsync("alice");

        var response = await _api.ClientFor(alice).PostAsJsonAsync("/api/pins", PinWithPhotos(photosJson));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_pin_holds_at_most_ten_photos()
    {
        var alice = await _api.CreateUserAsync("alice");
        var photos = Enumerable.Range(0, 11).Select(i => StorageTestData.PinPhoto(alice, $"{i}.jpg")).ToArray();

        var response = await _api.ClientFor(alice).PostAsJsonAsync("/api/pins", PinWithPhotos(Photos(photos)));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Deleting_a_pin_deletes_its_photos_from_storage()
    {
        var alice = await _api.CreateUserAsync("alice");
        var client = _api.ClientFor(alice);
        var photo = StorageTestData.PinPhoto(alice, $"{Guid.NewGuid():N}.jpg");
        var created = await client.PostAsJsonAsync("/api/pins", PinWithPhotos(Photos(photo)));
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var deleted = await client.DeleteAsync($"/api/pins/{id}");

        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Contains((alice, photo), _api.Storage.DeletedFiles);
    }

    [Fact]
    public async Task Photos_removed_from_a_pin_are_deleted_from_storage()
    {
        var alice = await _api.CreateUserAsync("alice");
        var client = _api.ClientFor(alice);
        var kept = StorageTestData.PinPhoto(alice, $"{Guid.NewGuid():N}.jpg");
        var removed = StorageTestData.PinPhoto(alice, $"{Guid.NewGuid():N}.jpg");
        var created = await client.PostAsJsonAsync("/api/pins", PinWithPhotos(Photos(kept, removed)));
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        await client.PutAsJsonAsync($"/api/pins/{id}", new { photoUrlsJson = Photos(kept) });

        Assert.Contains((alice, removed), _api.Storage.DeletedFiles);
        Assert.DoesNotContain((alice, kept), _api.Storage.DeletedFiles);
    }
}
