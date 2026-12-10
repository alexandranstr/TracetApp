using Tracet.Application.Social;

namespace Tracet.Application.Pins;

public static class PinAudiences
{
    public static async Task<PinAudience> PinAudienceAsync(
        this ISocialGraph socialGraph, string userId, CancellationToken cancellationToken = default) =>
        new(userId,
            await socialGraph.GetFriendIdsAsync(userId, cancellationToken),
            (await socialGraph.GetBlockRelationsAsync(userId, cancellationToken)).All);
}
