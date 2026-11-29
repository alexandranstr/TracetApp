using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Polly;
using Tracet.Application.Abstractions;
using Tracet.Application.Common;
using Tracet.Infrastructure.Ai;
using Tracet.Infrastructure.Firebase;
using Tracet.Infrastructure.Google;
using Tracet.Infrastructure.Persistence;

namespace Tracet.Infrastructure;

public static class HealthTags
{
    public const string Ready = "ready";
}

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services, string connectionString, string storageBucket)
    {
        services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));
        services.AddScoped<IAppDbContext>(provider => provider.GetRequiredService<AppDbContext>());
        services.AddHealthChecks().AddDbContextCheck<AppDbContext>("database", tags: [HealthTags.Ready]);
        services.AddSingleton(new StorageSettings(storageBucket));
        services.AddHttpClient<FirebaseIdentityProvider>(client =>
        {
            client.BaseAddress = new Uri(FirebaseIdentityProvider.BaseAddress);
            client.Timeout = TimeSpan.FromSeconds(10);
        });
        services.AddTransient<IIdentityProvider>(provider => provider.GetRequiredService<FirebaseIdentityProvider>());
        services.AddSingleton<IFileStorage, FirebaseFileStorage>();
        services.AddAiModels();
        services.AddGooglePlaces();
        return services;
    }

    public static void MigrateDatabase(this IServiceProvider services)
    {
        using var scope = services.CreateScope();
        scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
    }

    public static IServiceCollection AddGooglePlaces(this IServiceCollection services)
    {
        services.AddHttpClient<GooglePlacesProvider>(client => client.BaseAddress = new Uri(GooglePlacesProvider.BaseAddress))
            .AddStandardResilienceHandler(options =>
            {
                options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(5);
                options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(15);
                options.Retry.MaxRetryAttempts = 2;
                options.Retry.Delay = TimeSpan.FromMilliseconds(200);
            });
        services.AddTransient<IPlacesProvider>(provider => provider.GetRequiredService<GooglePlacesProvider>());
        return services;
    }

    private static void AddAiModels(this IServiceCollection services)
    {
        services.AddHttpClient<GeminiModel>(client =>
            {
                client.BaseAddress = new Uri(GeminiModel.BaseAddress);
                client.Timeout = TimeSpan.FromMinutes(5);
            })
            .AddStandardResilienceHandler(options =>
            {
                options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(60);
                options.TotalRequestTimeout.Timeout = TimeSpan.FromMinutes(4);
                options.Retry.MaxRetryAttempts = 3;
                options.Retry.Delay = TimeSpan.FromSeconds(2);
                options.Retry.BackoffType = DelayBackoffType.Exponential;
                options.CircuitBreaker.SamplingDuration = TimeSpan.FromMinutes(2);
                options.CircuitBreaker.MinimumThroughput = 5;
                options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30);
            });

        services.AddHttpClient<TraceyModel>((provider, client) =>
            client.BaseAddress = new Uri(provider.GetRequiredService<IConfiguration>()["Ollama:BaseUrl"] ?? TraceyModel.DefaultBaseAddress));

        services.AddTransient<IAiModel>(provider => provider.GetRequiredService<GeminiModel>());
        services.AddTransient<IAiModel>(provider => provider.GetRequiredService<TraceyModel>());
    }
}
