import { useTranslation } from "react-i18next";
import { useState } from "react";

import { Link, useNavigate, useLocation } from "react-router-dom";

import { useForm } from "react-hook-form";
import axios from "axios";
import { Activity, ArrowLeft, ChartNoAxesCombined, ShieldCheck } from "lucide-react";

import useAuth from "../hooks/useAuth";
import PortalLayout from "../components/PortalLayout";

interface LoginForm {
  email: string;
  password: string;
  remember: boolean;
}

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const portal = new URLSearchParams(location.search).get("portal");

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
    <PortalLayout
      intro={
        <>
          <h2>{t("Meter Data Management System")}</h2>
          <ul className="portal-features">
            <li><Activity size={16} aria-hidden="true" /> {t("Real-time fleet and communication health")}</li>
            <li><ShieldCheck size={16} aria-hidden="true" /> {t("Automated validation, estimation and audit trail")}</li>
            <li><ChartNoAxesCombined size={16} aria-hidden="true" /> {t("Reports and exports for billing and planning")}</li>
          </ul>
        </>
      }
    >
      <Link className="portal-back" to="/"><ArrowLeft size={16} aria-hidden="true" /> {t("Back to home")}</Link>
      <div className="portal-content">
        <h1>{t("Sign in")}</h1>
        {portal === "customer" && <p>{t("Customer portal")}</p>}
        {portal === "admin" && <p>{t("Admin portal")}</p>}

        <form className="portal-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="portal-field">
            <label htmlFor="login-email">{t("Email")}</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              placeholder="name@utility.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email",
                },
              })}
            />
            {errors.email?.message && <p id="login-email-error" className="portal-error" role="alert">{t(errors.email.message)}</p>}
          </div>

          <div className="portal-field">
            <label htmlFor="login-password">{t("Password")}</label>
            <div className="portal-password">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder={t("Enter your password")}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "login-password-error" : undefined}
                {...register("password", { required: "Password is required" })}
              />
              <button type="button" aria-controls="login-password" aria-label={showPassword ? t("Hide password") : t("Show password")} onClick={() => setShowPassword(!showPassword)}>
                {t(showPassword ? "Hide" : "Show")}
              </button>
            </div>
            {errors.password?.message && <p id="login-password-error" className="portal-error" role="alert">{t(errors.password.message)}</p>}
          </div>

          <div className="portal-form-options">
            <label><input type="checkbox" {...register("remember")} /> {t("Keep me signed in")}</label>
            <Link to="/forgot-password">{t("Forgot password?")}</Link>
          </div>

          {error && <p className="portal-error" role="alert">{t(error)}</p>}

          <button className="portal-submit" type="submit" disabled={isSubmitting}>
            {t(isSubmitting ? "Signing in..." : "Sign in")}
          </button>
        </form>
      </div>
    </PortalLayout>
  );
}
