"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/common/PageWrapper";

/**
 * Client-side 404 Not Found UI
 * Displays a Lottie illustration and safe navigation actions.
 */
export default function NotFoundContent() {
  const router = useRouter();

  const handleGoBack = () => {
    // Fall back to homepage if the user landed directly on a 404 in a new tab
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <PageWrapper className="flex min-h-[85vh] w-full flex-col items-center justify-center px-6 py-12 text-center">
      {/* Lottie 404 Animation */}
      <div className="relative mb-4 flex aspect-square w-full max-w-65 items-center justify-center sm:max-w-[320px]">
        <DotLottieReact
          src="/animations/404-page-not-found.lottie"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {/* Heading & Error Message */}
      <div className="mx-auto max-w-md space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Page not found
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
      </div>

      {/* Navigation Action Buttons */}
      <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
        <Button
          asChild
          variant="default"
          size="default"
          className="w-full gap-2 font-medium shadow-sm sm:w-auto"
        >
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={handleGoBack}
          className="w-full gap-2 font-medium sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          Go Back
        </Button>
      </div>
    </PageWrapper>
  );
}
