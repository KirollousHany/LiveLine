namespace LiveLine.Application.Interfaces.Infrastructure;

public interface IAdminCredentialValidator
{
    bool IsValidAdmin(string normalizedEmail, string password);
}
