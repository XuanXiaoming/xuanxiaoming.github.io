import type { Metadata } from "next";
import { Suspense } from "react";
import AuthCallback from "@/components/AuthCallback";

export const metadata: Metadata = {
  title: "作者登录",
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallback />
    </Suspense>
  );
}
