import type { Metadata } from "next";
import AuthPage from "@/components/auth/AuthPage";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <AuthPage title="Login" text="Log in to use our services">
      <LoginForm />
    </AuthPage>
  );
}
