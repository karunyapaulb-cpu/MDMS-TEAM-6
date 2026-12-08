using Microsoft.EntityFrameworkCore;
using MDMS.API.DTOs;

namespace MDMS.API.Services;

public static class QueryExtensions
{
    public static async Task<PagedResult<T>>
        ToPagedResultAsync<T>(
            this IQueryable<T> query,
            int page = 1,
            int pageSize = 10)
    {
        page = Math.Max(page, 1);

        pageSize = Math.Clamp(
            pageSize, 1, 100);

        var total = await query.CountAsync();

        var maxPage = Math.Max(
            1,
            (int)Math.Ceiling(
                total / (double)pageSize));

        page = Math.Min(page, maxPage);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<T>(
            items,
            total,
            page,
            pageSize);
    }
}