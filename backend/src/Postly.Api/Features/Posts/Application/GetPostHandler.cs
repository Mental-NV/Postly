using Microsoft.EntityFrameworkCore;
using Postly.Api.Features.Posts.Contracts;
using Postly.Api.Features.Shared.Errors;
using Postly.Api.Features.Shared.Pagination;
using Postly.Api.Features.Timeline.Contracts;
using Postly.Api.Persistence;
using Postly.Api.Security;

namespace Postly.Api.Features.Posts.Application;

public class GetPostHandler(
    AppDbContext db,
    ICurrentViewerAccessor viewer,
    IHttpContextAccessor http)
{
    private const int PageSize = 20;

    public Task<IResult> HandleAsync(long postId, string? cursor) =>
        ReadAsync(postId, cursor, repliesOnly: false);

    public Task<IResult> GetRepliesAsync(long postId, string? cursor) =>
        ReadAsync(postId, cursor, repliesOnly: true);

    private async Task<IResult> ReadAsync(long postId, string? cursor, bool repliesOnly)
    {
        var traceId = http.HttpContext!.TraceIdentifier;
        if (!OpaqueCursor.TryParse(cursor, out var parsedCursor))
        {
            return Results.Problem(ProblemDetailsFactory.CreateValidationProblem(
                new Dictionary<string, string[]> { ["cursor"] = ["Cursor must be a valid continuation token."] },
                traceId));
        }

        var userId = viewer.GetCurrentUserId();
        var replies = await db.Posts.AsNoTracking()
            .Include(post => post.Author)
            .Where(post => post.ReplyToPostId == postId)
            .ToListAsync();

        // A deleted top-level post can still have a conversation at its original URL.
        var target = repliesOnly ? null : await db.Posts.AsNoTracking()
            .Include(post => post.Author)
            .FirstOrDefaultAsync(post => post.Id == postId);

        if (replies.Count == 0 && target == null &&
            (!repliesOnly || !await db.Posts.AnyAsync(post => post.Id == postId)))
        {
            return Results.Problem(ProblemDetailsFactory.CreateNotFoundProblem("Post not found", traceId));
        }

        var page = OpaqueCursorPagination.Paginate(
            replies, parsedCursor, PageSize, reply => reply.CreatedAtUtc, reply => reply.Id);
        var summaries = await PostSummaryFactory.CreateManyAsync(db, page.Items, userId);

        if (repliesOnly)
        {
            return Results.Ok(new ReplyPageResponse(summaries, page.NextCursor));
        }

        PostSummary? summary = null;
        if (target is { DeletedAtUtc: null })
        {
            var likes = db.Likes.Where(like => like.PostId == postId);
            var count = await likes.CountAsync();
            var liked = userId != null && await likes.AnyAsync(like => like.UserAccountId == userId.Value);
            summary = PostSummaryFactory.Create(target, userId, count, liked);
        }

        return Results.Ok(new ConversationResponse(
            new ConversationTarget(summary == null ? "unavailable" : "available", summary),
            summaries, page.NextCursor));
    }
}
