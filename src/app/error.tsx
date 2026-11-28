"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("Development Error Tracker:", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-[80vh] w-full flex-col items-center justify-center px-4 text-center">
      {/* Icon Badge Container */}
      <div className="relative flex items-center justify-center mb-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10 text-destructive border border-destructive/20 animate-pulse">
          <AlertTriangle className="h-10 w-10" />
        </div>
      </div>

      {/* Title */}
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl text-foreground">
        Something Went Wrong!
      </h1>

      {/* Safe & Generic Description (Never exposing error.message) */}
      <p className="max-w-125 text-sm text-muted-foreground sm:text-base mt-2">
        An unexpected error occurred while processing your request. Please try
        again or return to the home page.
      </p>

      {/* Secure Digest Hash (Safe for users, useful for internal tracking) */}
      {error.digest && (
        <div className="mt-3 rounded-md bg-muted px-3 py-1 font-mono text-xs text-muted-foreground border">
          Ref Code: {error.digest}
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
        {/* Try Again / Re-render Page */}
        <Button
          onClick={() => reset()}
          variant="default"
          size="lg"
          className="w-full sm:w-auto gap-2"
        >
          <RotateCcw className="h-4 w-4" />
          Try Again
        </Button>

        {/* Back to Home */}
        <Button
          asChild
          variant="outline"
          size="lg"
          className="w-full sm:w-auto gap-2"
        >
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
