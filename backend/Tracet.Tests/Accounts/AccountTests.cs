using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Tracet.Domain.Entities;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Accounts;

public class AccountTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public AccountTests(TracetApiFactory api) => _api = api;

    [Fact]
    public async Task Profile_photo_must_be_in_the_users_own_profile_folder()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        var client = _api.ClientFor(alice);
        var own = StorageTestData.Url(StorageTestData.Bucket, "profiles", alice, "me.jpg");

        var accepted = await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = own });
        var external = await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = "https://evil.example/pixel.gif" });
        var othersFolder = await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = StorageTestData.Url(StorageTestData.Bucket, "profiles", bob, "x.jpg") });
        var pinFolder = await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = StorageTestData.PinPhoto(alice) });

        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        Assert.All(new[] { external, othersFolder, pinFolder }, r => Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode));
    }

    [Fact]
    public async Task Sync_creates_the_user_from_the_token_and_keeps_existing_data()
    {
        var userId = TestData.NewUserId("newbie");
        var client = _api.ClientFor(userId);

        var first = await client.PostAsync("/api/auth/sync", null);
        await client.PutAsJsonAsync("/api/auth/profile", new { displayName = "Chosen Name" });
        var second = await (await client.PostAsync("/api/auth/sync", null)).Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(userId, second.GetProperty("id").GetString());
        Assert.Equal($"{userId}@test.local", second.GetProperty("email").GetString());
        Assert.Equal("Chosen Name", second.GetProperty("displayName").GetString());
    }

    [Fact]
    public async Task Profile_is_returned_for_the_signed_in_user()
    {
        var userId = await _api.CreateUserAsync("profiled");

        var profile = await _api.ClientFor(userId).GetJsonAsync("/api/auth/profile");

        Assert.Equal(userId.ToLowerInvariant(), profile.GetProperty("username").GetString());
        Assert.False(profile.TryGetProperty("isTwoFactorEnabled", out _));
    }

    [Fact]
    public async Task Username_is_normalised_unique_and_length_checked()
    {
        var taken = await _api.CreateUserAsync("taken");
        var client = _api.ClientFor(await _api.CreateUserAsync("renamer"));
        var wanted = $"New_{Guid.NewGuid():N}"[..20];

        var ok = await client.PutAsJsonAsync("/api/auth/profile", new { username = wanted, homeCountry = "Romania" });
        var duplicate = await client.PutAsJsonAsync("/api/auth/profile", new { username = taken.ToLowerInvariant() });
        var tooShort = await client.PutAsJsonAsync("/api/auth/profile", new { username = "ab" });

        var profile = await ok.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(wanted.ToLowerInvariant(), profile.GetProperty("username").GetString());
        Assert.Equal("Romania", profile.GetProperty("homeCountry").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooShort.StatusCode);
    }

    [Fact]
    public async Task Two_factor_is_not_offered()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("secure"));

        var toggle = await client.PutAsJsonAsync("/api/auth/toggle-2fa", new { enable = true });

        Assert.Equal(HttpStatusCode.NotFound, toggle.StatusCode);
    }

    [Fact]
    public async Task Phone_number_is_saved_but_never_marked_verified()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("phoned"));

        var saved = await client.PutAsJsonAsync("/api/auth/profile", new { phoneNumber = "+40712345678" });
        var profile = await saved.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal("+40712345678", profile.GetProperty("phoneNumber").GetString());
        Assert.False(profile.TryGetProperty("isPhoneVerified", out _));
    }

    [Fact]
    public async Task Deleting_an_account_removes_all_of_its_data_and_files()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var blockedByAlice = await _api.CreateUserAsync("blockedbyalice");
        var blocksAlice = await _api.CreateUserAsync("blocksalice");
        var aliceClient = _api.ClientFor(alice);
        var ownPhoto = StorageTestData.PinPhoto(alice);
        var ownChatImage = StorageTestData.ChatImage(alice);

        var pin = await aliceClient.PostAsJsonAsync("/api/pins", PinTestData.NewPin());
        var pinId = (await pin.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
        await aliceClient.PutAsJsonAsync($"/api/pins/{pinId}", new { photoUrlsJson = JsonSerializer.Serialize(new[] { ownPhoto }) });
        await aliceClient.PostAsJsonAsync("/api/messages/send-image", new { conversationId, imageUrl = ownChatImage });
        await aliceClient.PostAsJsonAsync("/api/friendships/block", new { targetUserId = blockedByAlice });
        await _api.ClientFor(blocksAlice).PostAsJsonAsync("/api/friendships/block", new { targetUserId = alice });
        await _api.WithDbAsync(async db =>
        {
            db.AIChatHistories.Add(new AIChatHistory { UserId = alice, Role = "user", Content = "hi", Provider = "gemini" });
            await db.SaveChangesAsync();
        });

        var response = await aliceClient.DeleteAsync("/api/auth/account");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        await _api.WithDbAsync(async db =>
        {
            Assert.False(await db.Users.AnyAsync(u => u.Id == alice));
            Assert.True(await db.Users.AnyAsync(u => u.Id == bob));
            Assert.False(await db.Pins.AnyAsync(p => p.UserId == alice));
            Assert.False(await db.Messages.AnyAsync(m => m.SenderId == alice));
            Assert.False(await db.Conversations.AnyAsync(c => c.Id == conversationId));
            Assert.False(await db.Friendships.AnyAsync(f => f.UserId == alice || f.FriendId == alice));
            Assert.False(await db.BlockedUsers.AnyAsync(b => b.UserId == alice || b.BlockedUserId == alice));
            Assert.False(await db.AIChatHistories.AnyAsync(h => h.UserId == alice));
        });
        Assert.Contains(alice, _api.Identity.DeletedUsers);
        Assert.Contains((alice, ownPhoto), _api.Storage.DeletedFiles);
        Assert.Contains((alice, ownChatImage), _api.Storage.DeletedFiles);
    }

    [Fact]
    public async Task Deleting_an_account_lowers_the_tag_counts_of_its_places()
    {
        var placeId = $"place-{Guid.NewGuid():N}";
        var leaving = await _api.CreateUserAsync("leaving");
        var staying = _api.ClientFor(await _api.CreateUserAsync("staying"));
        var pin = await _api.ClientFor(leaving).CreatePinAsync(PinTestData.NewPin(googlePlaceId: placeId, tagsVectorJson: "[1,2]"));
        await staying.CreatePinAsync(PinTestData.NewPin(googlePlaceId: placeId, tagsVectorJson: "[1]"));
        var locationId = pin.GetProperty("location").GetProperty("id").GetInt32();

        var response = await _api.ClientFor(leaving).DeleteAsync("/api/auth/account");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var counts = await _api.WithDbAsync(db => db.LocationTags
            .Where(lt => lt.LocationId == locationId).ToDictionaryAsync(lt => lt.TagId, lt => lt.TagCount));
        Assert.Equal(new Dictionary<int, int> { [1] = 1 }, counts);
    }

    [Fact]
    public async Task A_deleted_account_cannot_be_brought_back_by_its_old_sign_in()
    {
        var leaving = await _api.CreateUserAsync("gone");
        var client = _api.ClientFor(leaving);
        await client.DeleteAsync("/api/auth/account");

        var sync = await client.PostAsync("/api/auth/sync", null);

        Assert.Equal(HttpStatusCode.Unauthorized, sync.StatusCode);
        Assert.False(await _api.WithDbAsync(db => db.Users.AnyAsync(u => u.Id == leaving)));
    }

    [Fact]
    public async Task Deleting_an_account_also_removes_its_profile_photo_and_photos_in_its_chats()
    {
        var (alice, bob, conversationId) = await _api.FriendsWithConversationAsync();
        var profilePhoto = StorageTestData.Url(StorageTestData.Bucket, "profiles", alice, "me.jpg");
        var bobsImage = StorageTestData.ChatImage(bob, "to-alice.jpg");
        await _api.ClientFor(alice).PutAsJsonAsync("/api/auth/profile", new { photoUrl = profilePhoto });
        await _api.ClientFor(bob).PostAsJsonAsync("/api/messages/send-image", new { conversationId, imageUrl = bobsImage });

        await _api.ClientFor(alice).DeleteAsync("/api/auth/account");

        Assert.Contains((alice, profilePhoto), _api.Storage.DeletedFiles);
        Assert.Contains((bob, bobsImage), _api.Storage.DeletedFiles);
    }

    [Fact]
    public async Task Replacing_the_profile_photo_deletes_the_old_one()
    {
        var alice = await _api.CreateUserAsync("alice");
        var client = _api.ClientFor(alice);
        var first = StorageTestData.Url(StorageTestData.Bucket, "profiles", alice, "first.jpg");
        var second = StorageTestData.Url(StorageTestData.Bucket, "profiles", alice, "second.jpg");

        await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = first });
        await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = first });
        Assert.DoesNotContain((alice, first), _api.Storage.DeletedFiles);

        await client.PutAsJsonAsync("/api/auth/profile", new { photoUrl = second });
        Assert.Contains((alice, first), _api.Storage.DeletedFiles);
        Assert.DoesNotContain((alice, second), _api.Storage.DeletedFiles);
    }

    [Fact]
    public async Task Profile_actions_are_not_held_to_the_sign_in_limit()
    {
        var alice = await _api.CreateUserAsync("busy");
        var client = _api.ClientFor(alice);

        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 15; i++)
            statuses.Add((await client.GetAsync("/api/auth/profile")).StatusCode);

        Assert.All(statuses, s => Assert.Equal(HttpStatusCode.OK, s));
    }
}
