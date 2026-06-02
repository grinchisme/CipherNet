import React from "react";
import { useNavigate } from "react-router";
import { Terminal, Home } from "lucide-react";
import { motion } from "motion/react";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid effect */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(251, 191, 36, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(251, 191, 36, 0.1) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center relative z-10"
      >
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.3)] mb-6 shadow-lg shadow-[rgba(251,191,36,0.2)]">
          <Terminal className="w-10 h-10 text-[#fbbf24]" />
        </div>

        <h1 className="text-6xl font-bold text-[#fbbf24] mb-4">404</h1>
        <h2 className="text-2xl font-medium text-[#e5e5e5] mb-2">
          Access Denied
        </h2>
        <p className="text-[#737373] mb-8 max-w-md">
          The terminal endpoint you're trying to access does not exist in the
          CipherNet network.
        </p>

        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all bg-[#fbbf24] hover:bg-[#f59e0b] text-[#0a0a0a] shadow-lg shadow-[rgba(251,191,36,0.3)] hover:shadow-xl hover:shadow-[rgba(251,191,36,0.4)] hover:scale-[1.02] active:scale-[0.98]"
        >
          <Home className="w-5 h-5" />
          Return to Terminal
        </button>
      </motion.div>
    </div>
  );
}
