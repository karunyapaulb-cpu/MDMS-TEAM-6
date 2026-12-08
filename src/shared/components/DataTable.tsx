import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import Loader from "./Loader";
import EmptyState from "./EmptyState";

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  sortKey?: string;
}

interface Props<T> {
  title?: string;
  toolbar?: ReactNode;
  searchPlaceholder?: string;
  rowCountLabel?: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  total?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  search?: string;
  onSearch?: (value: string) => void;
  actions?: (row: T) => ReactNode;
  selectable?: boolean;
  onSort?: (key: string, direction: "asc" | "desc") => void;
}

export default function DataTable<T>({
  title,
  toolbar,
  searchPlaceholder = "Search...",
  rowCountLabel,
  rows,
  columns,
  rowKey,
  loading = false,
  total,
  page = 1,
  pageSize = 10,
  onPageChange,
  search = "",
  onSearch,
  actions,
  selectable = false,
  onSort,
}: Props<T>) {
  const { t } = useTranslation();
  const [sort, setSort] = useState(-1);
  const [ascending, setAscending] = useState(true);

  const [selected, setSelected] = useState<(string | number)[]>([]);

  const sortedRows = [...rows];

  const sortValue = columns[sort]?.sortValue;

  // Client-side sorting
  if (sortValue && !onSort) {
    sortedRows.sort((a, b) => {
      const x = sortValue(a);
      const y = sortValue(b);

      const result =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y));

      return ascending ? result : -result;
    });
  }

  return (
    <div className="table-card">
      {title && <h3 className="table-title">{t(title)}</h3>}
      {/* Search input always remains mounted */}

      {(onSearch || toolbar) && (
        <div className="table-toolbar">
          {onSearch && (
            <input
              type="search"
              aria-label={t(searchPlaceholder)}
              placeholder={t(searchPlaceholder)}
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          )}
          {toolbar}
        </div>
      )}

      {/* Loading applies only to table content */}

      {loading && rows.length === 0 ? (
        <Loader />
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="table-scroll" role="region" aria-label={title ?? "Table results"} tabIndex={0}>
          <table>
            <thead>
              <tr>
                {selectable && <th>Select</th>}

                {columns.map((column, i) => (
                  <th key={column.header}>
                    <button
                      type="button"
                      disabled={onSort ? !column.sortKey : !column.sortValue}
                      onClick={() => {
                        const nextAscending = sort === i ? !ascending : true;

                        setSort(i);
                        setAscending(nextAscending);

                        // Server-side sorting
                        if (onSort && column.sortKey) {
                          onSort(
                            column.sortKey,
                            nextAscending ? "asc" : "desc",
                          );
                        }
                      }}
                    >
                      {t(column.header)}

                      {sort === i ? (ascending ? " ↑" : " ↓") : ""}
                    </button>
                  </th>
                ))}

                {actions && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {sortedRows.map((row) => (
                <tr key={rowKey(row)}>
                  {selectable && (
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.includes(rowKey(row))}
                        onChange={(e) => {
                          const key = rowKey(row);
                          const checked = e.target.checked;

                          setSelected((old) =>
                            checked
                              ? [...old, key]
                              : old.filter((x) => x !== key),
                          );
                        }}
                      />
                    </td>
                  )}

                  {columns.map((column) => (
                    <td key={column.header}>{column.render(row)}</td>
                  ))}

                  {actions && <td>{actions(row)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}

      {onPageChange && (
        <div className="pagination">
          {rowCountLabel && (
            <span className="pagination-count">
              {rows.length > 0
                ? `Showing ${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + rows.length} of ${total ?? rows.length} ${rowCountLabel}`
                : `0 ${rowCountLabel}`}
            </span>
          )}
          <button
            type="button"
            disabled={loading || page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {t("Previous")}
          </button>

          <span>
            {t("Page {{page}} of {{total}}", {
              page,
              total: Math.max(1, Math.ceil((total ?? rows.length) / pageSize)),
            })}
          </span>

          <button
            type="button"
            disabled={loading || page * pageSize >= (total ?? rows.length)}
            onClick={() => onPageChange(page + 1)}
          >
            {t("Next")}
          </button>
        </div>
      )}
    </div>
  );
}
