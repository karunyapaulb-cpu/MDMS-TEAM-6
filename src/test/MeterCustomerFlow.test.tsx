import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import Meters from "../features/zone/pages/Meters";
import Users from "../features/zone/pages/Users";
import { createMeter } from "../services/mdmsService";

const { customers } = vi.hoisted(() => ({
  customers: [] as { id: number; name: string; status: string }[],
}));

vi.mock("../features/auth/hooks/useAuth", () => ({
  default: () => ({ user: { zoneId: 1 } }),
}));
vi.mock("../shared/hooks/useMediaQuery", () => ({ default: () => false }));
vi.mock("../services/tableService", () => ({
  getPagedUsers: async () => ({ data: { items: [], total: 0, page: 1 } }),
}));
vi.mock("../services/mdmsService", async (importOriginal) => ({
  ...await importOriginal<typeof import("../services/mdmsService")>(),
  getMeters: async () => ({ data: { items: [], total: 0, page: 1 } }),
  getUsers: async () => ({ data: [...customers] }),
  createCustomer: async ({ name }: { name: string }) => {
    const customer = { id: 42, name, status: "Active" };
    customers.push(customer);
    return { data: customer };
  },
  createMeter: vi.fn().mockResolvedValue({ data: {} }),
}));

it("returns to the meter draft with the newly created customer selected", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/zone/meters?add=true"]}>
      <Routes>
        <Route path="/zone/meters" element={<Meters />} />
        <Route path="/zone/users" element={<Users />} />
      </Routes>
    </MemoryRouter>,
  );

  const meterDialog = within(screen.getByRole("dialog", { name: "Add Meter" }));
  await user.type(meterDialog.getByLabelText("Meter Number"), "MTR-NEW");
  await user.type(meterDialog.getByLabelText("Address"), "12 Main Road");
  await user.click(meterDialog.getByRole("link", { name: "Add Customer" }));

  const customerDialog = within(await screen.findByRole("dialog", { name: "Add Customer" }));
  await user.type(customerDialog.getByLabelText("Name"), "New Customer");
  await user.type(customerDialog.getByLabelText("Email"), "new@example.com");
  await user.type(customerDialog.getByLabelText("Phone"), "9876543210");
  await user.click(customerDialog.getByRole("button", { name: "Save" }));

  const resumed = within(await screen.findByRole("dialog", { name: "Add Meter" }));
  expect(resumed.getByLabelText("Meter Number")).toHaveValue("MTR-NEW");
  expect(resumed.getByLabelText("Address")).toHaveValue("12 Main Road");
  await waitFor(() => expect(resumed.getByLabelText("Customer")).toHaveDisplayValue("New Customer"));
  await user.click(resumed.getByRole("button", { name: "Save Meter" }));
  expect(createMeter).toHaveBeenCalledWith(expect.objectContaining({ userId: 42, meterNumber: "MTR-NEW" }));
});
