import { useSearchParams } from "react-router-dom";

export default function useTableParams(
  defaultSort = "id",
  defaultDirection: "asc" | "desc" = "asc"
) {
  const [params, setParams] =
    useSearchParams();

  const search = params.get("search") ?? "";

  const status = params.get("status") ?? "";

  const page = Math.max(
    1,
    Math.floor(Number(params.get("page")) || 1)
  );

  const sortBy =
    params.get("sortBy") ?? defaultSort;

  const sortDirection: "asc" | "desc" =
    params.get("sortDirection") === "desc"
      ? "desc"
      : params.get("sortDirection") === "asc"
        ? "asc"
        : defaultDirection;

  function update(
    values: Record<string, string>
  ) {
    setParams(
      (previous) => {
        const next =
          new URLSearchParams(previous);

        Object.entries(values).forEach(
          ([key, value]) => {
            if (value === "") {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
        );

        return next;
      },
      { replace: true }
    );
  }

  return {
    search,
    status,
    page,
    sortBy,
    sortDirection,

    getFilter: (key: string) =>
      params.get(key) ?? "",

    setFilter: (key: string, value: string) =>
      update({
        [key]: value,
        page: "1",
      }),

    setSearch: (value: string) =>
      update({
        search: value,
        page: "1",
      }),

    setStatus: (value: string) =>
      update({
        status: value,
        page: "1",
      }),

    setPage: (value: number) =>
      update({
        page: String(value),
      }),

    setSort: (
      key: string,
      direction: "asc" | "desc"
    ) =>
      update({
        sortBy: key,
        sortDirection: direction,
        page: "1",
      }),
  };
}