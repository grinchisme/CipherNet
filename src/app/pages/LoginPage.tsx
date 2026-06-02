import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { Terminal, Lock, User } from "lucide-react";
import { AxiosError } from "axios";
import { cn } from "../components/ui/utils";
import { login, register, type LoginResponse } from "../../shared/api/auth";
import { upsertMyPublicKey } from "../../shared/api/e2ee";
import { setCurrentUser } from "../../shared/lib/auth";
import { initializeUserE2EE } from "../../shared/lib/e2ee";
import { getToken, removeToken, setToken } from "../../shared/lib/token";

export function LoginPage() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (getToken()) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const handleModeChange = (nextIsLogin: boolean) => {
    setIsLogin(nextIsLogin);
    setError("");
  };

  const initializeSecureSession = async (authResponse: LoginResponse) => {
    setToken(authResponse.tokens.access_token);

    try {
      const secureUser = await initializeUserE2EE(
        authResponse.user,
        upsertMyPublicKey,
      );
      setCurrentUser(secureUser);
      return secureUser;
    } catch (error) {
      removeToken();
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setIsSubmitting(true);

    const trimmedUsername = username.trim();

    try {
      if (isLogin) {
        const payload = {
          username: trimmedUsername,
          password,
        };

        console.log("CipherNet login payload", payload);

        const authResponse = await login(payload);

        console.log("LOGIN SUCCESS", authResponse);
        console.log("CipherNet login response", authResponse);

        await initializeSecureSession(authResponse);

        console.log("CipherNet stored token", localStorage.getItem("token"));
        console.log("CipherNet navigating to /");

        navigate("/", { replace: true });
        return;
      }

      const trimmedDisplayName = displayName.trim();

      await register({
        username: trimmedUsername,
        display_name: trimmedDisplayName,
        password,
      });

      const payload = {
        username: trimmedUsername,
        password,
      };

      console.log("CipherNet login payload", payload);

      const authResponse = await login(payload);

      console.log("LOGIN SUCCESS", authResponse);
      console.log("CipherNet login response", authResponse);

      await initializeSecureSession(authResponse);

      console.log("CipherNet stored token", localStorage.getItem("token"));
      console.log("CipherNet navigating to /");

      navigate("/", { replace: true });
    } catch (error) {
      console.error("CipherNet login error", error);

      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          setError("Invalid username or password.");
        } else if (error.response?.status === 409) {
          setError("This username is already taken.");
        } else if (typeof error.response?.data?.detail === "string") {
          setError(error.response.data.detail);
        } else {
          setError(
            "CipherNet authentication is unavailable right now. Please try again.",
          );
        }
      } else {
        setError(
          "CipherNet authentication is unavailable right now. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid effect */}
      <motion.div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(251, 191, 36, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(251, 191, 36, 0.1) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
        animate={{
          backgroundPosition: ["0px 0px", "50px 50px"],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear",
        }}
      />

      {/* Glowing orb effect */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#fbbf24] rounded-full blur-[150px] opacity-10 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#f59e0b] rounded-full blur-[150px] opacity-10 animate-pulse delay-1000" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.3)] mb-4 shadow-lg shadow-[rgba(251,191,36,0.2)]">
            <Terminal className="w-8 h-8 text-[#fbbf24]" />
          </div>
          <h1 className="text-3xl font-bold text-[#fbbf24] mb-2 tracking-wide">
            CIPHERNET
          </h1>
          <p className="text-sm text-[#737373]">
            Encrypted Communication Network
          </p>
        </div>

        {/* Form card */}
        <div className="bg-[rgba(20,20,20,0.8)] backdrop-blur-xl border border-[rgba(251,191,36,0.2)] rounded-2xl p-8 shadow-2xl">
          {/* Tabs */}
          <div className="flex gap-2 mb-6 p-1 bg-[#0f0f0f] rounded-lg">
            <button
              type="button"
              onClick={() => handleModeChange(true)}
              className={cn(
                "flex-1 py-2.5 px-4 rounded-lg transition-all text-sm font-medium",
                isLogin
                  ? "bg-[#fbbf24] text-[#0a0a0a] shadow-lg shadow-[rgba(251,191,36,0.3)]"
                  : "text-[#737373] hover:text-[#fbbf24]",
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange(false)}
              className={cn(
                "flex-1 py-2.5 px-4 rounded-lg transition-all text-sm font-medium",
                !isLogin
                  ? "bg-[#fbbf24] text-[#0a0a0a] shadow-lg shadow-[rgba(251,191,36,0.3)]"
                  : "text-[#737373] hover:text-[#fbbf24]",
              )}
            >
              Register
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm text-[#e5e5e5] mb-2 font-medium">
                  Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#737373]" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    required={!isLogin}
                    autoComplete="name"
                    disabled={isSubmitting}
                    className={cn(
                      "w-full pl-11 pr-4 py-3 rounded-lg",
                      "bg-[#141414] border border-[rgba(251,191,36,0.15)]",
                      "text-[#e5e5e5] placeholder:text-[#737373]",
                      "focus:outline-none focus:border-[rgba(251,191,36,0.3)] focus:ring-1 focus:ring-[#fbbf24]",
                      "transition-colors",
                    )}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm text-[#e5e5e5] mb-2 font-medium">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#737373]" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                  autoComplete="username"
                  disabled={isSubmitting}
                  className={cn(
                    "w-full pl-11 pr-4 py-3 rounded-lg",
                    "bg-[#141414] border border-[rgba(251,191,36,0.15)]",
                    "text-[#e5e5e5] placeholder:text-[#737373]",
                    "focus:outline-none focus:border-[rgba(251,191,36,0.3)] focus:ring-1 focus:ring-[#fbbf24]",
                    "transition-colors",
                  )}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-[#e5e5e5] mb-2 font-medium">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#737373]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  disabled={isSubmitting}
                  className={cn(
                    "w-full pl-11 pr-4 py-3 rounded-lg",
                    "bg-[#141414] border border-[rgba(251,191,36,0.15)]",
                    "text-[#e5e5e5] placeholder:text-[#737373]",
                    "focus:outline-none focus:border-[rgba(251,191,36,0.3)] focus:ring-1 focus:ring-[#fbbf24]",
                    "transition-colors",
                  )}
                />
              </div>
            </div>

            {isLogin && (
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-[rgba(251,191,36,0.3)] bg-[#141414] text-[#fbbf24] focus:ring-[#fbbf24]"
                  />
                  <span className="text-[#737373]">Remember me</span>
                </label>
                <button
                  type="button"
                  className="text-[#fbbf24] hover:text-[#f59e0b] transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[#fca5a5]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "w-full py-3.5 px-4 rounded-lg font-medium transition-all",
                "bg-[#fbbf24] hover:bg-[#f59e0b] text-[#0a0a0a]",
                "shadow-lg shadow-[rgba(251,191,36,0.3)]",
                "hover:shadow-xl hover:shadow-[rgba(251,191,36,0.4)]",
                "hover:scale-[1.02] active:scale-[0.98]",
                "disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 disabled:hover:bg-[#fbbf24]",
              )}
            >
              {isSubmitting
                ? isLogin
                  ? "Signing In..."
                  : "Creating Account..."
                : isLogin
                  ? "Access Terminal"
                  : "Create Account"}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 pt-6 border-t border-[rgba(251,191,36,0.1)]">
            <p className="text-xs text-center text-[#737373]">
              CipherNet Terminal v1.0.0 - Encrypted End-to-End Communication
            </p>
          </div>
        </div>

        {/* Bottom text */}
        <p className="text-center text-xs text-[#737373] mt-6">
          By accessing this system, you agree to the terms of service and
          privacy policy.
        </p>
      </motion.div>
    </div>
  );
}
