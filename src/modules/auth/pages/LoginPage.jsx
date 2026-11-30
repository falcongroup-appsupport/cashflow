import { useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { unlockAudio } from "../../../shared/utils/sound";
import loginBg from "../../../assets/loginbackground.png";
import logo from "../../../assets/logo.png";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Language switcher state
  const [currentLang, setCurrentLang] = useState("EN");
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  const emailInputRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    // Prime/unlock audio & speech synthesis on user login click
    unlockAudio();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Enter username and password");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: trimmedEmail, password });
      const userRole = String(loggedInUser?.role || "").toUpperCase();

      // Direct manager to Approval Dashboard, management to Daily Cash Report, admin to User Management, accountant to Cheques
      if (userRole === "MANAGER") {
        navigate("/manager-dashboard", { replace: true });
      } else if (userRole === "MANAGEMENT") {
        navigate("/daily-cash-report", { replace: true });
      } else if (userRole === "ADMIN") {
        navigate("/user-management", { replace: true });
      } else if (userRole === "ACCOUNTANT") {
        navigate("/cheques", { replace: true });
      } else {
        // Unknown role -> Under construction screen
        navigate("/under-construction", { replace: true });
      }
    } catch (err) {
      setErrorMessage("Incorrect email or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen lg:h-screen lg:max-h-screen w-full relative flex flex-col justify-between overflow-x-hidden overflow-y-auto lg:overflow-hidden font-jakarta text-white select-none"
      style={{
        backgroundColor: "#080d17",
        backgroundImage: `
          linear-gradient(
            90deg,
            rgba(7, 12, 22, 0.40) 0%,
            rgba(7, 12, 22, 0.16) 48%,
            rgba(8, 11, 18, 0.88) 72%,
            rgba(8, 11, 18, 0.96) 100%
          ),
          radial-gradient(
            circle at 38% 68%,
            rgba(232, 152, 72, 0.34) 0%,
            rgba(162, 92, 42, 0.14) 28%,
            rgba(8, 14, 26, 0.85) 68%
          ),
          url(${loginBg})
        `,
        backgroundSize: "cover",
        backgroundPosition: "34% center",
        backgroundRepeat: "no-repeat",
      }}
      onClick={() => setLangDropdownOpen(false)}
    >
      {/* Decorative Architectural Canopy Curve (Top-Left Edge Accent) */}
      <svg
        className="pointer-events-none fixed top-0 left-0 w-[440px] h-[340px] 2xl:w-[620px] 2xl:h-[480px] 3xl:w-[760px] 3xl:h-[580px] 4k:w-[940px] 4k:h-[720px] z-0 hidden lg:block"
        viewBox="0 0 440 340"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-20 0 H410 C250 55 85 155 15 330 L-20 330 Z"
          fill="url(#canopyFill)"
        />
        <path
          d="M410 0 C250 55 85 155 15 330"
          stroke="url(#canopyGoldRim)"
          strokeWidth="2"
        />
        <path
          d="M365 0 C215 48 68 140 2 300"
          stroke="rgba(243, 214, 164, 0.25)"
          strokeWidth="1"
        />
        <defs>
          <linearGradient id="canopyFill" x1="0" y1="0" x2="320" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#191614" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#2B2118" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="canopyGoldRim" x1="410" y1="0" x2="15" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F6DDA9" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#D9A35F" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#8C5A2B" stopOpacity="0.15" />
          </linearGradient>
        </defs>
      </svg>

      {/* Subtle Right-Side Gold Wave Contour Lines */}
      <svg
        className="wave-lines fixed bottom-0 right-0 w-[620px] h-[360px] 2xl:w-[860px] 2xl:h-[500px] 3xl:w-[1080px] 3xl:h-[620px] 4k:w-[1300px] 4k:h-[740px] z-0 hidden sm:block"
        viewBox="0 0 620 360"
        fill="none"
        aria-hidden="true"
      >
        <path d="M80 360 C240 330 420 240 620 80" stroke="#D9A76A" strokeWidth="0.9" />
        <path d="M130 360 C285 335 455 255 620 115" stroke="#D9A76A" strokeWidth="0.8" />
        <path d="M180 360 C330 340 490 270 620 150" stroke="#D9A76A" strokeWidth="0.7" />
        <path d="M230 360 C375 345 520 285 620 185" stroke="#D9A76A" strokeWidth="0.6" />
        <path d="M280 360 C415 350 550 300 620 220" stroke="#D9A76A" strokeWidth="0.5" />
      </svg>

      {/* Top-Right Language Switcher */}
      <header className="relative z-20 w-full px-5 sm:px-10 lg:px-16 2xl:px-24 4k:px-32 pt-4 sm:pt-6 2xl:pt-8 4k:pt-10 flex items-center justify-end">
        {/* <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setLangDropdownOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={langDropdownOpen}
            className="inline-flex items-center gap-2 px-3 py-1.5 2xl:px-4 2xl:py-2.5 4k:px-6 4k:py-3.5 rounded-full text-xs sm:text-[13px] 2xl:text-base 4k:text-xl font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-[#E4BA7C] cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 2xl:w-5 2xl:h-5 text-white/85" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M2.5 12h19" />
              <path d="M12 2.5c2.7 2.7 4.2 6 4.2 9.5s-1.5 6.8-4.2 9.5c-2.7-2.7-4.2-6-4.2-9.5s1.5-6.8 4.2-9.5z" />
            </svg>
            <span>{currentLang}</span>
            <svg
              className={`w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-white/75 transition-transform duration-200 ${
                langDropdownOpen ? "rotate-180" : ""
              }`}
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {langDropdownOpen && (
            <div className="absolute right-0 mt-2 w-32 sm:w-36 2xl:w-48 rounded-xl bg-[#191C24]/95 border border-white/15 backdrop-blur-xl shadow-2xl py-1 text-xs sm:text-[13px] 2xl:text-base z-30">
              <button
                type="button"
                onClick={() => {
                  setCurrentLang("EN");
                  setLangDropdownOpen(false);
                }}
                className={`w-full px-3.5 py-2 2xl:px-4 2xl:py-2.5 text-left hover:bg-white/10 flex items-center justify-between cursor-pointer ${
                  currentLang === "EN" ? "text-white font-semibold" : "text-white/80"
                }`}
              >
                <span>English</span>
                <span className="text-[10px] sm:text-[11px] 2xl:text-sm text-[#E4BA7C]">EN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentLang("AR");
                  setLangDropdownOpen(false);
                }}
                className={`w-full px-3.5 py-2 2xl:px-4 2xl:py-2.5 text-left hover:bg-white/10 flex items-center justify-between cursor-pointer ${
                  currentLang === "AR" ? "text-white font-semibold" : "text-white/80"
                }`}
              >
                <span>العربية</span>
                <span className="text-[10px] sm:text-[11px] 2xl:text-sm text-[#E4BA7C]">AR</span>
              </button>
            </div>
          )}
        </div> */}
      </header>

      {/* Main Two-Column Split Content - Scales for 1080p, 2K, 4K */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] 2xl:max-w-[1880px] 3xl:max-w-[2200px] 4k:max-w-[2600px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 4k:px-32 py-4 sm:py-6 lg:py-8 2xl:py-12 flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-8 sm:gap-10 lg:gap-14 2xl:gap-20 4k:gap-28">
        
        {/* LEFT SECTION: Brand Logo + Editorial Tagline */}
        <section className="w-full lg:w-[50%] 2xl:w-[52%] flex flex-col items-center lg:items-start justify-center text-center lg:text-left">
          {/* Falcon Brand Emblem */}
          <div className="flex flex-col items-center lg:items-start mb-4 sm:mb-6 lg:mb-8 2xl:mb-11 4k:mb-14 select-none">
            <img
              src={logo}
              alt="Falcon Group"
              className="w-28 sm:w-36 md:w-44 lg:w-48 2xl:w-64 3xl:w-76 4k:w-96 h-auto max-h-16 sm:max-h-22 lg:max-h-26 2xl:max-h-36 3xl:max-h-44 4k:max-h-56 object-contain mb-1.5 sm:mb-2.5 2xl:mb-4 transition-all drop-shadow-[0_2px_14px_rgba(217,165,99,0.3)]"
            />
            <div className="text-[12px] sm:text-[13px] lg:text-[14px] 2xl:text-lg 3xl:text-xl 4k:text-2xl font-semibold tracking-[0.24em] 2xl:tracking-[0.28em] text-white uppercase leading-tight text-center lg:text-left">
              FALCON GROUP
            </div>
            <div className="text-[9px] sm:text-[10px] 2xl:text-xs 3xl:text-sm 4k:text-base font-medium tracking-[0.38em] 2xl:tracking-[0.44em] text-white/80 uppercase mt-1 2xl:mt-1.5 text-center lg:text-left">
              of companies
            </div>
          </div>

          {/* Hero Editorial Headline */}
          <h1 className="font-editorial text-2xl sm:text-4xl md:text-5xl lg:text-[50px] xl:text-[56px] 2xl:text-[72px] 3xl:text-[84px] 4k:text-[104px] font-normal leading-[1.13] tracking-[-0.01em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)] hidden sm:block">
            Smarter Cash Flow.<br className="hidden lg:inline" />
            {" "}Stronger <span className="text-[#E5B87B]">Tomorrow.</span>
          </h1>

          {/* Subtitle with Gold Horizontal Rule */}
          <div className="mt-3 sm:mt-5 lg:mt-6 2xl:mt-9 4k:mt-12 hidden sm:flex items-center gap-4 2xl:gap-6 justify-center lg:justify-start">
            <span className="inline-block w-9 sm:w-11 2xl:w-16 4k:w-20 h-[1px] 2xl:h-[1.5px] bg-[#D9A76A]/80"></span>
            <p className="text-[13px] sm:text-[14px] 2xl:text-lg 3xl:text-xl 4k:text-2xl font-normal tracking-[0.02em] text-white/85">
              Manage. Monitor. Grow.
            </p>
          </div>
        </section>

        {/* RIGHT SECTION: Restored Stately Islamic Arch Glassmorphic Card (Optimized for Standard & 4K) */}
        <section className="w-full lg:w-[48%] 2xl:w-[46%] flex items-center justify-center lg:justify-end">
          <div className="arch-outer-frame w-full max-w-[360px] sm:max-w-[430px] 2xl:max-w-[540px] 3xl:max-w-[620px] 4k:max-w-[720px]">
            <div className="arch-inner-glass px-7 sm:px-11 2xl:px-14 3xl:px-16 4k:px-20 pt-10 sm:pt-14 2xl:pt-18 3xl:pt-22 4k:pt-26 pb-8 sm:pb-10 2xl:pb-14 3xl:pb-16 4k:pb-20">
              
              {/* Inner Architectural Double-Line Border */}
              <div className="arch-inner-trim"></div>

              {/* Top Eight-Pointed Rub el Hizb Geometric Star */}
              <div className="flex justify-center mb-3 sm:mb-5 2xl:mb-7 4k:mb-9">
                {/* <svg className="w-5 h-5 2xl:w-7 2xl:h-7 3xl:w-8 3xl:h-8 4k:w-10 4k:h-10 text-[#E4B879]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
                  <rect x="5.5" y="5.5" width="13" height="13" />
                  <rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" />
                </svg> */}
              </div>

              {/* Welcome Heading - Restored Stately Spacing */}
              <div className="text-center mb-6 sm:mb-9 2xl:mb-12 3xl:mb-14 4k:mb-16">
                <h2 className="font-editorial text-[28px] sm:text-[34px] lg:text-[36px] 2xl:text-[46px] 3xl:text-[54px] 4k:text-[64px] font-normal text-white tracking-[-0.01em] leading-tight">
                  Welcome <span className="italic font-normal text-[#ECC289]">back</span>
                </h2>
                <p className="text-[12px] sm:text-[13px] 2xl:text-base 3xl:text-lg 4k:text-xl text-white/65 mt-1.5 sm:mt-2 2xl:mt-3">
                  Sign in to the group&apos;s cash desk.
                </p>
              </div>

              {/* Sign-In Form - Restored Full Spacing */}
              <form onSubmit={handleSubmit} noValidate className="space-y-5 sm:space-y-6 2xl:space-y-8 3xl:space-y-10">
                {/* Email Input */}
                <div>
                  <label htmlFor="emailInput" className="block text-[12px] 2xl:text-sm 3xl:text-base 4k:text-lg font-medium text-white/75 mb-1 sm:mb-1.5 2xl:mb-2">
                    Email
                  </label>
                  <input
                    ref={emailInputRef}
                    id="emailInput"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    className="ledger-input bg-transparent w-full py-2.5 2xl:py-3.5 3xl:py-4.5 text-[14px] 2xl:text-lg 3xl:text-xl 4k:text-2xl"
                    style={{ backgroundColor: "transparent" }}
                  />
                </div>

                {/* Password Input with Inline "Show/Hide" Action */}
                <div>
                  <label htmlFor="passwordInput" className="block text-[12px] 2xl:text-sm 3xl:text-base 4k:text-lg font-medium text-white/75 mb-1 sm:mb-1.5 2xl:mb-2">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="passwordInput"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      className="ledger-input bg-transparent w-full py-2.5 2xl:py-3.5 3xl:py-4.5 pr-14 2xl:pr-20 text-[14px] 2xl:text-lg 3xl:text-xl 4k:text-2xl"
                      style={{ backgroundColor: "transparent" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-0 py-1.5 px-1 2xl:py-2 2xl:px-2 text-[12px] 2xl:text-base 3xl:text-lg font-medium text-[#E4BA7C] hover:text-[#F6DCAA] transition-colors focus:outline-none cursor-pointer"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {errorMessage && (
                    <p className="mt-1.5 2xl:mt-2 text-[11px] 2xl:text-xs 4k:text-sm text-[#FCA5A5] font-medium">
                      {errorMessage}
                    </p>
                  )}
                </div>

                {/* Primary Gold Pill CTA Button - Full Stature */}
                <div className="pt-2 sm:pt-3 2xl:pt-5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="gold-pill-btn w-full h-[48px] sm:h-[50px] 2xl:h-[62px] 3xl:h-[70px] 4k:h-[80px] rounded-full text-[14px] 2xl:text-lg 3xl:text-xl 4k:text-2xl font-semibold tracking-[0.01em] inline-flex items-center justify-center gap-2.5 2xl:gap-3.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#191C24] focus:ring-[#F3D6A4] disabled:opacity-75 disabled:cursor-wait"
                  >
                    <span>{submitting ? "Authenticating..." : "Enter the cash desk"}</span>
                    <svg className="w-4 h-4 2xl:w-5 2xl:h-5 3xl:w-6 3xl:h-6" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </form>

              {/* Bottom Emirates Divider & Strip - Full Proportions */}
              <div className="mt-7 sm:mt-9 2xl:mt-12 3xl:mt-14 pt-4 sm:pt-5 2xl:pt-6 border-t border-white/10 text-center">
                <p className="text-[11px] 2xl:text-sm 3xl:text-base 4k:text-lg tracking-[0.04em] text-white/50">
                  Dubai 
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Subtle bottom spacer for balanced vertical alignment */}
      <div className="h-2 sm:h-4 2xl:h-8 w-full"></div>
    </div>
  );
}
