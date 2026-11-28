using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Tracet.Tests.Infrastructure;
using Xunit;

namespace Tracet.Tests.Security;

public sealed class ProductionApiFactory : TracetApiFactory
{
    protected override string EnvironmentName => "Production";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("HTTPS_PORT", "443");
    }
}

public class HttpsTests : IClassFixture<ProductionApiFactory>, IClassFixture<TracetApiFactory>
{
    private readonly ProductionApiFactory _production;
    private readonly TracetApiFactory _testing;

    public HttpsTests(ProductionApiFactory production, TracetApiFactory testing)
    {
        _production = production;
        _testing = testing;
    }

    private static WebApplicationFactoryClientOptions To(string baseAddress) =>
        new() { BaseAddress = new Uri(baseAddress), AllowAutoRedirect = false };

    [Fact]
    public async Task Starting_the_api_does_not_force_development_mode()
    {
        _production.CreateClient().Dispose();

        Assert.NotEqual("Development", Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"));
        Assert.Equal("Production", _production.Services.GetRequiredService<IWebHostEnvironment>().EnvironmentName);
    }

    [Fact]
    public async Task Production_redirects_plain_http_to_https()
    {
        var response = await _production.CreateClient(To("http://tracet.example")).GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.TemporaryRedirect, response.StatusCode);
        Assert.Equal("https://tracet.example/api/health", response.Headers.Location!.ToString());
    }

    [Fact]
    public async Task Production_tells_browsers_to_keep_using_https()
    {
        var response = await _production.CreateClient(To("https://tracet.example")).GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("max-age=", response.Headers.GetValues("Strict-Transport-Security").Single());
    }

    [Fact]
    public async Task Local_testing_stays_on_plain_http()
    {
        var response = await _testing.CreateClient(To("http://tracet.example")).GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.False(response.Headers.Contains("Strict-Transport-Security"));
    }
}
