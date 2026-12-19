using Postly.Api.Features.Profiles.Contracts;
using Postly.Api.Features.Shared.Errors;
using Postly.Api.Persistence;
using Postly.Api.Security;

namespace Postly.Api.Features.Profiles.Application;

public class UpdateProfileHandler(
    AppDbContext db,
    ICurrentViewerAccessor viewer,
    GetProfileHandler profiles,
    ProfileAvatarProcessor processor,
    IHttpContextAccessor http)
{
    public async Task<IResult> HandleAsync(UpdateProfileRequest request)
    {
        using var stream = request.Avatar is null ? null : new MemoryStream(request.Avatar, writable: false);
        return await SaveAsync(request, stream);
    }

    // Keep multipart uploads working for existing clients.
    public async Task<IResult> HandleAvatarAsync(IFormFile? avatar)
    {
        await using var stream = avatar?.OpenReadStream();
        return await SaveAsync(null, stream);
    }

    private async Task<IResult> SaveAsync(UpdateProfileRequest? request, Stream? avatar)
    {
        var context = http.HttpContext!;
        var userId = viewer.GetCurrentUserId();
        if (userId == null)
        {
            return Results.Problem(ProblemDetailsFactory.CreateUnauthorizedProblem(context.TraceIdentifier));
        }

        Dictionary<string, string[]> errors = request == null ? [] : Validate(request);
        if (request == null && avatar == null)
        {
            errors["avatar"] = ["Avatar upload is required."];
        }

        if (errors.Count > 0)
        {
            return Results.Problem(ProblemDetailsFactory.CreateValidationProblem(errors, context.TraceIdentifier));
        }

        var user = await db.UserAccounts.FindAsync(userId.Value);
        if (user == null)
        {
            return Results.Problem(ProblemDetailsFactory.CreateUnauthorizedProblem(context.TraceIdentifier));
        }

        if (avatar != null)
        {
            var result = await processor.ProcessAsync(avatar, context.RequestAborted);
            if (result.AvatarBytes == null)
            {
                errors["avatar"] = [result.ErrorMessage ?? "Avatar upload could not be processed."];
                return Results.Problem(ProblemDetailsFactory.CreateValidationProblem(errors, context.TraceIdentifier));
            }

            user.AvatarBytes = result.AvatarBytes;
            user.AvatarContentType = ProfileIdentityProjection.AvatarContentType;
            user.AvatarUpdatedAtUtc = DateTimeOffset.UtcNow;
        }

        if (request != null)
        {
            user.DisplayName = request.DisplayName.Trim();
            user.Bio = NormalizeBio(request.Bio);
        }

        await db.SaveChangesAsync(context.RequestAborted);
        return await profiles.HandleSelfAsync(null);
    }

    public static Dictionary<string, string[]> Validate(UpdateProfileRequest request)
    {
        Dictionary<string, string[]> errors = [];

        var trimmedDisplayName = request.DisplayName?.Trim() ?? string.Empty;
        if (trimmedDisplayName.Length is < 1 or > 50)
        {
            errors["displayName"] = ["Display name must be between 1 and 50 characters after trimming."];
        }

        var normalizedBio = NormalizeBio(request.Bio);
        if (normalizedBio != null && normalizedBio.Length > 160)
        {
            errors["bio"] = ["Bio must be 160 characters or fewer."];
        }

        return errors;
    }

    private static string? NormalizeBio(string? bio)
    {
        if (bio == null)
        {
            return null;
        }

        var trimmedBio = bio.Trim();
        return trimmedBio.Length == 0 ? null : trimmedBio;
    }
}
