import axios from "axios";

export default function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data === "string") {
      return data;
    }

    if (data?.message) {
      return data.message;
    }

    if (data?.errors) {
      return Object.values(data.errors)
        .flat()
        .join(" ");
    }

    if (error.response?.status === 403) {
      return "You do not have permission.";
    }
  }

  return "Something went wrong. Please try again.";
}