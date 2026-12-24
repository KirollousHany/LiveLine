using LiveLine.Application.Interfaces.Infrastructure;
using LiveLine.Application.Interfaces.Repositories;
using LiveLine.Infrastructure.Persistence;
using LiveLine.Infrastructure.Repositories;
using LiveLine.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LiveLine.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is not configured.");

        services.AddDbContext<LiveLineDbContext>(options =>
            options.UseSqlServer(connectionString));

        // Options Pattern: validate JWT & Admin settings immediately on startup
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddOptions<AdminOptions>()
            .Bind(configuration.GetSection(AdminOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddScoped<IOrganizationRepository, OrganizationRepository>();
        services.AddScoped<IQueueRepository, QueueRepository>();

        services.AddSingleton<IPasswordHasher, PasswordHasherService>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddSingleton<IAdminCredentialValidator, AdminCredentialValidator>();

        return services;
    }
}
