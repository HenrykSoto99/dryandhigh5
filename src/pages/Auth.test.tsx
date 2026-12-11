import { fireEvent, render, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  profile: vi.fn().mockResolvedValue({ error: null }),
  password: vi.fn().mockResolvedValue({ error: null }),
  role: vi.fn().mockResolvedValue({ data: null, error: null }),
  listener: undefined as undefined | ((event: string, session: unknown) => void),
}));

vi.mock("react-router-dom", async (original) => ({
  ...await original<typeof import("react-router-dom")>(),
  useNavigate: () => mocks.navigate,
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/auth-profile", () => ({ ensureMemberProfile: mocks.profile }));
vi.mock("@/lib/lovable-oauth", () => ({ signInWithManagedGoogle: vi.fn() }));
vi.mock("@/integrations/supabase/safe-client", () => ({ supabase: {
  auth: {
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    onAuthStateChange: vi.fn((listener) => {
      mocks.listener = listener;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    }),
    signInWithPassword: mocks.password,
  },
  from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: mocks.role }) }) }) }),
} }));

import Auth from "./Auth";

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("sign-in regressions", () => {
  it("releases the auth callback before reading a profile and navigating", async () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    await waitFor(() => expect(mocks.listener).toBeDefined());
    mocks.listener?.("SIGNED_IN", { user: { id: "test-member" } });
    expect(mocks.profile).not.toHaveBeenCalled();
    await waitFor(() => expect(mocks.profile).toHaveBeenCalledWith({ id: "test-member" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith("/dashboard", { replace: true }));
  });

  it("submits existing passwords without imposing signup length rules", async () => {
    const { getByLabelText, getByRole } = render(<MemoryRouter><Auth /></MemoryRouter>);
    fireEvent.change(getByLabelText("Email"), { target: { value: "member@example.com" } });
    fireEvent.change(getByLabelText("Contraseña"), { target: { value: "abc123" } });
    fireEvent.click(getByRole("button", { name: "Iniciar Sesión" }));
    await waitFor(() => expect(mocks.password).toHaveBeenCalledWith({ email: "member@example.com", password: "abc123" }));
  });
});