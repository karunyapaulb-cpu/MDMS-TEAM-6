import axios from "axios";

export default function apiError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (["ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "")) {
        return "The request timed out. Please try again.";
      }

      return "Unable to connect to the server. Check your connection and try again.";
    }

    const status = error.response.status;

    const body = error.response.data;

    if (status === 400 || status === 422) {
      if (body?.errors) {
        const messages = Object.values(
          body.errors,
        )
          .flat()
          .filter(
            (value): value is string =>
              typeof value === "string",
          );

        if (messages.length > 0) {
          return messages.join(" ");
        }
      }

      return typeof body?.message === "string"
        ? body.message
        : typeof body === "string" && body.length < 300
          ? body
          : "Please check the information entered.";
    }

    if (status === 401) {
      return typeof body?.message === "string"
        ? body.message
        : "Authentication failed. Please sign in again.";
    }

    if (status === 403) {
      return "You do not have permission to perform this action.";
    }

    if (status === 404) {
      return "The requested record could not be found.";
    }

    if (status === 409) {
      return typeof body?.message === "string"
        ? body.message
        : "The record has changed. Refresh and try again.";
    }

    if (status === 429) {
      return "Too many requests. Please wait and try again.";
    }

    if (status >= 500) {
      return "The server encountered an error. Please try again later.";
    }

    if (typeof body?.message === "string") {
      return body.message;
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
