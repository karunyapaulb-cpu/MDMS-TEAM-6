import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import RoleGuard from
  "../features/auth/components/RoleGuard";

import type { Role } from
  "../features/auth/types/auth";

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

vi.mock(
  "../features/auth/hooks/useAuth",
  () => ({
    default: mockUseAuth,
  })
);

function renderRoleGuard(roles: Role[]) {
  return render(
    <MemoryRouter initialEntries={["/protected"]}>
      <Routes>

        <Route
          element={<RoleGuard roles={roles} />}
        >
          <Route
            path="/protected"
            element={<div>Protected Dashboard</div>}
          />
        </Route>

        <Route
          path="/login"
          element={<div>Login Page</div>}
        />

        <Route
          path="/access-denied"
          element={<div>Access Denied</div>}
        />

      </Routes>
    </MemoryRouter>
  );
}

describe("RoleGuard", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  // TEST 1: Enterprise access

  it("allows Enterprise users", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        role: "Enterprise",
      },
      loading: false,
    });

    renderRoleGuard(["Enterprise"]);

    expect(
      screen.getByText("Protected Dashboard")
    ).toBeInTheDocument();
  });

  // TEST 2: Zone Admin access

  it("allows ZoneAdmin users", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 2,
        role: "ZoneAdmin",
      },
      loading: false,
    });

    renderRoleGuard(["ZoneAdmin"]);

    expect(
      screen.getByText("Protected Dashboard")
    ).toBeInTheDocument();
  });

  // TEST 3: Consumer access

  it("allows Consumer users", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 3,
        role: "Consumer",
      },
      loading: false,
    });

    renderRoleGuard(["Consumer"]);

    expect(
      screen.getByText("Protected Dashboard")
    ).toBeInTheDocument();
  });

  // TEST 4: Incorrect role

  it("redirects unauthorized users", () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 3,
        role: "Consumer",
      },
      loading: false,
    });

    renderRoleGuard(["Enterprise"]);

    expect(
      screen.getByText("Access Denied")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Protected Dashboard")
    ).not.toBeInTheDocument();
  });

  // TEST 5: Not logged in

  it("redirects unauthenticated users to login", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    renderRoleGuard(["Enterprise"]);

    expect(
      screen.getByText("Login Page")
    ).toBeInTheDocument();
  });

  // TEST 6: Loading session

  it("shows loading while checking the session", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    renderRoleGuard(["Enterprise"]);

    expect(
      screen.getByText("Loading session...")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Protected Dashboard")
    ).not.toBeInTheDocument();
  });
});