import ErrorState from "./ErrorState";
import { PAGE_SIZE } from "../constants/appConstants";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import Loader from "./Loader";
import EmptyState from "./EmptyState";
import useMediaQuery from "../hooks/useMediaQuery";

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
  error?: string;
  onRetry?: () => void;
  sortKey?: string;
  sortDirection?: "asc" | "desc";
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
  error,
  onRetry,
  sortKey,
  sortDirection,
  total,
  page = 1,
  pageSize = PAGE_SIZE,
  onPageChange,
  search = "",
  onSearch,
  actions,
  selectable = false,
  onSort,
}: Props<T>) {
  const { t } = useTranslation();
  const compact = useMediaQuery("(max-width: 700px)");
  const [sort, setSort] = useState(-1);
  const [ascending, setAscending] = useState(true);

  const [selected, setSelected] = useState<(string | number)[]>([]);

  const sortedRows = [...rows];

  const sortValue = columns[sort]?.sortValue;
  const sortableColumns = columns.map((column, index) => ({ column, index }))
    .filter(({ column }) => onSort ? column.sortKey : column.sortValue);
  const selectedSort = onSort && sortKey ? columns.findIndex((column) => column.sortKey === sortKey) : sort;
  const selectedDirection = onSort && sortKey ? sortDirection ?? "asc" : ascending ? "asc" : "desc";

  function applySort(index: number, direction: "asc" | "desc") {
    setSort(index);
    setAscending(direction === "asc");
    const key = columns[index]?.sortKey;
    if (key && onSort) onSort(key, direction);
  }

  function selection(row: T) {
    const key = rowKey(row);
    return (
      <input
        type="checkbox"
        aria-label={t("Select record {{id}}", { id: key })}
        checked={selected.includes(key)}
        onChange={(event) => {
          const checked = event.target.checked;
          setSelected((old) => checked ? [...old, key] : old.filter((item) => item !== key));
        }}
      />
    );
  }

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
        <div className="table-toolbar responsive-toolbar">
          {onSearch && (
            <input
              type="search"
              aria-label={t("Search table records")}
              placeholder={t(searchPlaceholder)}
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          )}
          {toolbar}
        </div>
      )}

      {compact && sortableColumns.length > 0 && (
        <label className="table-mobile-sort">
          {t("Sort by")}
          <select
            value={sortableColumns.some(({ index }) => index === selectedSort) ? `${selectedSort}:${selectedDirection}` : ""}
            onChange={(event) => {
              const [index, direction] = event.target.value.split(":");
              applySort(Number(index), direction === "desc" ? "desc" : "asc");
            }}
          >
            <option value="" disabled>{t("Choose a sort order")}</option>
            {sortableColumns.map(({ column, index }) => [
              <option key={`${index}:asc`} value={`${index}:asc`}>{t(column.header)} {t("(ascending)")}</option>,
              <option key={`${index}:desc`} value={`${index}:desc`}>{t(column.header)} {t("(descending)")}</option>,
            ])}
          </select>
        </label>
      )}

      {/* Loading applies only to table content */}

      <div aria-busy={loading}>
        {error && rows.length > 0 && <ErrorState message={error} onRetry={onRetry} stale />}
        {loading && rows.length === 0 ? (
          <Loader />
        ) : error && rows.length === 0 ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : rows.length === 0 ? (
          <EmptyState />
        ) : compact ? (
          <ul className="table-mobile-records" role="list">
            {sortedRows.map((row) => (
              <li key={rowKey(row)}>
                <dl>
                  {columns.map((column, index) => (
                    <div key={column.header} className={index === 0 ? "table-mobile-primary" : undefined}>
                      <dt>{t(column.header)}</dt>
                      <dd>{column.render(row)}</dd>
                    </div>
                  ))}
                </dl>
                {(selectable || actions) && (
                  <div className="table-mobile-actions">
                    {selectable && <label>{selection(row)} {t("Select")}</label>}
                    {actions?.(row)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="table-scroll" role="region" aria-label={t(title ?? "Scrollable data table")} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {selectable && <th scope="col">{t("Select")}</th>}

                  {columns.map((column, i) => {
                    const sortable = Boolean(onSort ? column.sortKey : column.sortValue);
                    const active = sortable && (onSort && sortKey ? column.sortKey === sortKey : sort === i);
                    const asc = onSort && sortDirection ? sortDirection === "asc" : ascending;

                    return (
                    <th key={column.header} scope="col"
                      aria-sort={active ? (asc ? "ascending" : "descending") : undefined}>
                      <button
                        type="button"
                        disabled={!sortable}
                        aria-label={sortable ? t("Sort by {{column}}", { column: t(column.header) }) : undefined}
                        onClick={() => {
                          const nextAscending = active ? !asc : true;

                          applySort(i, nextAscending ? "asc" : "desc");
                        }}
                      >
                        {t(column.header)}

                        {active ? (asc ? " ↑" : " ↓") : ""}
                      </button>
                    </th>
                    );
                  })}

                  {actions && <th scope="col">{t("Actions")}</th>}
                </tr>
              </thead>

              <tbody>
                {sortedRows.map((row) => (
                  <tr key={rowKey(row)}>
                    {selectable && <td>{selection(row)}</td>}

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
      </div>

      {/* Pagination */}

      {onPageChange && (
        <div className="pagination">
          {rowCountLabel && (
            <span className="pagination-count">
              {rows.length > 0
                ? t("Showing {{first}}–{{last}} of {{total}} {{records}}", {
                  first: (page - 1) * pageSize + 1,
                  last: (page - 1) * pageSize + rows.length,
                  total: total ?? rows.length,
                  records: t(rowCountLabel),
                })
                : t("{{count}} {{records}}", { count: 0, records: t(rowCountLabel) })}
            </span>
          )}
          <button
            type="button"
            aria-label={t("Previous page")}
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
            aria-label={t("Next page")}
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
