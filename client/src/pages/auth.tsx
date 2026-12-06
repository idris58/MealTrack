import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { ArrowLeft, LoaderCircle, Mail, MailPlus, User } from "lucide-react";

import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import {
  AuthInput,
  authFieldIconClass,
  authFieldInvalidClass,
} from "@/components/auth/auth-input";
import { PasswordField } from "@/components/auth/password-field";
import {
  BrandLockup,
  InteractiveLocaleSwitch,
  InteractiveThemeToggle,
} from "@/components/landing/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "signup" | "forgot-password" | "reset-password";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const authOutlineButtonClass =
  "min-h-11 w-full gap-2.5 rounded-xl [border-color:hsl(var(--landing-line-strong))] bg-[hsl(var(--landing-card-soft))] text-[15px] font-semibold text-[hsl(var(--landing-ink))] hover:bg-[hsl(var(--landing-card))] hover:text-[hsl(var(--landing-ink))] focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]";

const authPrimaryButtonClass =
  "min-h-11 w-full gap-2 rounded-xl text-[15px] font-semibold shadow-[0_1px_0_hsl(0_0%_100%/0.35)_inset,0_12px_26px_-16px_hsl(var(--landing-emerald)/0.8)] focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]";

const authInlineActionClass =
  "inline-flex min-h-11 items-center rounded-md px-1 text-xs font-semibold text-[hsl(var(--landing-emerald-ink))] underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]";

function getAuthRedirectUrl() {
  return `${window.location.origin}/app/auth`;
}

function mapAuthError(error: unknown, mode: AuthMode, t: (key: string) => string) {
  if (typeof error === "object" && error !== null) {
    const authErr = error as { code?: string; message?: string; status?: number };
    const code = String(authErr.code ?? "").toLowerCase();
    const message = String(authErr.message ?? "").toLowerCase();
    if (code === "invalid_credentials" || code === "email_not_confirmed") {
      return code === "email_not_confirmed"
        ? t("auth.errEmailNotConfirmed")
        : mode === "login" ? t("auth.errInvalidCredentials") : t("auth.errCreateFailed");
    }
    if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) {
      return t("auth.errAlreadyExists");
    }
    if (code === "weak_password" || code === "password_too_short" || /password.{0,40}(weak|short|least|required|characters)/.test(message)) {
      return t("auth.errWeakPassword");
    }
    if (code === "signup_disabled" || message.includes("signups not allowed") || message.includes("signup is disabled")) {
      return t("auth.errSignupDisabled");
    }
    if (code === "over_email_send_rate_limit" || authErr.status === 429) {
      return t("auth.errRateLimit");
    }
    if (authErr.status === 0 || message.includes("network") || message.includes("fetch")) {
      return t("auth.errNetwork");
    }
  }

  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return mode === "login" ? t("auth.errInvalidCredentials") : t("auth.errCreateFailed");
  }
  if (normalized.includes("email not confirmed")) {
    return t("auth.errEmailNotConfirmed");
  }
  if (normalized.includes("user already registered") || normalized.includes("already been registered")) {
    return t("auth.errAlreadyExists");
  }
  if (normalized.includes("expired") || normalized.includes("otp") || normalized.includes("token") || normalized.includes("invalid grant")) {
    return t("auth.errInvalidGrant");
  }
  if (normalized.includes("network")) {
    return t("auth.errNetwork");
  }
  if (/password.{0,40}(weak|short|least|required|characters)/.test(normalized)) {
    return t("auth.errWeakPassword");
  }
  if (normalized.includes("signups not allowed") || normalized.includes("signup is disabled")) {
    return t("auth.errSignupDisabled");
  }
  if (normalized.includes("rate limit") || normalized.includes("security purposes") || normalized.includes("too many requests")) {
    return t("auth.errRateLimit");
  }
  if (normalized.includes("redirect") || normalized.includes("redirect_to") || normalized.includes("not allowed") || normalized.includes("invalid redirect")) {
    return t("auth.errRedirect");
  }

  return t("auth.errGeneric");
}

function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

