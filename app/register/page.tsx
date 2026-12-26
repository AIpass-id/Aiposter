import type { Metadata } from "next";
import AuthPage from "@/components/auth/AuthPage";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <AuthPage title="Create account" text="Register for free to make and save posters">
      <LoginForm register />
    </AuthPage>
  );
}
