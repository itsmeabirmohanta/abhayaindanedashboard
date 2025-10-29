import { useCallback } from "react";
import { toast } from "sonner";

interface ErrorHandlerOptions {
  showToast?: boolean;
  fallbackMessage?: string;
  logError?: boolean;
}

export const useErrorHandler = () => {
  const handleError = useCallback(
    (
      error: unknown,
      options: ErrorHandlerOptions = {}
    ): string => {
      const {
        showToast = true,
        fallbackMessage = "An unexpected error occurred",
        logError = true,
      } = options;

      let errorMessage = fallbackMessage;

      // Extract error message from various error types
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "string") {
        errorMessage = error;
      } else if (error && typeof error === "object" && "message" in error) {
        errorMessage = String((error as any).message);
      }

      // Log error in development
      if (logError) {
        console.error("Error handled:", error);
      }

      // Show toast notification
      if (showToast) {
        toast.error(errorMessage);
      }

      return errorMessage;
    },
    []
  );

  const handleAsyncError = useCallback(
    async <T,>(
      asyncFn: () => Promise<T>,
      options: ErrorHandlerOptions = {}
    ): Promise<T | null> => {
      try {
        return await asyncFn();
      } catch (error) {
        handleError(error, options);
        return null;
      }
    },
    [handleError]
  );

  return {
    handleError,
    handleAsyncError,
  };
};

