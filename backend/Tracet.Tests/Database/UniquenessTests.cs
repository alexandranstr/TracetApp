using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Tracet.Domain.Entities;
using Tracet.Domain.Enums;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Database;

public class UniquenessTests : IClassFixture<TracetApiFactory>
{
    private readonly TracetApiFactory _api;

    public UniquenessTests(TracetApiFactory api) => _api = api;

    private static string Now => DateTime.UtcNow.ToString("O");

    [Fact]
    public async Task A_friendship_is_unique_per_pair_in_either_direction()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        await _api.MakeFriendsAsync(alice, bob);

        await Assert.ThrowsAsync<DbUpdateException>(() => _api.MakeFriendsAsync(bob, alice));
    }

    [Fact]
    public async Task A_block_is_unique_per_pair()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");

        await Assert.ThrowsAsync<DbUpdateException>(() => _api.WithDbAsync(async db =>
        {
            db.BlockedUsers.Add(new BlockedUser { UserId = alice, BlockedUserId = bob });
            db.BlockedUsers.Add(new BlockedUser { UserId = alice, BlockedUserId = bob });
            await db.SaveChangesAsync();
        }));
    }

    [Fact]
    public async Task Usernames_are_unique_but_many_users_may_still_have_none()
    {
        var taken = await _api.CreateUserAsync("taken");

        await _api.WithDbAsync(async db =>
        {
            db.Users.Add(NewUser("blank1", ""));
            db.Users.Add(NewUser("blank2", ""));
            await db.SaveChangesAsync();
        });
        await Assert.ThrowsAsync<DbUpdateException>(() => _api.WithDbAsync(async db =>
        {
            db.Users.Add(NewUser("copy", taken.ToLowerInvariant()));
            await db.SaveChangesAsync();
        }));
    }

    [Fact]
    public async Task Google_place_ids_are_unique_but_empty_ones_are_allowed()
    {
        var placeId = $"place-{Guid.NewGuid():N}";

        await _api.WithDbAsync(async db =>
        {
            db.Locations.Add(NewLocation(placeId));
            db.Locations.Add(NewLocation(""));
            db.Locations.Add(NewLocation(""));
            db.Locations.Add(NewLocation(null));
            await db.SaveChangesAsync();
        });
        await Assert.ThrowsAsync<DbUpdateException>(() => _api.WithDbAsync(async db =>
        {
            db.Locations.Add(NewLocation(placeId));
            await db.SaveChangesAsync();
        }));
    }

    [Fact]
    public async Task A_block_that_loses_a_race_is_reported_as_already_blocked()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        _api.Race.BeforeNextSave(db => db.Database.ExecuteSqlRawAsync(
            "INSERT INTO BlockedUsers (UserId, BlockedUserId, BlockedAt) VALUES ({0}, {1}, {2})", alice, bob, Now));

        var response = await _api.ClientFor(alice).PostAsJsonAsync("/api/friendships/block", new { targetUserId = bob });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(1, await _api.WithDbAsync(db => db.BlockedUsers.CountAsync(b => b.UserId == alice)));
    }

    [Fact]
    public async Task A_friend_request_that_loses_a_race_is_refused_cleanly()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        _api.Race.BeforeNextSave(db => db.Database.ExecuteSqlRawAsync(
            "INSERT INTO Friendships (UserId, FriendId, Status, RequestedAt) VALUES ({0}, {1}, 'Pending', {2})", bob, alice, Now));

        var response = await _api.ClientFor(alice).PostAsJsonAsync("/api/friendships/request", new { receiverId = bob });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(1, await _api.WithDbAsync(db =>
            db.Friendships.CountAsync(f => (f.UserId == alice && f.FriendId == bob) || (f.UserId == bob && f.FriendId == alice))));
    }

    [Fact]
    public async Task A_conversation_that_loses_a_race_returns_the_one_that_won()
    {
        var alice = await _api.CreateUserAsync("alice");
        var bob = await _api.CreateUserAsync("bob");
        await _api.MakeFriendsAsync(alice, bob);
        _api.Race.BeforeNextSave(db => db.Database.ExecuteSqlRawAsync(
            "INSERT INTO Conversations (User1Id, User2Id, LastMessage, LastMessageAt) VALUES ({0}, {1}, '', {2})", bob, alice, Now));

        var response = await _api.ClientFor(alice).PostAsJsonAsync("/api/messages/get-or-create", new { partnerId = bob });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var winner = await _api.WithDbAsync(db => db.Conversations.SingleAsync(c => c.User1Id == bob && c.User2Id == alice));
        Assert.Equal(winner.Id, (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("conversationId").GetInt32());
    }

    [Fact]
    public async Task A_username_that_loses_a_race_is_reported_as_taken()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("renamer"));
        var wanted = $"race_{Guid.NewGuid():N}"[..20];
        _api.Race.BeforeNextSave(db => db.Database.ExecuteSqlRawAsync(
            "INSERT INTO Users (Id, Email, DisplayName, Username, IsPrivateProfile, CreatedAt) VALUES ({0}, {1}, 'Fast', {2}, 0, {3})",
            Guid.NewGuid().ToString("N"), "fast@test.local", wanted.ToLowerInvariant(), Now));

        var response = await client.PutAsJsonAsync("/api/auth/profile", new { username = wanted });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_new_place_that_loses_a_race_reuses_the_place_that_won()
    {
        var client = _api.ClientFor(await _api.CreateUserAsync("pinner"));
        var placeId = $"place-{Guid.NewGuid():N}";
        _api.Race.BeforeNextSave(db => db.Database.ExecuteSqlRawAsync(
            "INSERT INTO Locations (Latitude, Longitude, CityName, CountryName, EntityType, GooglePlaceId) VALUES (10, 10, 'Brasov', 'Romania', 0, {0})", placeId));

        var pin = await client.CreatePinAsync(PinTestData.NewPin(googlePlaceId: placeId));

        var locations = await _api.WithDbAsync(db => db.Locations.Where(l => l.GooglePlaceId == placeId).Select(l => l.Id).ToListAsync());
        Assert.Single(locations);
        var pinLocation = await _api.WithDbAsync(db => db.Pins.Where(p => p.Id == pin.GetProperty("id").GetInt32()).Select(p => p.LocationId).SingleAsync());
        Assert.Equal(locations[0], pinLocation);
    }

    private static User NewUser(string name, string username) => new()
    {
        Id = TestData.NewUserId(name),
        Email = $"{name}@test.local",
        DisplayName = name,
        Username = username,
        CreatedAt = DateTime.UtcNow
    };

    private static Location NewLocation(string? placeId) => new()
    {
        Latitude = 1,
        Longitude = 1,
        CityName = "Brasov",
        CountryName = "Romania",
        GooglePlaceId = placeId
    };
}
