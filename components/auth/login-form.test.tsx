import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const login = vi.hoisted(() => vi.fn());

vi.mock("@/lib/actions/auth", () => ({
  login,
}));

import { LoginForm } from "@/components/auth/login-form";
import { hrError } from "@/lib/hr/errors";

describe("LoginForm", () => {
  beforeEach(() => {
    login.mockReset();
  });

  it("shows one credentials error for a rejected sign-in", async () => {
    const user = userEvent.setup();
    login.mockResolvedValue({
      ok: false,
      error: hrError.INVALID_CREDENTIALS,
    });
    render(<LoginForm nextPath="/" />);

    await user.type(
      screen.getByLabelText("Email"),
      "kira.sokolova@northwind.example",
    );
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Incorrect email or password.",
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(login).toHaveBeenCalledOnce();
  });

  it("shows field errors and does not submit an empty form", async () => {
    const user = userEvent.setup();
    render(<LoginForm nextPath="/" />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter an email.")).toBeTruthy();
    expect(screen.getByText("Enter a password.")).toBeTruthy();
    expect(login).not.toHaveBeenCalled();
  });
});
