using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Tracet.Api.Extensions;
using Tracet.Application.Places;

namespace Tracet.Api.Controllers;

[EnableRateLimiting(RateLimitPolicies.Places)]
public class PlacesController(IPlaceService places) : ApiController
{
    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string? q, CancellationToken cancellationToken) =>
        Respond(await places.SearchAsync(q, cancellationToken));

    [HttpGet("details")]
    public async Task<IActionResult> Details([FromQuery] string? placeId, CancellationToken cancellationToken) =>
        Respond(await places.GetDetailsAsync(placeId, cancellationToken));

    [HttpGet("address")]
    public async Task<IActionResult> Address(
        [FromQuery] double latitude, [FromQuery] double longitude, CancellationToken cancellationToken) =>
        Respond(await places.LookUpAddressAsync(latitude, longitude, cancellationToken));
}
