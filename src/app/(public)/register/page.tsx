import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a LOOPWISE customer account to request doorstep recyclable waste pickups.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
