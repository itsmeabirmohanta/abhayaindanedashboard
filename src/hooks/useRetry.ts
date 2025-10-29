import { useState, useCallback } from "react";

interface UseRetryOptions {
  maxRetries?: number;
  retryDelay?: number;
  onRetry?: (attempt: number) => void;
}

export const useRetry = <T,>(
  asyncFn: () => Promise<T>,
  options: UseRetryOptions = {}
) => {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    onRetry,
  } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const execute = useCallback(async (): Promise<T | null> => {
    setLoading(true);
    setError(null);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await asyncFn();
        setRetryCount(0);
        setLoading(false);
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        
        if (attempt < maxRetries) {
          setRetryCount(attempt + 1);
          onRetry?.(attempt + 1);
          
          // Exponential backoff
          const delay = retryDelay * Math.pow(2, attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        setError(error);
        setLoading(false);
        return null;
      }
    }

    setLoading(false);
    return null;
  }, [asyncFn, maxRetries, retryDelay, onRetry]);

  const reset = useCallback(() => {
    setError(null);
    setRetryCount(0);
  }, []);

  return {
    execute,
    loading,
    error,
    retryCount,
    reset,
  };
};

