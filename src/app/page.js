"use client"; // Required in Next.js for hooks like useState

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";
import { resolveHome } from "@/lib/roleRouting";
import {
  Ship,
  Lock,
  User,
  UserPlus,
  RefreshCw,
  Sparkles,
  Shield,
  TrendingUp,
  Clock,
  X,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  ShieldAlert,
  FileText,
  Trash2,
} from "lucide-react";

import { jwtDecode } from "jwt-decode";
const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API || "http://localhost:5006/api";
const AGENT_API =
  process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";

// Typing animation constants (defined outside component to avoid dependency warnings and cascading renders)
const HEADLINE_LINE1 = "Welcome to the";
const HEADLINE_LINE2 = "Automated Port Access and Control System";
const HEADLINE_FULL = `${HEADLINE_LINE1}\n${HEADLINE_LINE2}`;

const LoginPage = () => {
  const router = useRouter();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    captcha: "",
  });
  const [error, setError] = useState("");
  // const [captchaData, setCaptchaData] = useState({ svg: "", token: "" });
  const [captchaData, setCaptchaData] = useState({
    question: "",
    token: "",
  });
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);
  const captchaTimerRef = useRef(null);
  const captchaFetchedAtRef = useRef(0);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [trackReference, setTrackReference] = useState("");
  const [trackResult, setTrackResult] = useState(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForceLogoutDialog, setShowForceLogoutDialog] = useState(false);
  const [forceLogoutLoading, setForceLogoutLoading] = useState(false);

  const [typedHeadline, setTypedHeadline] = useState("");

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i += 1;
      setTypedHeadline(HEADLINE_FULL.slice(0, i));
      if (i >= HEADLINE_FULL.length) clearInterval(interval);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // AsmrProg-style card toggle: "signin" shows the Sign-In form, "forgot"
  // slides over to the Forgot-Password form. The orange side panel content
  // updates in lock-step.
  const [authMode, setAuthMode] = useState("signin"); // "signin" | "forgot"
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 or 2
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [resolvedLoginId, setResolvedLoginId] = useState("");
  const [resolvedUserName, setResolvedUserName] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] =
    useState(false);
  const [isDeptUser, setIsDeptUser] = useState(false);
  const [forgotCaptcha, setForgotCaptcha] = useState("");
  const [forgotCaptchaData, setForgotCaptchaData] = useState({
    question: "",
    token: "",
  });
  const [forgotCaptchaLoading, setForgotCaptchaLoading] = useState(false);

  const handleForgotSubmit = async (e) => {
    e.preventDefault();

    if (forgotStep === 1) {
      if (!forgotEmail.trim()) {
        toast.warning(
          isDeptUser
            ? "Please enter your departmental email ID."
            : "Please enter your registered email or username.",
        );
        return;
      }
      if (!forgotCaptcha.trim()) {
        toast.warning("Please enter the security code.");
        return;
      }

      try {
        const captchaRes = await axios.post(
          `${AGENT_API}/captcha/verify-captcha`,
          {
            token: forgotCaptchaData.token,
            value: forgotCaptcha,
          },
        );

        if (!captchaRes.data.success) {
          toast.error("Invalid security code");
          fetchForgotCaptcha();
          return;
        }
      } catch (err) {
        toast.error("Invalid or expired security code");
        fetchForgotCaptcha();
        return;
      }

      setForgotLoading(true);
      try {
        const res = await axios.post(
          `${AUTH_API}/auth/forgot-password`,
          {
            loginId: forgotEmail.trim(),
            userType: isDeptUser ? "user" : "agent",
          },
          {
            validateStatus: (s) => s < 500,
          },
        );
        if (res.status >= 200 && res.status < 300 && res.data?.success) {
          toast.success("OTP Sent", {
            description:
              "A One-Time Password has been sent to your registered email.",
          });
          setResolvedLoginId(res.data.loginId);
          setResolvedUserName(res.data.userName || "");
          setForgotStep(2);
        } else {
          toast.error(res.data?.message || "No registered account found.");
        }
      } catch (err) {
        console.error("Forgot password error:", err);
        toast.error("Server not reachable");
      } finally {
        setForgotLoading(false);
      }
    } else if (forgotStep === 2) {
      if (!forgotOtp.trim()) {
        toast.warning("Please enter the 6-digit OTP code.");
        return;
      }
      setForgotLoading(true);
      try {
        const res = await axios.post(
          `${AUTH_API}/auth/verify-otp`,
          {
            loginId: resolvedLoginId,
            otp: forgotOtp.trim(),
            userType: isDeptUser ? "user" : "agent",
          },
          {
            validateStatus: (s) => s < 500,
          },
        );
        if (res.status >= 200 && res.status < 300 && res.data?.success) {
          toast.success("OTP Verified", {
            description: "Please enter your new password below.",
          });
          setForgotStep(3);
        } else {
          toast.error(res.data?.message || "Invalid or expired OTP.");
        }
      } catch (err) {
        console.error("Verify OTP error:", err);
        toast.error("Server not reachable");
      } finally {
        setForgotLoading(false);
      }
    } else if (forgotStep === 3) {
      if (!forgotNewPassword || !forgotConfirmPassword) {
        toast.warning("Please fill in all password fields.");
        return;
      }
      if (forgotNewPassword !== forgotConfirmPassword) {
        toast.warning("Passwords do not match.");
        return;
      }

      setForgotLoading(true);
      try {
        const res = await axios.post(
          `${AUTH_API}/auth/reset-password`,
          {
            loginId: resolvedLoginId,
            otp: forgotOtp.trim(),
            newPassword: forgotNewPassword,
            confirmPassword: forgotConfirmPassword,
            userType: isDeptUser ? "user" : "agent",
          },
          {
            validateStatus: (s) => s < 500,
          },
        );
        if (res.status >= 200 && res.status < 300 && res.data?.success) {
          toast.success("Password Reset Successful", {
            description:
              "Your password has been updated. Please sign in with your new password.",
          });
          setAuthMode("signin");
          setForgotStep(1);
          setForgotEmail("");
          setForgotOtp("");
          setForgotNewPassword("");
          setForgotConfirmPassword("");
          setResolvedLoginId("");
          setResolvedUserName("");
          setIsDeptUser(false);
        } else {
          toast.error(res.data?.message || "Failed to reset password.");
        }
      } catch (err) {
        console.error("Reset password error:", err);
        toast.error("Server not reachable");
      } finally {
        setForgotLoading(false);
      }
    }
  };

  const fetchCaptcha = useCallback(async () => {
    setIsCaptchaLoading(true);

    try {
      const api = AGENT_API || "http://localhost:5001/api";
      const res = await axios.get(`${api}/captcha/get-captcha`);

      if (res.data?.success) {
        setCaptchaData({
          question: res.data.captchaQuestion,
          token: res.data.captchaToken,
        });

        // clear old entered captcha
        setFormData((prev) => ({
          ...prev,
          captcha: "",
        }));

        captchaFetchedAtRef.current = Date.now();

        // Auto-refresh before captcha expires (standard 3-minute/180s expiry, refreshed at 2m 55s / 175s)
        if (captchaTimerRef.current) {
          clearTimeout(captchaTimerRef.current);
        }
        const ttlSec = res.data.expiresIn || 180;
        const autoRefreshMs = Math.max(15, ttlSec - 5) * 1000; // 175,000ms = 2min 55s
        captchaTimerRef.current = setTimeout(() => {
          fetchCaptcha();
        }, autoRefreshMs);
      }
    } catch (error) {
      console.error("Failed to fetch captcha", error);
    } finally {
      setIsCaptchaLoading(false);
    }
  }, []);

  const fetchForgotCaptcha = async () => {
    setForgotCaptchaLoading(true);

    try {
      const res = await axios.get(`${AGENT_API}/captcha/get-captcha`);

      if (res.data.success) {
        setForgotCaptchaData({
          question: res.data.captchaQuestion,
          token: res.data.captchaToken,
        });

        setForgotCaptcha("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setForgotCaptchaLoading(false);
    }
  };

  // Fetch captcha on mount and setup auto-refresh / focus revalidation
  useEffect(() => {
    fetchCaptcha();

    // If tab was idle or backgrounded and user refocuses after 170+ seconds, refresh immediately
    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        const elapsed = Date.now() - captchaFetchedAtRef.current;
        if (elapsed >= 170 * 1000) {
          fetchCaptcha();
        }
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      if (captchaTimerRef.current) {
        clearTimeout(captchaTimerRef.current);
      }
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [fetchCaptcha]);

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    if (!trackReference.trim()) return;

    setTrackLoading(true);
    setTrackError("");
    setTrackResult(null);

    try {
      const res = await axios.get(`${AGENT_API}/agents/getTrackRequest`, {
        params: { referenceNumber: trackReference.trim() },
      });

      if (res.data.success && res.data.data) {
        setTrackResult(res.data.data);
        toast.success("Application status retrieved!"); // <-- Success Toast!
      } else {
        // setTrackError("No registration found with this reference number.");
        toast.error("No registration found with this reference number."); // <-- Error Toast!
      }
    } catch (err) {
      console.error("Track Error:", err);
      setTrackError(
        "Failed to fetch status. Please verify the reference number.",
      );
      toast.error("Failed to fetch status."); // <-- Error Toast!
    } finally {
      setTrackLoading(false);
    }
  };
  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   setError("");

  //   if (formData.captcha !== captchaCode) {
  //     setError("Invalid security code");
  //     return;
  //   }

  //   if (!formData.username || !formData.password) {
  //     setError("Please enter valid credentials");
  //     return;
  //   }

  //   try {
  //     console.log("AUTH_API:", AUTH_API);
  //     const res = await axios.post(
  //       `${AUTH_API}/auth/login`,
  //       {
  //         loginId: formData.username.trim(),
  //         password: formData.password,
  //       },
  //       {
  //         headers: {
  //           "Content-Type": "application/json",
  //         },
  //       },
  //     );

  //     const data = res.data;

  //     if (data.success) {
  //       localStorage.setItem("accessToken", data.accessToken);
  //       localStorage.setItem("refreshToken", data.refreshToken);

  //       // 1. Safely extract role and department from your API response
  //       const userPayload = data.user || data.data || {};
  //       const exactRole = data.role || userPayload.role || "";
  //       const role = exactRole.toLowerCase();
  //       const department = data.department || userPayload.department || "";

  //       // 2. Save the full user object so dashboards know who is logged in
  //       const user = {
  //         username: formData.username,
  //         role: exactRole, // Keep exact casing (e.g., "Admin", "Approval Admin")
  //         department: department, // e.g., "Traffic" or "Marine"
  //       };

  //       localStorage.setItem("user", JSON.stringify(user));

  //       // 3. 🚀 SMART ROLE-BASED ROUTING 🚀
  //       if (role === "admin" || role === "administrator") {
  //         // Global Admins go to the dedicated Admin folder
  //         router.push("/admin");
  //       } else if (
  //         role === "approval admin" ||
  //         department === "Traffic" ||
  //         department === "Marine"
  //       ) {
  //         // Traffic and Marine Depts share the unified wireframe folder
  //         router.push("/approval_admin");
  //       } else {
  //         // Normal applicants go to the standard dashboard
  //         router.push("/dashboard");
  //       }
  //     } else {
  //       setError(data.message || "Invalid username or password");
  //     }
  //   } catch (err) {
  //     console.error("Login error:", err);

  //     if (err.response) {
  //       setError(err.response.data?.message || "Login failed");
  //     } else {
  //       setError("Server not reachable");
  //     }
  //   }
  // };

  const handleForceLogout = async () => {
    setForceLogoutLoading(true);
    try {
      const res = await axios.post(`${AUTH_API}/auth/force-logout`, {
        loginId: formData.username.trim(),
        password: formData.password,
      });

      if (res.data.success) {
        setShowForceLogoutDialog(false);
        // Captcha tokens are single-use; fetch a fresh one and ask the user
        // to re-enter it rather than silently auto-retrying (which was
        // failing because the previous 409 flow already cleared the captcha).
        fetchCaptcha();
        toast.success("Previous session terminated", {
          description: "Please re-enter the security code and sign in again.",
        });
      }
    } catch (err) {
      console.error("Force logout error:", err);
      toast.error("Force logout failed", {
        description:
          err.response?.data?.message || "Unable to terminate previous session",
      });
    } finally {
      setForceLogoutLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); // You can remove this state entirely later if you only want to use toasts

    // Validating all required fields at once
    if (!formData.username || !formData.password || !formData.captcha) {
      toast.warning("Please fill in all fields including the security code.");
      return;
    }

    try {
      const res = await axios.post(
        `${AUTH_API}/auth/login`,
        {
          loginId: formData.username.trim(),
          password: formData.password,
          captchaToken: captchaData.token,
          captchaValue: formData.captcha,
        },
        {
          validateStatus: (status) =>
            (status >= 200 && status < 300) || status === 409,
        },
      );

      // Concurrent-session conflict — show force-logout dialog.
      if (res.status === 409) {
        setShowForceLogoutDialog(true);
        return;
      }

      const data = res.data;

      console.log("LOGIN RESPONSE:", data);

      if (data.success) {
        // ✅ Store tokens
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);

        // ✅ Derive role and department from the signed JWT, NOT from the
        //    response body. The response body can be tampered with by an
        //    attacker intercepting the request (e.g. Burp Suite), but the
        //    JWT payload is cryptographically signed by the server — any
        //    modification to it would invalidate the signature and the
        //    server rejects the token on the next authenticated request.
        let tokenClaims;
        try {
          tokenClaims = jwtDecode(data.accessToken);
        } catch {
          toast.error("Login failed: invalid token received.");
          fetchCaptcha();
          return;
        }

        const user = {
          username: formData.username,
          role: tokenClaims.role,
          roleId: tokenClaims.roleId ?? null,
          departmentName: tokenClaims.departmentName || null,
          departmentId: tokenClaims.departmentId || null,
          userId: tokenClaims.userId ?? null,
          agentId: tokenClaims.agentId ?? (tokenClaims.source === "agent" ? tokenClaims.userId : null),
          isPasswordChanged: data.isPasswordChanged,
        };

        localStorage.setItem("user", JSON.stringify(user));

        toast.success("Login successful!");

        // 🚀 ROLE-BASED ROUTING
        // Uses numeric departmentId for precision — immune to departmentName typos/renames.
        //
        // port_departments IDs (from DB):
        //   Traffic sub-depts : 9, 10, 11, 12, 13, 14, 15
        //   Marine            : 7
        //   Engineering Civil : 3  |  Engineering Mechanical : 4
        //   Finance           : 5  |  General Administration : 6
        const role = (tokenClaims.role || "").toLowerCase();
        const deptId = Number(tokenClaims.departmentId);
        const TRAFFIC_DEPT_IDS = [9, 10, 11, 12, 13, 14, 15];
        const MARINE_DEPT_ID = 7;
        const ESSENTIAL_DEPT_IDS = [3, 4]; // Engineering Civil (3) & Engineering Mechanical (4)
        const VENDOR_ONLY_DEPT_IDS = [2, 5, 6, 8]; // EDP (2), Finance (5), Gen Admin (6), Medical (8)
        const TRAFFIC_APPROVAL_ROLES = [
          "approval",
          "safety officer",
          "fire safety officer",
          "senior deputy traffic manager",
        ];
        const CISF_DEPT_ID = 1;
        const CISF_APPROVAL_ROLE = "cisf.assistant commandant";
        if (role === "admin" || role === "administrator") {
          router.push("/admin");
        } else if (role === "hod") {
          router.push("/hod");
        } else if (role === "atm") {
          router.push("/atm_dashboard");
        } else if (role === CISF_APPROVAL_ROLE && deptId === CISF_DEPT_ID) {
          // CISF Assistant Commandant → same Pass Approvals page
          router.push("/admin/pass-approvals");
        } else if (deptId === CISF_DEPT_ID && (role === "gate" || role === "cisf gate")) {
          // CISF Gate User → Material In / Out page
          router.push("/admin/material-in-out");
        } else if (role === "fire safety officer" && deptId === MARINE_DEPT_ID) {
          // Marine Fire Safety Officer → directly to passes pending tab
          router.push("/traffic_approval/passes?tab=pending");
        } else if (role === "dy. conservator" && deptId === MARINE_DEPT_ID) {
          // Dy. Conservator (Marine) → oil-dock essential passes
          router.push("/traffic_approval/passes?tab=pending");
        } else if (role === "safety officer" && TRAFFIC_DEPT_IDS.includes(deptId)) {
          // Safety Officer (Traffic) → directly to passes pending tab
          router.push("/traffic_approval/passes?tab=pending");
        } else if (
          TRAFFIC_APPROVAL_ROLES.includes(role) &&
          TRAFFIC_DEPT_IDS.includes(deptId)
        ) {
          router.push("/traffic_approval/dashboard");
        } else if (role === "approval" && deptId === MARINE_DEPT_ID) {
          router.push("/marine_approval");
        } else if (role === "approval" && ESSENTIAL_DEPT_IDS.includes(deptId)) {
          // Civil & Mechanical Department Officers → Pass Approvals page
          router.push("/admin/pass-approvals");
        } else if (
          role === "approval" &&
          VENDOR_ONLY_DEPT_IDS.includes(deptId)
        ) {
          router.push("/admin/vendor_pass");
        } else if (role === "approval") {
          router.push("/admin/vendor_pass");
        } else if (
          role === "traffic manager" ||
          role === "tm" ||
          role === "traffic_manager"
        ) {
          // Traffic Manager Executive Dashboard
          router.push("/traffic_manager");
        } else if (
          role === "pass admin" ||
          role === "pass officer" ||
          role === "pass section"
        ) {
          // Pass Section portal
          router.push("/pass_section");
        } else if (role === "ss" || role === "sm" || role === "asm") {
          // Shipping Control roles
          router.push("/traffic_approval/dashboard");
        } else if (role === "gate operator" || role === "weigh bridge") {
          router.push("/gate_dashboard");
        } else if (role === "safety officer" || role === "fire safety officer") {
          router.push("/traffic_approval/passes?tab=pending");
        } else if (role === "finance") {
          router.push("/finance_dashboard");
        } else if (role === "cisf") {
          router.push("/cisf_dashboard");
        } else {
          // External agents / applicants (loginId starts with 190)
          router.push("/dashboard");
        }
      } else {
        toast.error(data.message || "Invalid username or password"); // ❌ Error Toast
        fetchCaptcha(); // Refresh captcha on failed attempt
      }
    } catch (err) {
      if (err.response) {
        const status = err.response.status;
        const message = err.response.data?.message || "Login failed";

        console.error("Login error:", err);

        if (status === 401) {
          // Invalid credentials
          toast.error("Login Failed", {
            description: message,
            duration: 4000,
          });
        } else {
          toast.error(message);
        }
      } else if (err.code === "ECONNREFUSED" || err.code === "ERR_NETWORK") {
        console.error("Login error:", err);
        toast.error("Connection Error", {
          description:
            "Unable to reach the authentication server. Please check your network connection.",
          duration: 4000,
        });
      } else {
        toast.error("Server not reachable");
      }

      fetchCaptcha(); // Refresh captcha on failed attempt
    }
  };

  const quickFillDemo = (role) => {
    const demoUsers = {
      applicant: { username: "applicant@gmt.com", password: "demo123" },
      pass_officer: { username: "pass.officer", password: "demo123" },
      traffic_officer: { username: "traffic.officer", password: "demo123" },
      admin: { username: "admin", password: "admin123" },
    };
    setFormData({ ...formData, ...demoUsers[role] });
  };

  return (
    <div
      className="min-h-screen relative overflow-y-auto overflow-x-hidden bg-zinc-900 flex flex-col justify-center"
      style={{ fontFamily: "Arial, sans-serif" }}
    >
      {/* Cinematic ship video background */}
      <video
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster="/file.svg"
        aria-hidden="true"
      >
        <source src="/Ship.mp4" type="video/mp4" />
      </video>

      {/* Layered overlays for legibility + warm port mood */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/70 via-slate-900/55 to-orange-900/60"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30"></div>

      {/* Subtle floating orbs to keep the orange brand glow */}
      <div className="absolute top-10 left-5 w-40 h-40 sm:w-56 sm:h-56 lg:w-72 lg:h-72 2xl:w-96 2xl:h-96 bg-orange-500/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-5 w-52 h-52 sm:w-72 sm:h-72 lg:w-96 lg:h-96 2xl:w-[28rem] 2xl:h-[28rem] bg-orange-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-2 sm:p-4 md:p-5 lg:px-6 lg:py-4 xl:pl-8 xl:pr-10 2xl:px-16 2xl:py-6">
        <div className="w-full max-w-[1440px] mx-auto grid xl:grid-cols-[5fr_6fr] gap-4 md:gap-5 xl:gap-7 2xl:gap-10 items-center">
          {/* Left Section - Branding */}
          <div className="hidden xl:block space-y-4 2xl:space-y-6 animate-in fade-in duration-700">
            <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-xl p-3 xl:p-4 2xl:p-5 rounded-3xl shadow-xl ring-1 ring-white/20">
              <div className="w-16 h-16 xl:w-20 xl:h-20 2xl:w-24 2xl:h-24 bg-white rounded-full flex items-center justify-center shadow-lg shadow-orange-950/20 p-1.5 shrink-0 ring-4 ring-orange-500/20">
                <img
                  src="/chennaiport.jpg"
                  alt="Chennai Port Logo"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div>
                <h1 className="text-xl xl:text-2xl 2xl:text-3xl font-extrabold text-white leading-none drop-shadow-md chennai-port-glow tracking-tight">
                  Chennai Port
                </h1>
                <style jsx>{`
                  @keyframes chennaiPortBreath {
                    0%,
                    100% {
                      text-shadow: none;
                    }
                    50% {
                      text-shadow:
                        0 0 6px rgba(251, 146, 60, 0.55),
                        0 0 14px rgba(249, 115, 22, 0.45),
                        0 0 28px rgba(234, 88, 12, 0.35);
                    }
                  }
                  .chennai-port-glow {
                    animation: chennaiPortBreath 3.6s ease-in-out infinite;
                    will-change: text-shadow;
                  }
                  @media (prefers-reduced-motion: reduce) {
                    .chennai-port-glow {
                      animation: none;
                    }
                  }
                `}</style>
                <div className="inline-block bg-gradient-to-r from-orange-500/20 to-amber-500/20 text-orange-300 font-semibold uppercase tracking-wider text-xs border border-orange-500/30 px-3 py-1 rounded-full mt-2.5 shadow-sm">
                  Port Authority
                </div>
              </div>
            </div>

            <div className="space-y-3 2xl:space-y-5">
              <h2 className="text-3xl xl:text-[2.85rem] 2xl:text-[3.35rem] font-black leading-[1.14] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.65)] min-h-[6.2rem] xl:min-h-[7.5rem] 2xl:min-h-[8.5rem] tracking-tight">
                <span className="sr-only">Welcome to the Automated Port Access and Control System</span>
                <span aria-hidden="true">
                {(() => {
                  const newlineIdx = HEADLINE_FULL.indexOf("\n");
                  const firstPart = typedHeadline.slice(
                    0,
                    Math.min(typedHeadline.length, newlineIdx),
                  );
                  const secondPart =
                    typedHeadline.length > newlineIdx
                      ? typedHeadline.slice(newlineIdx + 1)
                      : "";
                  const onFirstLine = typedHeadline.length <= newlineIdx;
                  const isDone = typedHeadline.length >= HEADLINE_FULL.length;
                  return (
                    <>
                      {firstPart}
                      {onFirstLine && !isDone && (
                        <span className="inline-block w-[2px] h-[0.9em] align-[-0.1em] ml-1 bg-white animate-pulse" />
                      )}
                      {!onFirstLine && (
                        <>
                          <br />
                          <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-amber-300 to-orange-400 bg-[length:200%_auto] animate-pulse">
                            {secondPart}
                          </span>
                          {!isDone && (
                            <span className="inline-block w-[2px] h-[0.9em] align-[-0.1em] ml-1 bg-orange-400 animate-pulse" />
                          )}
                        </>
                      )}
                    </>
                  );
                })()}
                </span>
              </h2>
              <p className="text-xs xl:text-sm 2xl:text-base text-stone-200 leading-relaxed max-w-xl font-medium">
                A next-generation digital logistics gateway streamlining access
                control, commercial fleet movement, and gate-pass security
                verification at Chennai Port.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-2 xl:gap-3">
              {[
                {
                  icon: Shield,
                  title: "Secure Access",
                  desc: "Encrypted digital passes & instant validation",
                },
                {
                  icon: TrendingUp,
                  title: "Live Operational Data",
                  desc: "Live port traffic monitoring & automated gate control",
                },
                {
                  icon: Clock,
                  title: "24/7 Operations",
                  desc: "High-performance uptime & active support",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-white/5 backdrop-blur-xl p-3 xl:p-4 rounded-2xl ring-1 ring-white/10 hover:bg-white/10 hover:ring-white/20 hover:scale-[1.03] hover:shadow-xl hover:shadow-black/10 transition-all duration-300 cursor-default flex flex-col justify-between"
                >
                  <div>
                    <div className="w-8 h-8 xl:w-10 xl:h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center mb-2 xl:mb-2.5 shadow-lg shadow-orange-950/40">
                      <item.icon className="h-4 w-4 xl:h-5 xl:w-5 text-white" />
                    </div>
                    <p className="font-bold text-white text-xs tracking-wide">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-xs text-stone-300/80 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Section - Login Form */}
          <div className="w-full">
            {/* Soft orange glow halo behind the card for extra polish */}
            <div className="relative w-full">
              <div
                aria-hidden
                className="hidden xl:block absolute -inset-6 bg-gradient-to-br from-orange-400/30 via-orange-300/20 to-transparent blur-3xl rounded-[40px] -z-10"
              />
              <div className="relative bg-white/95 backdrop-blur-2xl rounded-[22px] sm:rounded-[26px] md:rounded-[30px] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.6)] ring-1 ring-white/50 overflow-hidden w-full max-w-[480px] sm:max-w-[560px] md:max-w-[780px] xl:max-w-[860px] 2xl:max-w-[900px] mx-auto xl:ml-auto xl:mr-0 min-h-0 md:min-h-[500px] lg:min-h-[530px] lg:max-h-[620px] transition-all duration-300">
                {/* ── Form column (slides to the right half when forgot is active) ─── */}
                <div
                  className={`md:absolute md:top-0 md:left-0 md:w-1/2 md:h-full bg-white z-[2] transition-transform duration-700 ease-in-out ${authMode === "forgot" ? "md:translate-x-full" : "md:translate-x-0"}`}
                >
                  <div className="h-full flex flex-col justify-center px-4 sm:px-6 md:px-7 lg:px-8 py-5 sm:py-6 max-w-[420px] mx-auto w-full">
                    {/* Mobile/Tablet Header (Hidden on Desktop lg) */}
                    <div className="flex items-center gap-3 mb-3 sm:mb-4 xl:hidden justify-center bg-stone-50 border border-stone-100 p-2 sm:p-2.5 rounded-2xl">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-full flex items-center justify-center shadow-md p-1.5 shrink-0 border border-stone-200">
                        <img
                          src="/chennaiport.jpg"
                          alt="Chennai Port Logo"
                          className="w-full h-full object-contain rounded-full"
                        />
                      </div>
                      <div className="text-left">
                        <div className="text-sm sm:text-base font-bold text-gray-900 leading-none">
                          Chennai Port
                        </div>
                        <p className="text-xs font-semibold text-orange-600 mt-0.5 mb-0">
                          Authority
                        </p>
                      </div>
                    </div>

                    {/* Mobile-only Greeting */}
                    <div className="md:hidden text-center mb-2.5 sm:mb-3">
                      <h2 className="text-lg sm:text-xl font-bold text-orange-600">
                        Hello,
                        <br />
                        ChennaiPort User
                      </h2>
                    </div>

                    {authMode === "signin" ? (
                      <div
                        key="signin-panel"
                        className="animate-in fade-in duration-500 ease-out"
                      >
                        <div className="text-center mb-3 sm:mb-3.5">
                          <h3 className="text-xl sm:text-2xl font-bold text-gray-900">
                            Sign In
                          </h3>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">
                          {error && (
                            <div className="p-3 text-sm bg-red-50 border border-red-200 text-red-800 rounded-lg">
                              {error}
                            </div>
                          )}

                          {/* Username */}
                          <div className="relative group">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                            <input
                              type="text"
                              placeholder="Username / Employee ID"
                              value={formData.username}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  username: e.target.value,
                                })
                              }
                              className="w-full pl-12 pr-4 py-3 sm:py-3.5 text-base sm:text-[15px] bg-[#eef4ff] border border-[#dbeafe] focus:bg-white text-gray-900 placeholder-slate-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-2xl focus:outline-none transition-all duration-200"
                              required
                            />
                          </div>

                          {/* Password */}
                          <div className="relative group">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                            <input
                              type={showPassword ? "text" : "password"}
                              placeholder="Password"
                              value={formData.password}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  password: e.target.value,
                                })
                              }
                              className="w-full pl-12 pr-12 py-3 sm:py-3.5 text-base sm:text-[15px] bg-[#eef4ff] border border-[#dbeafe] focus:bg-white text-gray-900 placeholder-slate-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-2xl focus:outline-none transition-all duration-200"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-600 active:scale-90 transition-all focus:outline-none"
                              title={
                                showPassword ? "Hide password" : "Show password"
                              }
                            >
                              {showPassword ? (
                                <EyeOff className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </button>
                          </div>

                          {/* Captcha — stacked vertically */}
                          <div className="flex flex-col gap-2.5 w-full">
                            <input
                              placeholder="Enter Security Code"
                              value={formData.captcha}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  captcha: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 sm:py-3.5 text-base sm:text-[15px] bg-[#f9fafb] border border-[#e5e7eb] focus:bg-white text-gray-900 placeholder-slate-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-2xl focus:outline-none transition-all duration-200"
                              required
                            />
                            <div className="flex items-center gap-2 bg-[#fffbf5] border border-[#fed7aa] rounded-2xl px-4 py-2.5 w-full justify-between">
                              <div className="flex-1 flex items-center justify-center min-w-0 overflow-hidden">
                                {isCaptchaLoading ? (
                                  <RefreshCw className="h-5 w-5 text-orange-400 animate-spin" />
                                ) : (
                                  <div className="font-bold text-base sm:text-lg text-blue-600 tracking-wide select-none">
                                    {captchaData.question}
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={fetchCaptcha}
                                disabled={!!isCaptchaLoading}
                                title="Refresh captcha"
                                className="shrink-0 bg-white border border-orange-200 rounded-lg p-1.5 hover:bg-orange-50 active:scale-95 transition-all disabled:opacity-50"
                              >
                                <RefreshCw
                                  className={`h-4 w-4 text-orange-600 ${isCaptchaLoading ? "animate-spin" : ""
                                    }`}
                                />
                              </button>
                            </div>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-4 sm:py-4.5 bg-[#e65100] hover:bg-[#d84315] text-white text-base sm:text-[17px] font-bold tracking-wider uppercase rounded-2xl hover:shadow-xl hover:shadow-orange-600/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] shadow-md shadow-orange-600/25 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-500/20"
                          >
                            SIGN IN
                          </button>

                          {/* Quick-action: Track Pass button (below Sign In). */}
                          <button
                            type="button"
                            onClick={() => {
                              setIsTrackModalOpen(true);
                              setTrackResult(null);
                              setTrackError("");
                              setTrackReference("");
                            }}
                            className="w-full py-3.5 sm:py-4 bg-white text-[#e65100] border-2 border-[#e65100] rounded-2xl font-bold text-xs sm:text-[13.5px] tracking-wider uppercase hover:bg-orange-50 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-500/20"
                          >
                            TRACK REGISTRATION STATUS
                          </button>

                          {/* Account Deletion Request */}
                          <div className="flex items-center justify-center gap-2 pt-1.5">
                            <div className="flex-1 h-px bg-slate-200" />
                            <button
                              type="button"
                              onClick={() => router.push("/delete-account")}
                              className="flex items-center gap-1.5 text-xs sm:text-[13px] text-slate-500 hover:text-red-600 font-semibold transition-colors duration-200 focus:outline-none whitespace-nowrap px-2 py-0.5 rounded-md hover:bg-red-50/50"
                            >
                              <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              Request Account Deletion
                            </button>
                            <div className="flex-1 h-px bg-slate-200" />
                          </div>

                          {/* Mobile-only navigation links (hidden on desktop) */}
                          <div className="flex flex-col gap-2.5 pt-2 text-center md:hidden border-t border-gray-100">
                            <button
                              type="button"
                              onClick={() => {
                                fetchForgotCaptcha();
                                setAuthMode("forgot");
                              }}
                              className="text-sm font-semibold text-orange-600 hover:text-orange-700 transition-colors focus:outline-none"
                            >
                              Forgot Password?
                            </button>
                            <button
                              type="button"
                              onClick={() => router.push("/public/bulk-pass-request")}
                              className="text-sm font-semibold text-orange-600 hover:text-orange-700 transition-colors focus:outline-none flex items-center justify-center gap-1.5"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Request Bulk Pass
                            </button>
                            <p className="text-sm text-gray-500">
                              Don&apos;t have an account?{" "}
                              <button
                                type="button"
                                onClick={() => router.push("/register")}
                                className="font-bold text-orange-600 hover:text-orange-700 transition-colors focus:outline-none"
                              >
                                Sign Up
                              </button>
                            </p>
                          </div>
                        </form>
                      </div>
                    ) : (
                      <div
                        key="forgot-panel"
                        className="animate-in fade-in slide-in-from-right-6 duration-500 ease-out"
                      >
                        <div className="text-center mb-6">
                          <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">
                            Reset Password
                          </h3>
                          <p className="text-sm text-gray-500 mt-2">
                            {forgotStep === 1 &&
                              "Enter your registered email or username to receive a verification OTP."}
                            {forgotStep === 2 &&
                              "Enter the OTP sent to your registered email address."}
                            {forgotStep === 3 &&
                              "Set your new password and confirm it below."}
                          </p>
                        </div>

                        <form
                          onSubmit={handleForgotSubmit}
                          className="space-y-4"
                        >
                          {forgotStep === 1 && (
                            <>
                              <div className="relative group">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                                <input
                                  type="text"
                                  placeholder={
                                    isDeptUser
                                      ? "Departmental Email ID"
                                      : "Email or Username"
                                  }
                                  value={forgotEmail}
                                  onChange={(e) =>
                                    setForgotEmail(e.target.value)
                                  }
                                  className="w-full pl-11 pr-3 py-3.5 text-base bg-stone-50 border border-stone-200 focus:bg-white text-gray-900 placeholder-stone-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-xl focus:outline-none transition-all duration-200"
                                  required
                                />
                              </div>
                              <div className="flex flex-col gap-2 w-full">
                                <input
                                  type="text"
                                  placeholder="Enter Security Code"
                                  value={forgotCaptcha}
                                  onChange={(e) =>
                                    setForgotCaptcha(e.target.value)
                                  }
                                  className="w-full px-4 py-3 sm:py-3.5 text-sm sm:text-base bg-stone-50 border border-stone-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 focus:outline-none transition-all duration-200"
                                />

                                <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2.5 w-full justify-between">
                                  <div className="flex-1 flex items-center justify-center">
                                    {forgotCaptchaLoading ? (
                                      <RefreshCw className="h-5 w-5 animate-spin text-orange-500" />
                                    ) : (
                                      <div className="font-bold text-base sm:text-lg text-blue-700 tracking-wide">
                                        {forgotCaptchaData.question}
                                      </div>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={fetchForgotCaptcha}
                                    className="bg-white border border-orange-200 rounded-md p-1.5 hover:bg-orange-100"
                                  >
                                    <RefreshCw className="h-4 w-4 text-orange-600" />
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2 mt-2 px-1">
                                <input
                                  type="checkbox"
                                  id="isDeptUser"
                                  checked={isDeptUser}
                                  onChange={(e) =>
                                    setIsDeptUser(e.target.checked)
                                  }
                                  className="w-4 h-4 rounded border-stone-300 text-orange-500 focus:ring-orange-500/20"
                                />
                                <label
                                  htmlFor="isDeptUser"
                                  className="text-sm text-stone-600 select-none cursor-pointer font-medium hover:text-stone-800 transition-colors duration-150"
                                >
                                  For departmental users?
                                </label>
                              </div>
                            </>
                          )}

                          {forgotStep === 2 && (
                            <div className="relative group">
                              <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                              <input
                                type="text"
                                placeholder="6-digit OTP Code"
                                value={forgotOtp}
                                onChange={(e) => setForgotOtp(e.target.value)}
                                className="w-full pl-11 pr-3 py-3.5 text-base bg-stone-50 border border-stone-200 focus:bg-white text-gray-900 placeholder-stone-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-xl focus:outline-none transition-all duration-200"
                                required
                                maxLength={6}
                              />
                            </div>
                          )}

                          {forgotStep === 3 && (
                            <>
                              <div className="bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 text-sm text-stone-700 font-medium flex items-center justify-start gap-3">
                                <span className="text-stone-500">
                                  Resetting for account:
                                </span>
                                <span className="text-stone-900 font-bold">
                                  {resolvedUserName || resolvedLoginId}
                                </span>
                              </div>
                              <div className="relative group">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                                <input
                                  type={
                                    showForgotNewPassword ? "text" : "password"
                                  }
                                  placeholder="New Password"
                                  value={forgotNewPassword}
                                  onChange={(e) =>
                                    setForgotNewPassword(e.target.value)
                                  }
                                  className="w-full pl-11 pr-10 py-3.5 text-base bg-stone-50 border border-stone-200 focus:bg-white text-gray-900 placeholder-stone-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-xl focus:outline-none transition-all duration-200"
                                  required
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowForgotNewPassword(
                                      !showForgotNewPassword,
                                    )
                                  }
                                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
                                >
                                  {showForgotNewPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                  ) : (
                                    <Eye className="h-5 w-5" />
                                  )}
                                </button>
                              </div>
                              {/* Live password requirements checklist */}
                              {(() => {
                                const pwd = forgotNewPassword;
                                const rules = [
                                  {
                                    label: "8–15 characters",
                                    valid: pwd.length >= 8 && pwd.length <= 15,
                                  },
                                  {
                                    label: "One uppercase letter",
                                    valid: /[A-Z]/.test(pwd),
                                  },
                                  {
                                    label: "One lowercase letter",
                                    valid: /[a-z]/.test(pwd),
                                  },
                                  {
                                    label: "One number",
                                    valid: /[0-9]/.test(pwd),
                                  },
                                  {
                                    label: "One special character",
                                    valid: /[^A-Za-z0-9]/.test(pwd),
                                  },
                                ];
                                const passedCount = rules.filter(
                                  (r) => r.valid,
                                ).length;
                                const strengthPct =
                                  (passedCount / rules.length) * 100;
                                const strengthColor =
                                  strengthPct === 100
                                    ? "bg-emerald-500"
                                    : strengthPct >= 60
                                      ? "bg-amber-500"
                                      : "bg-stone-300";

                                return (
                                  <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3.5 space-y-3">
                                    <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all duration-300 ease-out ${strengthColor}`}
                                        style={{ width: `${strengthPct}%` }}
                                      />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                                      {rules.map((rule, i) => (
                                        <div
                                          key={i}
                                          className="flex items-center gap-1.5 text-xs transition-colors duration-200"
                                        >
                                          {rule.valid ? (
                                            <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                                          ) : (
                                            <span className="h-3.5 w-3.5 rounded-full border-[1.5px] border-stone-300 shrink-0" />
                                          )}
                                          <span
                                            className={
                                              rule.valid
                                                ? "text-stone-700 font-medium"
                                                : "text-stone-400"
                                            }
                                          >
                                            {rule.label}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })()}
                              <div className="relative group">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-orange-500 transition-colors duration-200" />
                                <input
                                  type={
                                    showForgotConfirmPassword
                                      ? "text"
                                      : "password"
                                  }
                                  placeholder="Confirm New Password"
                                  value={forgotConfirmPassword}
                                  onChange={(e) =>
                                    setForgotConfirmPassword(e.target.value)
                                  }
                                  className="w-full pl-11 pr-10 py-3.5 text-base bg-stone-50 border border-stone-200 focus:bg-white text-gray-900 placeholder-stone-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-xl focus:outline-none transition-all duration-200"
                                  required
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowForgotConfirmPassword(
                                      !showForgotConfirmPassword,
                                    )
                                  }
                                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
                                >
                                  {showForgotConfirmPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                  ) : (
                                    <Eye className="h-5 w-5" />
                                  )}
                                </button>
                              </div>
                            </>
                          )}

                          <button
                            type="submit"
                            disabled={forgotLoading}
                            className="w-full py-3.5 bg-orange-600 text-white text-base font-semibold tracking-wider uppercase rounded-xl hover:bg-orange-700 hover:shadow-orange-600/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] shadow-lg shadow-orange-600/20 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-500/20 disabled:opacity-70 disabled:pointer-events-none flex items-center justify-center"
                          >
                            {forgotLoading ? (
                              <RefreshCw className="h-5 w-5 animate-spin" />
                            ) : forgotStep === 1 ? (
                              "Send OTP"
                            ) : forgotStep === 2 ? (
                              "Verify OTP"
                            ) : (
                              "Reset Password"
                            )}
                          </button>
                          <div className="text-center flex flex-col gap-2.5 pt-2 border-t border-gray-100 md:border-none md:pt-0">
                            {forgotStep === 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAuthMode("signin");
                                }}
                                className="text-sm text-gray-600 hover:text-orange-600 hover:underline focus:outline-none"
                              >
                                ← Back to Sign In
                              </button>
                            )}
                            {forgotStep === 2 && (
                              <button
                                type="button"
                                onClick={() => setForgotStep(1)}
                                className="text-sm text-orange-600 hover:text-orange-700 font-semibold focus:outline-none"
                              >
                                ← Back to Email Entry
                              </button>
                            )}
                            {forgotStep === 3 && (
                              <button
                                type="button"
                                onClick={() => setForgotStep(2)}
                                className="text-sm text-orange-600 hover:text-orange-700 font-semibold focus:outline-none"
                              >
                                ← Back to OTP Entry
                              </button>
                            )}
                            <p className="text-sm text-gray-500 md:hidden">
                              Don&apos;t have an account?{" "}
                              <button
                                type="button"
                                onClick={() => router.push("/register")}
                                className="font-bold text-orange-600 hover:text-orange-700 transition-colors focus:outline-none"
                              >
                                Sign Up
                              </button>
                            </p>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Orange side panel (slides from right to left when forgot is active) ─── */}
                <div
                  className={`hidden md:flex absolute top-0 right-0 w-1/2 h-full flex-col items-center justify-center text-center text-white px-5 lg:px-8 bg-gradient-to-br from-orange-500 to-orange-700 transition-all duration-700 ease-in-out ${authMode === "forgot" ? "md:-translate-x-full" : "md:translate-x-0"}`}
                  style={{
                    borderRadius:
                      authMode === "forgot"
                        ? "0 100px 80px 0"
                        : "100px 0 0 80px",
                  }}
                >
                  <h2 className="text-xl md:text-2xl font-bold tracking-tight mb-1 text-white">
                    Hello,
                    <br />
                    ChennaiPort User
                  </h2>
                  <p className="text-xs leading-relaxed opacity-95 max-w-[240px] mb-4 font-normal">
                    Register with your personal details to use all site features
                  </p>
                  <div className="w-full max-w-[215px] sm:max-w-[235px] flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => router.push("/register")}
                      className="w-full py-2.5 sm:py-3 border-2 border-white text-white hover:bg-white hover:text-orange-600 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                    >
                      SIGN UP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (authMode === "signin") {
                          fetchForgotCaptcha();
                          setAuthMode("forgot");
                        } else {
                          setAuthMode("signin");
                        }
                      }}
                      className="w-full py-2.5 sm:py-3 bg-white/15 border border-white/70 text-white hover:bg-white hover:text-orange-600 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                    >
                      {authMode === "forgot"
                        ? "Back to Sign In"
                        : "FORGOT PASSWORD?"}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/public/bulk-pass-request")}
                      className="w-full py-2.5 sm:py-3 bg-white/15 border border-white/70 text-white hover:bg-white hover:text-orange-600 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="text-center font-bold text-xs sm:text-sm uppercase leading-tight">
                        REQUEST BULK<br />PASS
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* 🚀 TRACKING MODAL OVERLAY 🚀 */}
      {isTrackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 max-h-[90vh] sm:max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center px-4 sm:px-6 py-3 sm:py-4 bg-slate-50 border-b border-gray-100">
              <h3 className="font-bold text-lg sm:text-xl text-gray-900 flex items-center gap-2">
                <Search className="h-6 w-6 text-orange-600" />
                Track Registration
              </h3>
              <button
                onClick={() => setIsTrackModalOpen(false)}
                className="text-gray-400 hover:text-red-500 active:scale-90 transition-all bg-white p-1.5 rounded-lg shadow-sm focus:outline-none"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {/* Form */}
              <form
                onSubmit={handleTrackSubmit}
                className="flex flex-row items-center gap-2.5 sm:gap-3 w-full"
              >
                <input
                  type="text"
                  placeholder="e.g. CHPT00001"
                  value={trackReference}
                  onChange={(e) =>
                    setTrackReference(e.target.value.toUpperCase())
                  }
                  className="flex-1 min-w-0 px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-stone-50 border border-stone-200 focus:bg-white text-gray-900 placeholder-stone-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 rounded-xl focus:outline-none font-medium uppercase transition-all duration-200"
                  style={{ fontFamily: "Arial, sans-serif" }}
                  required
                />
                <button
                  type="submit"
                  disabled={trackLoading}
                  className="shrink-0 px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base bg-[#0a1e4d] text-white font-bold rounded-xl hover:bg-orange-600 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 shadow-sm disabled:opacity-70 flex items-center justify-center focus:outline-none focus:ring-4 focus:ring-orange-500/20"
                  style={{ fontFamily: "Arial, sans-serif" }}
                >
                  {trackLoading ? (
                    <RefreshCw className="h-5 w-5 animate-spin" />
                  ) : (
                    "Track"
                  )}
                </button>
              </form>

              {/* Error Message */}
              {trackError && (
                <div className="p-4 bg-red-50 text-red-700 text-base font-medium rounded-xl border border-red-100 flex items-start gap-2">
                  <XCircle className="h-6 w-6 shrink-0" />
                  {trackError}
                </div>
              )}

              {/* Result Card */}
              {trackResult && (
                <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200 space-y-4 animate-in slide-in-from-bottom-2">
                  <div className="flex justify-between items-start border-b border-gray-200 pb-4">
                    <div>
                      <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">
                        Company
                      </p>
                      <p className="font-bold text-gray-900 text-xl">
                        {trackResult.entityName}
                      </p>
                    </div>
                    {/* Dynamic Status Badge */}
                    <div
                      className={`px-4 py-2 rounded-lg text-sm font-bold border flex items-center gap-1.5 shadow-sm
                      ${trackResult.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : trackResult.status === "rejected"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : trackResult.status === "reverted"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-yellow-50 text-yellow-700 border-yellow-200"
                        }`}
                    >
                      {trackResult.status === "approved" && (
                        <CheckCircle className="h-4 w-4" />
                      )}
                      {trackResult.status === "rejected" && (
                        <XCircle className="h-4 w-4" />
                      )}
                      {trackResult.status === "reverted" && (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      )}
                      {(!trackResult.status ||
                        trackResult.status === "pending") && (
                          <Clock className="h-4 w-4" />
                        )}
                      {(trackResult.status || "PENDING").toUpperCase()}
                    </div>
                  </div>

                  {/* 🚀 REVERTED ACTION PANEL 🚀 */}
                  {trackResult.status === "reverted" && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
                      <div className="flex items-center gap-2 text-amber-800 font-bold text-base">
                        <ShieldAlert className="h-5 w-5" />
                        Attention Required
                      </div>
                      <p className="text-sm text-amber-700 leading-relaxed bg-white/50 p-2 rounded-lg border border-amber-100">
                        <span className="font-bold">Remarks: </span>
                        {trackResult.rejectedReason ||
                          "Please update the requested details."}
                      </p>
                      <button
                        onClick={() =>
                          router.push(
                            `/register?ref=${trackResult.referenceNumber}`,
                          )
                        }
                        className="w-full py-3 bg-amber-600 hover:bg-amber-700 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] text-white text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-sm focus:outline-none focus:ring-4 focus:ring-amber-500/20"
                        style={{ fontFamily: "Arial, sans-serif" }}
                      >
                        <RefreshCw className="h-5 w-5" />
                        UPDATE APPLICATION
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                        Applicant
                      </p>
                      <p className="text-base font-semibold text-gray-800">
                        {trackResult.title} {trackResult.firstName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                        Applied On
                      </p>
                      <p className="text-base font-semibold text-gray-800">
                        {new Date(trackResult.createdAt).toLocaleDateString(
                          "en-GB",
                        )}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                        Contact
                      </p>
                      <p className="text-base font-semibold text-gray-800">
                        {trackResult.email} • {trackResult.mobileNo}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🔐 FORCE LOGOUT DIALOG 🔐 */}
      {showForceLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden border border-orange-200 animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4 sm:p-6 text-white">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-8 w-8" />
                <div>
                  <h3 className="text-xl font-bold">Session Already Active</h3>
                  <p className="text-sm text-orange-100 mt-1">
                    You are logged in from another device
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 leading-relaxed">
                  Your account is currently active on another device or browser.
                  You can either:
                </p>
                <ul className="mt-3 space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-orange-500 font-bold">•</span>
                    <span>
                      Wait for the other session to expire (15-30 minutes)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-orange-500 font-bold">•</span>
                    <span>Logout from the other device manually</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-orange-500 font-bold">•</span>
                    <span className="font-semibold text-gray-700">
                      Force logout and login here (recommended)
                    </span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                <button
                  onClick={() => setShowForceLogoutDialog(false)}
                  disabled={forceLogoutLoading}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleForceLogout}
                  disabled={forceLogoutLoading}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-red-600 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {forceLogoutLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Terminating...
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4" />
                      Force Logout & Login
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;