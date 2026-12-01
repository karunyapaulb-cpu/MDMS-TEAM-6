import { useState } from "react";

import { Link, useNavigate, useLocation } from "react-router-dom";

import { useForm } from "react-hook-form";
import axios from "axios";

import useAuth from "../hooks/useAuth";

interface LoginForm {
  email: string;
  password: string;
  remember: boolean;
}

export default function Login() {
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    defaultValues: {
      email: "",
      password: "",
      remember: false,
    },
  });

  async function onSubmit(data: LoginForm) {
    setError("");

    try {
      const user = await login(data.email, data.password, data.remember);

      const dashboard =
        user.role === "Enterprise"
          ? "/enterprise/dashboard"
          : user.role === "ZoneAdmin"
            ? "/zone/dashboard"
            : "/user/dashboard";

      const prefix =
        user.role === "Enterprise"
          ? "/enterprise/"
          : user.role === "ZoneAdmin"
            ? "/zone/"
            : "/user/";

      const from = location.state?.from?.pathname;

      navigate(
        typeof from === "string" && from.startsWith(prefix) ? from : dashboard,
        { replace: true },
      );
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Unable to login."
          : "Unable to login.",
      );
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>MDMS</h1>

        <p>Meter Data Management System</p>

        <h2>Login</h2>

        <form onSubmit={handleSubmit(onSubmit)}>
          <label>Email</label>

          <input
            type="email"
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email",
              },
            })}
          />

          {errors.email && <p className="error">{errors.email.message}</p>}

          <label>Password</label>

          <input
            type={showPassword ? "text" : "password"}
            {...register("password", {
              required: "Password is required",
            })}
          />

          <button type="button" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? "Hide" : "Show"}
          </button>

          {errors.password && (
            <p className="error">{errors.password.message}</p>
          )}

          <label>
            <input type="checkbox" {...register("remember")} />
            Remember me
          </label>

          <Link to="/forgot-password">Forgot password?</Link>

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
