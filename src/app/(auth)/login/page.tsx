"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { FormField } from "@/components/shared/form-field";
import { loginSchema, type LoginValues } from "@/types/schemas";
import { isDemoMode } from "@/lib/env";
import { useAppStore } from "@/store/use-app-store";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { demoUserForEmail, demoUserForRole } from "@/services/demo-session";
import { loginWithPassword } from "@/services/auth-client";
import { BrandMark } from "@/components/shared/brand-mark";
import { LoginMethodPicker } from "@/components/shared/login-method-picker";
import { DemoAccountChips } from "@/components/shared/demo-account-chips";
import {
  loginMethods,
  methodForRole,
  type LoginMethodId,
} from "@/lib/login-methods";

/** The role a method signs in with by default: its first configured role. */
const primaryRoleFor = (method: LoginMethodId) =>
  loginMethods.find((entry) => entry.id === method)?.roleIds[0] ?? "admin";

export default function LoginPage() {
  const router = useRouter();
  const lastDemoRole = useAppStore((state) => state.lastDemoRole);
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<LoginMethodId>(() =>
    methodForRole(lastDemoRole ?? "admin"),
  );
  const signIn = useAppStore((state) => state.signIn);
  const setCompanyId = useAppStore((state) => state.setCompanyId);
  const setBranchId = useAppStore((state) => state.setBranchId);
  // Demo mode pre-fills the selected method's account; live mode starts empty.
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: isDemoMode
      ? {
          email: demoUserForRole(primaryRoleFor(method))?.email ?? "",
          password: "demo123",
        }
      : { email: "", password: "" },
  });

  /** Method tabs only prefill credentials; the typed email picks the account. */
  const selectMethod = (next: LoginMethodId) => {
    setMethod(next);
    form.setValue("email", demoUserForRole(primaryRoleFor(next))?.email ?? "");
    form.setValue("password", "demo123");
  };

  const submit = form.handleSubmit(async (values) => {
    if (isDemoMode) {
      // Demo sign-in mirrors the backend: the typed email picks the account.
      const user = demoUserForEmail(values.email);
      if (!user) {
        toast.error(messages.auth.userNotConfigured);
        return;
      }
      signIn(user.id);
      if (user.companyAccess.length === 1)
        setCompanyId(user.companyAccess[0] ?? null);
      if (user.branchAccess.length === 1)
        setBranchId(user.branchAccess[0] ?? null);
      useAppStore.setState({ lastDemoRole: user.roleId });
      toast.success(`${messages.auth.signedInAs} ${user.name}`, {
        description: user.email,
      });
      router.replace("/dashboard");
      return;
    }
    // Real backend: username/password against the /v1 auth API; the JWT comes
    // back as an httpOnly cookie. Problem details (403/404/422) surface here.
    setSubmitting(true);
    try {
      const user = await loginWithPassword(values.email, values.password);
      useAppStore.getState().startSession(user);
      if (user.companyAccess.length === 1)
        setCompanyId(user.companyAccess[0] ?? null);
      if (user.branchAccess.length === 1)
        setBranchId(user.branchAccess[0] ?? null);
      toast.success(`${messages.auth.signedInAs} ${user.name}`, {
        description: user.email,
      });
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : messages.auth.signInFailed,
      );
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="bg-auth-panel relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="bg-accent/20 absolute -top-28 -right-32 size-[30rem] rounded-full blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3">
          <BrandMark className="size-11" />
          <div>
            <p className="font-semibold">{messages.brand}</p>
            <p className="text-xs text-white/55">
              {messages.auth.internalWorkspace}
            </p>
          </div>
        </div>
        <div className="relative max-w-xl">
          <p className="text-auth-accent mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
            {messages.auth.eyebrow}
          </p>
          <h1 className="text-5xl leading-[1.04] font-semibold tracking-[-0.05em] xl:text-6xl">
            {messages.auth.sideTitle}{" "}
            <span className="text-white/50">{messages.auth.sideSubtitle}</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-white/60">
            {messages.auth.sideDescription}
          </p>
        </div>
        <p className="relative text-xs text-white/45">{messages.auth.demo}</p>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <BrandMark />
              <span className="font-semibold">{messages.brand}</span>
            </div>
          </div>
          <Card className="bg-card rounded-[2rem] border-transparent p-2 shadow-[var(--shadow-lift)]">
            <CardHeader className="px-6 pt-7 sm:px-8">
              <p className="text-brand-ink text-xs font-semibold tracking-[0.17em] uppercase">
                {messages.appTitle}
              </p>
              <CardTitle className="mt-2 text-3xl tracking-[-0.04em]">
                {messages.auth.title}
              </CardTitle>
              <CardDescription>{messages.auth.description}</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-7 sm:px-8">
              <form method="post" onSubmit={submit} className="space-y-5">
                <FormField
                  control={form.control}
                  name="email"
                  label={messages.auth.email}
                  type="email"
                  placeholder="name@tpgroup.in"
                />
                <FormField
                  control={form.control}
                  name="password"
                  label={messages.auth.password}
                  type="password"
                  placeholder={messages.auth.enterPassword}
                />
                {isDemoMode ? (
                  <LoginMethodPicker value={method} onChange={selectMethod} />
                ) : null}
                <Button type="submit" className="w-full" disabled={submitting}>
                  <icons.LogIn className="size-4" aria-hidden="true" />
                  {isDemoMode
                    ? messages.auth.signInButton
                    : messages.auth.signInAction}
                </Button>
              </form>
              {isDemoMode ? (
                <div className="mt-5">
                  <DemoAccountChips
                    onPick={(email) => {
                      form.setValue("email", email);
                      form.setValue("password", "demo123");
                    }}
                  />
                </div>
              ) : null}
              <div className="bg-muted text-muted-foreground mt-6 flex items-start gap-3 rounded-2xl p-4 text-xs leading-5">
                <icons.ShieldCheck
                  className="text-success mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>
                  {isDemoMode
                    ? messages.auth.demoNotice
                    : messages.auth.liveNotice}
                </p>
              </div>
            </CardContent>
          </Card>
          <p className="text-muted-foreground mt-5 text-center text-[11px]">
            {messages.auth.help}
          </p>
        </div>
      </section>
    </main>
  );
}