export default function AuthPage() {
  const { lastAuthEvent } = useAuth();
  const { t } = useI18n();
  const inviteToken = new URLSearchParams(window.location.search).get("invite");
  const requestedMode = new URLSearchParams(window.location.search).get("mode");
  const [mode, setMode] = useState<AuthMode>(requestedMode === "signup" ? "signup" : "login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isRecoveryLink = useMemo(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get("type")?.toLowerCase() === "recovery" ||
      searchParams.get("type")?.toLowerCase() === "recovery" ||
      lastAuthEvent === "PASSWORD_RECOVERY"
    );
  }, [lastAuthEvent]);

  useEffect(() => {
    if (isRecoveryLink) {
      setMode("reset-password");
      setError(null);
      setMessage(t("auth.recoveryMessage"));
    }
  }, [isRecoveryLink, t]);

  useEffect(() => {
    if (!isRecoveryLink && requestedMode === "signup") setMode("signup");
  }, [isRecoveryLink, requestedMode]);

  const authRedirectUrl = inviteToken
    ? `${getAuthRedirectUrl()}?invite=${encodeURIComponent(inviteToken)}`
    : getAuthRedirectUrl();

  const switchMode = (next: AuthMode) => {
    if (mode === "reset-password" && next !== "reset-password") {
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
    }
    setMode(next);
    setError(null);
    setMessage(null);
    setCanResendConfirmation(false);
    setFullName("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const validateForm = (currentMode: AuthMode) => {
    if (currentMode === "signup" && !fullName.trim()) return t("auth.vNameMissing");
    if (currentMode !== "reset-password" && !EMAIL_PATTERN.test(email.trim())) return t("auth.vEmailInvalid");
    if (currentMode !== "forgot-password" && password.length < 6) return t("auth.vPasswordShort");
    if ((currentMode === "signup" || currentMode === "reset-password") && password !== confirmPassword) return t("auth.vPasswordsMismatch");
    return null;
  };

  const handleEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);
    setCanResendConfirmation(false);
    try {
      const validationError = validateForm(mode);
      if (validationError) { setError(validationError); return; }

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        return;
      }
      if (mode === "forgot-password") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: getAuthRedirectUrl() });
        if (resetError) throw resetError;
        setMessage(t("auth.msgResetSent"));
        return;
      }
      if (mode === "reset-password") {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setPassword(""); setConfirmPassword("");
        window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
        switchMode("login");
        setMessage(t("auth.msgPasswordUpdated"));
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: {
          emailRedirectTo: authRedirectUrl,
          data: { full_name: fullName.trim(), name: fullName.trim() },
        },
      });
      if (signUpError) throw signUpError;
      if (
        data.user &&
        Array.isArray((data.user as SupabaseUser & { identities?: unknown[] }).identities) &&
        ((data.user as SupabaseUser & { identities?: unknown[] }).identities?.length ?? 0) === 0
      ) {
        setError(t("auth.errAlreadyExists"));
        return;
      }
      if (!data.session) {
        setPassword(""); setFullName(""); setConfirmPassword("");
        setCanResendConfirmation(true);
        setMessage(t("auth.msgSignupConfirmSent"));
      } else {
        setMessage(t("auth.msgSignedIn"));
      }
    } catch (caughtError) {
      const authError = caughtError as { code?: string; message?: string };
      if (mode === "login" && (authError.code === "email_not_confirmed" || authError.message?.toLowerCase().includes("email not confirmed"))) {
        setCanResendConfirmation(true);
      }
      setError(mapAuthError(caughtError, mode, t));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    const normalizedEmail = email.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail) || resendingConfirmation) return;

    setResendingConfirmation(true);
    setError(null);
    setMessage(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
        options: { emailRedirectTo: authRedirectUrl },
      });
      if (resendError) throw resendError;
      setMessage(t("auth.msgResendSent"));
    } catch (caughtError) {
      setError(mapAuthError(caughtError, "signup", t));
    } finally {
      setResendingConfirmation(false);
    }
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setError(null);
    setMessage(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: authRedirectUrl },
    });
    if (oauthError) { setGoogleLoading(false); setError(mapAuthError(oauthError, "login", t)); return; }
    setTimeout(() => setGoogleLoading(false), 10_000);
  };

  const emailInvalid = error === t("auth.vEmailInvalid") || (mode === "login" && error === t("auth.errInvalidCredentials"));
  const nameInvalid = error === t("auth.vNameMissing");
  const passwordInvalid = error === t("auth.vPasswordShort") || error === t("auth.vPasswordsMismatch") || (mode === "login" && error === t("auth.errInvalidCredentials"));
  const confirmPasswordInvalid = error === t("auth.vPasswordsMismatch");

  const title =
    mode === "login" ? t("auth.titleLogin")
      : mode === "signup" ? t("auth.titleSignup")
        : mode === "forgot-password" ? t("auth.titleForgot")
          : t("auth.titleReset");

  const hint =
    mode === "login" ? t("auth.hintLogin")
      : mode === "signup" ? t("auth.hintSignup")
        : mode === "forgot-password" ? t("auth.hintForgot")
          : t("auth.hintReset");

  const submitLabel =
    mode === "login" ? t("auth.submitLogin")
      : mode === "signup" ? t("auth.submitSignup")
        : mode === "forgot-password" ? t("auth.submitForgot")
          : t("auth.submitReset");

  const isLoginOrSignup = mode === "login" || mode === "signup";
  const describedBy = "auth-feedback";

  return (
    <div className="landing-page flex min-h-dvh flex-col font-sans text-[hsl(var(--landing-slate))] selection:bg-[hsl(var(--landing-emerald)/0.2)]">
      <a
        href="#auth-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[hsl(var(--landing-card))] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[hsl(var(--landing-ink))] focus:shadow-lg"
      >
        {t("nav.skipToContent")}
      </a>

      <header className="landing-header sticky top-0 z-40 border-b border-[hsl(var(--landing-line))]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <BrandLockup href="/" />
          <div className="flex shrink-0 items-center gap-2">
            <InteractiveLocaleSwitch />
            <InteractiveThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="auth-main"
        tabIndex={-1}
        className="relative flex flex-1 items-center justify-center px-4 py-8 focus:outline-none sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,hsl(var(--landing-emerald)/0.07),transparent_60%)]"
        />

        <div className="relative grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,27rem)] lg:gap-16">
          <AuthBrandPanel />

          <Card className="landing-surface mx-auto w-full max-w-md rounded-[1.5rem] text-[hsl(var(--landing-ink))] lg:mx-0 lg:justify-self-end">
            <CardHeader className="space-y-4 p-5 pb-0 sm:p-7 sm:pb-0">
              <h1
                id="auth-title"
                className="landing-heading text-balance font-heading text-[1.7rem] font-semibold leading-[1.15] text-[hsl(var(--landing-ink))] sm:text-[1.85rem]"
              >
                {title}
              </h1>

              {isLoginOrSignup ? (
                <div
                  role="group"
                  aria-label={t("auth.modeSwitchLabel")}
                  className="grid grid-cols-2 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-1"
                >
                  {(["login", "signup"] as const).map((nextMode) => (
                    <button
                      key={nextMode}
                      type="button"
                      onClick={() => switchMode(nextMode)}
                      aria-pressed={mode === nextMode}
                      className={cn(
                        "min-h-11 rounded-lg px-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-paper-deep))] sm:text-sm",
                        mode === nextMode
                          ? "bg-[hsl(var(--landing-card))] text-[hsl(var(--landing-ink))] shadow-sm ring-1 ring-[hsl(var(--landing-line))]"
                          : "text-[hsl(var(--landing-muted))] hover:text-[hsl(var(--landing-ink))]",
                      )}
                    >
                      {nextMode === "login" ? t("auth.modeSignIn") : t("auth.modeCreate")}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="-ml-2 inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-2 text-sm font-semibold text-[hsl(var(--landing-muted))] transition-colors hover:bg-[hsl(var(--landing-card-soft))] hover:text-[hsl(var(--landing-ink))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {t("auth.backToSignIn")}
                </button>
              )}
            </CardHeader>

            <CardContent className="space-y-5 p-5 pt-5 sm:p-7 sm:pt-6">
              {inviteToken && isLoginOrSignup ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--landing-emerald)/0.25)] bg-[hsl(var(--landing-emerald-soft))] px-3.5 py-3 text-sm leading-6 text-[hsl(var(--landing-emerald-ink))]">
                  <MailPlus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{t("auth.inviteNote")}</p>
                </div>
              ) : null}

              {isLoginOrSignup ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className={authOutlineButtonClass}
                    onClick={handleGoogleAuth}
                    disabled={googleLoading}
                    aria-busy={googleLoading}
                  >
                    {googleLoading ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        {t("auth.googleRedirecting")}
                      </>
                    ) : (
                      <>
                        <GoogleLogo className="h-[18px] w-[18px]" />
                        {t("auth.google")}
                      </>
                    )}
                  </Button>

                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="h-px flex-1 bg-[hsl(var(--landing-line))]" />
                    <span className="text-xs font-medium text-[hsl(var(--landing-muted))]">
                      {t("auth.orUseEmail")}
                    </span>
                    <span aria-hidden="true" className="h-px flex-1 bg-[hsl(var(--landing-line))]" />
                  </div>
                </>
              ) : null}

              <form
                id="auth-form"
                className="space-y-4"
                onSubmit={handleEmailAuth}
                aria-busy={submitting}
                aria-labelledby="auth-title"
                aria-describedby={describedBy}
              >
                {mode === "signup" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-full-name" className="text-[hsl(var(--landing-ink))]">
                      {t("auth.nameLabel")}
                    </Label>
                    <div className="relative">
                      <User className={authFieldIconClass} aria-hidden="true" />
                      <AuthInput
                        id="auth-full-name"
                        type="text"
                        placeholder={t("auth.namePlaceholder")}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        required
                        autoComplete="name"
                        aria-invalid={nameInvalid}
                        aria-describedby={describedBy}
                        className={cn("pl-10 pr-3", nameInvalid && authFieldInvalidClass)}
                      />
                    </div>
                  </div>
                ) : null}

                {mode !== "reset-password" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-email" className="text-[hsl(var(--landing-ink))]">
                      {t("auth.emailLabel")}
                    </Label>
                    <div className="relative">
                      <Mail className={authFieldIconClass} aria-hidden="true" />
                      <AuthInput
                        id="auth-email"
                        type="email"
                        placeholder={t("auth.emailPlaceholder")}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        autoFocus={mode === "login" || mode === "forgot-password"}
                        aria-invalid={emailInvalid}
                        aria-describedby={describedBy}
                        className={cn("pl-10 pr-3", emailInvalid && authFieldInvalidClass)}
                      />
                    </div>
                  </div>
                ) : null}

                {mode !== "forgot-password" ? (
                  <PasswordField
                    id="auth-password"
                    label={mode === "reset-password" ? t("auth.newPasswordLabel") : t("auth.passwordLabel")}
                    value={password}
                    onChange={setPassword}
                    placeholder={mode === "reset-password" ? t("auth.newPasswordPlaceholder") : t("auth.passwordPlaceholder")}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    invalid={passwordInvalid}
                    describedBy={describedBy}
                    visible={showPassword}
                    onToggleVisibility={() => {
                      const next = !showPassword;
                      setShowPassword(next);
                      if (mode === "signup" || mode === "reset-password") setShowConfirmPassword(next);
                    }}
                    showStrength={mode === "signup" || mode === "reset-password"}
                    labelAction={
                      mode === "login" ? (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot-password")}
                          className={authInlineActionClass}
                        >
                          {t("auth.forgotPassword")}
                        </button>
                      ) : null
                    }
                  />
                ) : null}

                {(mode === "signup" || mode === "reset-password") ? (
                  <PasswordField
                    id="auth-confirm-password"
                    label={t("auth.confirmPasswordLabel")}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder={t("auth.confirmPasswordPlaceholder")}
                    autoComplete="new-password"
                    invalid={confirmPasswordInvalid}
                    describedBy={describedBy}
                    visible={showConfirmPassword}
                    onToggleVisibility={() => setShowConfirmPassword((value) => !value)}
                    visibilityLabels={{
                      show: t("auth.showConfirmPassword"),
                      hide: t("auth.hideConfirmPassword"),
                    }}
                  />
                ) : null}

                <AuthFeedback error={error} message={message} hint={hint} />

                {canResendConfirmation ? (
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(authOutlineButtonClass, "text-sm")}
                    onClick={() => void handleResendConfirmation()}
                    disabled={resendingConfirmation || !EMAIL_PATTERN.test(email.trim())}
                    aria-busy={resendingConfirmation}
                  >
                    {resendingConfirmation ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        {t("auth.resending")}
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        {t("auth.resendButton")}
                      </>
                    )}
                  </Button>
                ) : null}

                <Button
                  type="submit"
                  className={authPrimaryButtonClass}
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {t("auth.processing")}
                    </>
                  ) : submitLabel}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
