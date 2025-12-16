import { createFileRoute } from "@tanstack/react-router"
import { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { useMLPForecast } from "../hooks/useMLPForecast";
import { AiOutlineLineChart, AiOutlineLoading3Quarters } from "react-icons/ai";
import { Link } from "@tanstack/react-router";

// ================= CHART SETUP =================
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// ================= COMPONENT =================
function MLPForecasting() {
  const [yearsAhead, setYearsAhead] = useState(5);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const {
    forecast,
    loading,
    error,
    refreshForecast,
  } = useMLPForecast(yearsAhead);

  // Update last updated time when forecast changes
  useEffect(() => {
    if (forecast) {
      setLastUpdated(new Date().toLocaleString());
    }
  }, [forecast]);

  // ================= CHART DATA =================
  const chartData = forecast
    ? {
        labels: [
          ...forecast.historicalYears,
          ...forecast.forecastYears,
        ],
        datasets: [
          {
            label: "Historical Data",
            data: [
              ...forecast.historicalValues,
              ...Array(forecast.forecastValues.length).fill(null),
            ],
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59, 130, 246, 0.2)",
            borderWidth: 2,
            tension: 0.3,
            pointRadius: 3,
          },
          {
            label: "Forecast",
            data: [
              ...Array(forecast.historicalValues.length - 1).fill(null),
              forecast.historicalValues[forecast.historicalValues.length - 1],
              ...forecast.forecastValues,
            ],
            borderColor: "#10b981",
            backgroundColor: "rgba(16, 185, 129, 0.2)",
            borderWidth: 2,
            borderDash: [5, 5],
            tension: 0.3,
            pointRadius: 3,
          },
        ],
      }
    : null;

  // ================= RENDER =================
  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <div className="inline-flex rounded-md bg-white shadow-sm border border-gray-200 overflow-hidden">
            <Link
              to="/training"
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Training
            </Link>
            <Link
              to="/forecasting"
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white"
            >
              Forecasting
            </Link>
          </div>
        </div>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <AiOutlineLineChart className="text-blue-600" />
            Emigration Forecast
          </h1>
          <Link
            to="/training"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Train New Model
          </Link>
        </div>

        {/* Controls */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-6">
          <div className="mt-0 pt-0">
            <h3 className="text-sm font-medium text-gray-900 mb-2">Model Performance</h3>
            <div className="flex flex-wrap gap-3 items-stretch">
              {forecast?.modelMetrics && (
                <>
                  <div className="bg-gray-50 p-3 rounded-md w-full sm:w-auto sm:min-w-[200px] sm:max-w-[220px]">
                    <p className="text-sm font-medium text-gray-500">Mean Squared Error</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {forecast.modelMetrics.mse.toExponential(2)}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md w-full sm:w-auto sm:min-w-[200px] sm:max-w-[200px]">
                    <p className="text-sm font-medium text-gray-500">Loss</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {forecast.modelMetrics.loss.toExponential(2)}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md w-full sm:w-auto sm:min-w-[200px] sm:max-w-[220px]">
                    <p className="text-sm font-medium text-gray-500">Lookback Steps</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {forecast.lookbackSteps}
                    </p>
                  </div>
                </>
              )}

              <div className="bg-gray-50 p-3 rounded-md w-full sm:w-auto sm:min-w-[260px] sm:max-w-[320px] flex flex-col justify-between">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
                    Years Ahead:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={yearsAhead}
                      onChange={(e) => setYearsAhead(Math.min(10, Math.max(1, Number(e.target.value))))}
                      className="border rounded px-3 py-2 w-20 text-center"
                    />
                    <button
                      onClick={refreshForecast}
                      disabled={loading}
                      className="px-3 py-2 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <AiOutlineLoading3Quarters className="animate-spin" />
                          <span>Refreshing...</span>
                        </>
                      ) : (
                        <span>Refresh</span>
                      )}
                    </button>
                  </div>
                </div>

                {lastUpdated && (
                  <p className="text-xs text-gray-500 mt-2">
                    Last updated: {lastUpdated}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {loading && !forecast && (
          <div className="flex items-center justify-center p-8 bg-white rounded-lg shadow">
            <AiOutlineLoading3Quarters className="animate-spin text-blue-600 text-2xl mr-2" />
            <p className="text-gray-700">Loading forecast data...</p>
          </div>
        )}

        {error && (
          <div className="p-4 mb-6 bg-red-50 border-l-4 border-red-500">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">
                  {error}
                </p>
                <div className="mt-2">
                  <Link
                    to="/training"
                    className="text-sm font-medium text-red-700 hover:text-red-600 transition-colors"
                  >
                    Train a new model <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chart */}
        {chartData && (
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Emigration Forecast</h2>
              <p className="text-sm text-gray-600">
                Historical data and {yearsAhead}-year forecast of Filipino emigrants
              </p>
            </div>
            
            <div className="h-96">
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: {
                    mode: 'index',
                    intersect: false,
                  },
                  plugins: {
                    legend: { 
                      position: 'top',
                      labels: {
                        usePointStyle: true,
                        padding: 20,
                      }
                    },
                    tooltip: {
                      mode: 'index',
                      intersect: false,
                      callbacks: {
                        label: function(context) {
                          let label = context.dataset.label || '';
                          if (label) {
                            label += ': ';
                          }
                          if (context.parsed.y !== null) {
                            label += new Intl.NumberFormat('en-US').format(context.parsed.y);
                          }
                          return label;
                        }
                      }
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: function(value) {
                          return new Intl.NumberFormat('en-US', {
                            notation: 'compact',
                            compactDisplay: 'short'
                          }).format(value);
                        }
                      },
                      title: {
                        display: true,
                        text: 'Number of Emigrants',
                        font: {
                          weight: 'bold'
                        }
                      }
                    },
                    x: {
                      title: {
                        display: true,
                        text: 'Year',
                        font: {
                          weight: 'bold'
                        }
                      }
                    }
                  },
                }}
              />
            </div>

            {forecast && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-900">Data Table</h3>
                  <button
                    type="button"
                    onClick={() => setShowTable((s) => !s)}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white hover:bg-gray-50"
                  >
                    <span>{showTable ? 'Hide Table' : 'Show Table'}</span>
                    <svg
                      className={`w-4 h-4 transition-transform ${showTable ? 'rotate-180' : ''}`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>

                {showTable && (
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Year
                        </th>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Emigrants
                        </th>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          % Change
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {[...forecast.historicalYears, ...forecast.forecastYears].map((year, idx) => {
                        const isHistorical = idx < forecast.historicalYears.length;
                        const historicalValue = isHistorical ? forecast.historicalValues[idx] : null;
                        const forecastValue = isHistorical
                          ? null
                          : forecast.forecastValues[idx - forecast.historicalYears.length];
                        const total = historicalValue ?? forecastValue;

                        const prevTotal = (() => {
                          if (idx <= 0) return null;
                          const prevIsHistorical = (idx - 1) < forecast.historicalYears.length;
                          const prevHistorical = prevIsHistorical ? forecast.historicalValues[idx - 1] : null;
                          const prevForecast = prevIsHistorical
                            ? null
                            : forecast.forecastValues[(idx - 1) - forecast.historicalYears.length];
                          return prevHistorical ?? prevForecast;
                        })();

                        const formatNumber = (v: number | null) => {
                          if (v === null || v === undefined) return "";
                          return new Intl.NumberFormat("en-US").format(v);
                        };

                        const change = (() => {
                          if (prevTotal === null || prevTotal === undefined) return null;
                          if (total === null || total === undefined) return null;
                          if (!Number.isFinite(prevTotal) || prevTotal === 0) return null;
                          const pct = ((total - prevTotal) / prevTotal) * 100;
                          if (!Number.isFinite(pct)) return null;
                          return pct;
                        })();

                        const formatPct = (v: number | null) => {
                          if (v === null || v === undefined) return "";
                          const sign = v > 0 ? "+" : "";
                          return `${sign}${v.toFixed(2)}%`;
                        };

                        const changeClass = (() => {
                          if (change === null) return 'text-gray-500';
                          if (change > 0) return 'text-green-700 font-medium';
                          if (change < 0) return 'text-red-600 font-medium';
                          return 'text-gray-700';
                        })();

                        return (
                          <tr key={year}>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{year}</td>
                            <td className={`px-4 py-3 text-sm ${isHistorical ? 'text-gray-900' : 'text-green-700 font-medium'}`}>{formatNumber(total)}</td>
                            <td className={`px-4 py-3 text-sm ${changeClass}`}>{formatPct(change)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* No Forecast Data */}
        {!loading && !forecast && !error && (
          <div className="bg-white p-8 rounded-lg shadow text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100">
              <AiOutlineLineChart className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="mt-2 text-lg font-medium text-gray-900">No forecast available</h3>
            <p className="mt-1 text-gray-500">
              You need to train a model first to see the forecast.
            </p>
            <div className="mt-6">
              <Link
                to="/training"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <AiOutlineRobot className="-ml-1 mr-2 h-5 w-5" />
                Train New Model
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ================= ROUTE =================
export const Route = createFileRoute("/forecasting")({
  component: MLPForecasting,
});
