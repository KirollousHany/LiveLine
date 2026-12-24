using System.Security.Cryptography;
using System.Text;
using LiveLine.Application.Interfaces.Infrastructure;
using Microsoft.Extensions.Options;

namespace LiveLine.Infrastructure.Security;

public sealed class AdminCredentialValidator(IOptions<AdminOptions> adminOptions) : IAdminCredentialValidator
{
    public bool IsValidAdmin(string normalizedEmail, string password)
    {
        var configuredEmail = adminOptions.Value.Email.Trim().ToLowerInvariant();
        if (!string.Equals(normalizedEmail, configuredEmail, StringComparison.Ordinal))
            return false;

        var providedBytes = Encoding.UTF8.GetBytes(password);
        var expectedBytes = Encoding.UTF8.GetBytes(adminOptions.Value.Password);
        return CryptographicOperations.FixedTimeEquals(providedBytes, expectedBytes);
    }
}
