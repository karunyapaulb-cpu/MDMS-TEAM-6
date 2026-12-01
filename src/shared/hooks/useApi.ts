import {
  useCallback,
  useEffect,
  useState,
} from "react";

interface ApiState<T> {
  request: () => Promise<{ data: T }>;
  version: number;
  data: T | null;
  error: string;
}

export default function useApi<T>(
  request: () => Promise<{ data: T }>
) {
  const [version, setVersion] = useState(0);

  const [result, setResult] =
    useState<ApiState<T> | null>(null);

  const loading =
    result === null ||
    result.request !== request ||
    result.version !== version;

  const data = result?.data ?? null;
  const error = loading ? "" : result?.error ?? "";

  const refetch = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await request();

        if (active) {
          setResult({
            request,
            version,
            data: response.data,
            error: "",
          });
        }
      } catch (err) {
        console.error(err);

        if (active) {
          setResult({
            request,
            version,
            data: null,
            error: "Unable to load data. Check the API.",
          });
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [request, version]);

  return {
    data,
    loading,
    error,
    refetch,
  };
}