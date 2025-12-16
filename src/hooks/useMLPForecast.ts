import { useState, useEffect, useCallback } from "react";
import { forecastTotalData } from "../api/forecastingService";
import type { ForecastResult } from "../api/forecastingService";

export interface UseMLPForecastReturn {
  forecast: ForecastResult | null;
  loading: boolean;
  error: string | null;
  refreshForecast: () => Promise<ForecastResult | null>;
}

/**
 * Custom hook to fetch and manage forecast data
 * @param yearsAhead Number of years to forecast ahead (default: 5)
 */
export const useMLPForecast = (
  yearsAhead: number = 5
): UseMLPForecastReturn => {
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await forecastTotalData(yearsAhead);
      setForecast(result);
      return result;
    } catch (err) {
      console.warn("Forecast error:", err);

      // Handle specific error cases
      if (err instanceof Error) {
        if (err.message.includes("Model not found")) {
          setError("No trained model found. Please train a model first.");
        } else if (err.message.includes("No total emigrant data")) {
          setError("No data available for forecasting.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Failed to load forecast. Please try again later.");
      }
      
      setForecast(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [yearsAhead]);

  // Initial load
  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  return {
    forecast,
    loading,
    error,
    refreshForecast: loadForecast,
  };
};
