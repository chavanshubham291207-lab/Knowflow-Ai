import { useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/api';
import { HealthStatus } from '../types/health';

interface UseHealthResult {
  health: HealthStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useHealth(): UseHealthResult {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchHealthStatus()
      .then((data) => {
        if (!cancelled) {
          setHealth(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to reach backend');
          setHealth(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tick]);

  return {
    health,
    loading,
    error,
    refresh: () => setTick((prev) => prev + 1),
  };
}
