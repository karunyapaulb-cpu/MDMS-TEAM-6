import { useEffect, useState } from "react";

interface ApiState<T> {
  request: () => Promise<{ data: T }>;
  data: T | null;
  error: string;
}

export default function useApi<T>(request: () => Promise<{ data: T }>) {
  const [result, setResult] = useState<ApiState<T> | null>(null);

  const loading = result?.request !== request;
  const data = loading ? null : result.data;
  const error = loading ? "" : result.error;

  useEffect(() => {
    let active = true;

    request()
      .then((response) => {
        if (active) {
          setResult({
            request,
            data: response.data,
            error: "",
          });
        }
      })
      .catch(() => {
        if (active) {
          setResult({
            request,
            data: null,
            error: "Unable to load data. Check the API.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [request]);

  return { data, loading, error };
}
