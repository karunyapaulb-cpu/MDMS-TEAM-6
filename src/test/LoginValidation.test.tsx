import type { ReactNode } from "react";

import { describe, it, expect, vi, beforeEach } from "vitest";

import { render, screen, waitFor } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter, Routes, Route } from "react-router-dom";

import Login from "../features/auth/pages/Login";

const { mockLogin } = vi.hoisted(() => ({
  mockLogin: vi.fn(),
}));

vi.mock("../features/auth/hooks/useAuth", () => ({
  default: () => ({
    login: mockLogin,
  }),
}));

vi.mock("../features/auth/components/PortalLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/enterprise/dashboard"
          element={<div>Enterprise Dashboard</div>}
        />

        <Route path="/zone/dashboard" element={<div>Zone Dashboard</div>} />

        <Route path="/user/dashboard" element={<div>Consumer Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Login form validation", () => {
  beforeEach(() => {
    mockLogin.mockReset();
  });

  // TEST 1: Empty email and password

  it("rejects empty email and password", async () => {
    const user = userEvent.setup();

    renderLogin();

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(await screen.findByText("Email is required")).toBeInTheDocument();

    expect(await screen.findByText("Password is required")).toBeInTheDocument();

    expect(mockLogin).not.toHaveBeenCalled();
  });

  // TEST 2: Invalid email

  it("rejects an invalid email address", async () => {
    const user = userEvent.setup();

    renderLogin();

    await user.type(
      screen.getByLabelText("Email", {
        exact: true,
      }),
      "invalid@email",
    );

    await user.type(
      screen.getByLabelText("Password", {
        exact: true,
      }),
      "TestPassword123!",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(await screen.findByText("Enter a valid email")).toBeInTheDocument();

    expect(mockLogin).not.toHaveBeenCalled();
  });

  // TEST 3: Empty password

  it("rejects an empty password", async () => {
    const user = userEvent.setup();

    renderLogin();

    await user.type(
      screen.getByLabelText("Email", {
        exact: true,
      }),
      "enterprise@mdms.example",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(await screen.findByText("Password is required")).toBeInTheDocument();

    expect(mockLogin).not.toHaveBeenCalled();
  });

  // TEST 4: Successful login

  it("submits valid credentials and redirects", async () => {
    const user = userEvent.setup();

    mockLogin.mockResolvedValue({
      id: 1,
      role: "Enterprise",
    });

    renderLogin();

    await user.type(
      screen.getByLabelText("Email", {
        exact: true,
      }),
      "enterprise@mdms.example",
    );

    await user.type(
      screen.getByLabelText("Password", {
        exact: true,
      }),
      "TestPassword123!",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith(
        "enterprise@mdms.example",
        "TestPassword123!",
        false,
      );
    });

    expect(await screen.findByText("Enterprise Dashboard")).toBeInTheDocument();
  });

  // TEST 5: Remember me

  it("passes remember-me selection to login", async () => {
    const user = userEvent.setup();

    mockLogin.mockResolvedValue({
      id: 3,
      role: "Consumer",
    });

    renderLogin();

    await user.type(
      screen.getByLabelText("Email", {
        exact: true,
      }),
      "customer@mdms.example",
    );

    await user.type(
      screen.getByLabelText("Password", {
        exact: true,
      }),
      "TestPassword123!",
    );

    await user.click(
      screen.getByRole("checkbox", {
        name: "Keep me signed in",
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith(
        "customer@mdms.example",
        "TestPassword123!",
        true,
      );
    });

    expect(await screen.findByText("Consumer Dashboard")).toBeInTheDocument();
  });

  // TEST 6: Failed login

  it("displays an error when login fails", async () => {
    const user = userEvent.setup();

    mockLogin.mockRejectedValue(new Error("Invalid credentials"));

    renderLogin();

    await user.type(
      screen.getByLabelText("Email", {
        exact: true,
      }),
      "enterprise@mdms.example",
    );

    await user.type(
      screen.getByLabelText("Password", {
        exact: true,
      }),
      "WrongPassword",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(await screen.findByText("Unable to login.")).toBeInTheDocument();

    expect(screen.queryByText("Enterprise Dashboard")).not.toBeInTheDocument();
  });
});
