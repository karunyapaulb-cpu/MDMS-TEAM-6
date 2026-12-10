using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MDMS.API.Middleware;

public class GlobalExceptionHandler(
    ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (exception is OperationCanceledException
            && httpContext.RequestAborted
                .IsCancellationRequested)
        {
            return false;
        }

        var statusCode = exception switch
        {
            ArgumentException =>
                StatusCodes.Status400BadRequest,

            KeyNotFoundException =>
                StatusCodes.Status404NotFound,

            DbUpdateConcurrencyException =>
                StatusCodes.Status409Conflict,

            _ =>
                StatusCodes.Status500InternalServerError
        };

        var message = statusCode switch
        {
            400 => "The request contains invalid information.",

            404 => "The requested record was not found.",

            409 => "The record has changed. Refresh and try again.",

            _ => "An unexpected server error occurred."
        };

        if (statusCode >= 500)
        {
            logger.LogError(
                exception,
                "Unhandled request error. Trace ID: {TraceId}",
                httpContext.TraceIdentifier);
        }
        else
        {
            logger.LogWarning(
                "Request failed with status {StatusCode}. Trace ID: {TraceId}",
                statusCode,
                httpContext.TraceIdentifier);
        }

        httpContext.Response.StatusCode =
            statusCode;

        var problem = new ProblemDetails
        {
            Status = statusCode,

            Title = message,

            Detail = message
        };

        problem.Extensions["message"] =
            message;

        problem.Extensions["traceId"] =
            httpContext.TraceIdentifier;

        await httpContext.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json",
            cancellationToken);

        return true;
    }
}
