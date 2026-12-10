import apiError from "../utils/apiError";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

interface ApiResponse<T> {
  data: T;
}

interface ApiState<T> {
  data: T | null;
  error: string;
  request: () => Promise<ApiResponse<T>>;
  version: number;
}

export default function useApi<T>(
  request: () => Promise<ApiResponse<T>>,
) {
  const [version, setVersion] =
    useState(0);

  const [result, setResult] =
    useState<ApiState<T> | null>(null);

  const refetch = useCallback(() => {
    setVersion((previous) => previous + 1);
  }, []);

  useEffect(() => {
    let active = true;

    request()
      .then(({ data }) => {
        if (!active) return;

        setResult({
          data,
          error: "",
          request,
          version,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;

        const message = apiError(err, "Unable to load data.");

        setResult((previous) => ({
          data:
            previous?.request === request
              ? previous.data
              : null,
          error: message,
          request,
          version,
        }));
      });

    return () => {
      active = false;
    };
  }, [request, version]);

  const sameRequest =
    result?.request === request;

  const refreshing =
    !sameRequest ||
    result?.version !== version;

  const data =
    sameRequest
      ? result?.data ?? null
      : null;

  const loading =
    refreshing && data === null;

  const error =
    sameRequest && !refreshing
      ? result?.error ?? ""
      : "";

  return {
    data,
    loading,
    refreshing,
    error,
    refetch,
  };
}
