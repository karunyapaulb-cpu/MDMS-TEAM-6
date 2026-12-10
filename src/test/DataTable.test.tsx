import { describe, it, expect, vi } from "vitest";

import { render, screen, within } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import DataTable from "../shared/components/DataTable";
import useMediaQuery from "../shared/hooks/useMediaQuery";

import type { Column } from "../shared/components/DataTable";

vi.mock("../shared/hooks/useMediaQuery", () => ({ default: vi.fn(() => false) }));

interface MeterRow {
  id: number;
  meterNumber: string;
  consumption: number;
}

const rows: MeterRow[] = [
  {
    id: 1,
    meterNumber: "MTR-001",
    consumption: 300,
  },
  {
    id: 2,
    meterNumber: "MTR-002",
    consumption: 100,
  },
  {
    id: 3,
    meterNumber: "MTR-003",
    consumption: 200,
  },
];

const columns: Column<MeterRow>[] = [
  {
    header: "Meter Number",

    render: (row) => row.meterNumber,

    sortValue: (row) => row.meterNumber,

    sortKey: "meterNumber",
  },
  {
    header: "Consumption",

    render: (row) => row.consumption,

    sortValue: (row) => row.consumption,

    sortKey: "consumption",
  },
];

const defaultProps = {
  rows,
  columns,
  rowKey: (row: MeterRow) => row.id,
};

function getDisplayedConsumption() {
  const table = screen.getByRole("table");

  const tableRows = within(table).getAllByRole("row").slice(1);

  return tableRows.map((row) => {
    const cells = within(row).getAllByRole("cell");

    return Number(cells[1].textContent);
  });
}

describe("DataTable", () => {
  it("shows labeled records and supports sorting in a narrow viewport", async () => {
    const mediaQuery = vi.mocked(useMediaQuery);
    mediaQuery.mockReturnValue(true);
    try {
      const user = userEvent.setup();
      render(<DataTable {...defaultProps} />);

      await user.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "1:asc");
      const [first] = screen.getAllByRole("listitem");
      expect(within(first).getByText("Meter Number")).toBeVisible();
      expect(within(first).getByText("MTR-002")).toBeVisible();
    } finally {
      mediaQuery.mockReturnValue(false);
    }
  });

  // TEST 1: Render records

  it("renders all supplied records", () => {
    render(<DataTable {...defaultProps} />);

    expect(screen.getByText("MTR-001")).toBeInTheDocument();

    expect(screen.getByText("MTR-002")).toBeInTheDocument();

    expect(screen.getByText("MTR-003")).toBeInTheDocument();
  });

  // TEST 2: Ascending client-side sorting

  it("sorts consumption in ascending order", async () => {
    const user = userEvent.setup();

    render(<DataTable {...defaultProps} />);

    await user.click(
      screen.getByRole("button", {
        name: "Sort by Consumption",
      }),
    );

    expect(getDisplayedConsumption()).toEqual([100, 200, 300]);
  });

  // TEST 3: Descending client-side sorting

  it("sorts consumption in descending order", async () => {
    const user = userEvent.setup();

    render(<DataTable {...defaultProps} />);

    const sortButton = screen.getByRole("button", {
      name: "Sort by Consumption",
    });

    await user.click(sortButton);

    await user.click(sortButton);

    expect(getDisplayedConsumption()).toEqual([300, 200, 100]);
  });

  // TEST 4: Server-side sorting

  it("calls onSort with the correct key and direction", async () => {
    const user = userEvent.setup();

    const onSort = vi.fn();

    render(<DataTable {...defaultProps} onSort={onSort} />);

    const sortButton = screen.getByRole("button", {
      name: "Sort by Consumption",
    });

    await user.click(sortButton);

    expect(onSort).toHaveBeenCalledWith("consumption", "asc");

    await user.click(sortButton);

    expect(onSort).toHaveBeenLastCalledWith("consumption", "desc");
  });

  // TEST 5: Next page

  it("calls onPageChange when Next is clicked", async () => {
    const user = userEvent.setup();

    const onPageChange = vi.fn();

    render(
      <DataTable
        {...defaultProps}
        page={1}
        pageSize={3}
        total={9}
        onPageChange={onPageChange}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Next page",
      }),
    );

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  // TEST 6: Previous page

  it("calls onPageChange when Previous is clicked", async () => {
    const user = userEvent.setup();

    const onPageChange = vi.fn();

    render(
      <DataTable
        {...defaultProps}
        page={2}
        pageSize={3}
        total={9}
        onPageChange={onPageChange}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Previous page",
      }),
    );

    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  // TEST 7: Pagination boundary

  it("disables Previous on the first page", () => {
    render(
      <DataTable
        {...defaultProps}
        page={1}
        pageSize={3}
        total={9}
        onPageChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "Previous page",
      }),
    ).toBeDisabled();
  });

  // TEST 8: Search callback

  it("calls onSearch when search input changes", async () => {
    const user = userEvent.setup();

    const onSearch = vi.fn();

    render(<DataTable {...defaultProps} search="" onSearch={onSearch} />);

    await user.type(
      screen.getByRole("searchbox", {
        name: "Search table records",
      }),
      "M",
    );

    expect(onSearch).toHaveBeenCalledWith("M");
  });

  // TEST 9: Row selection

  it("allows a row to be selected and deselected", async () => {
    const user = userEvent.setup();

    render(<DataTable {...defaultProps} selectable />);

    const checkbox = screen.getByRole("checkbox", {
      name: "Select record 1",
    });

    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);

    expect(checkbox).toBeChecked();

    await user.click(checkbox);

    expect(checkbox).not.toBeChecked();
  });
});
