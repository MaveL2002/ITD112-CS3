import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ResponsiveBar } from "@nivo/bar";
import { useComparisonData } from "../hooks/useComparisonData";

export type ComparisonData = {
  country: string;
  emigrants: number;
  [key: string]: string | number;
};

export const Route = createFileRoute("/comparison")({
  component: ComparisonCharts,
});

function ComparisonCharts() {
  const [selectedYear, setSelectedYear] = useState<number>(2020);
  const { data, loading, error, years } = useComparisonData(selectedYear);

  if (loading) {
    return (
      <div className="p-6 min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading comparison data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 min-h-screen flex items-center justify-center">
        <p className="text-red-500">Error loading data: {error}</p>
      </div>
    );
  }

  return (
    // 🌿 Neutral page background
    <div className="p-6 min-h-screen bg-gray-50 font-sans">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black mb-1">
            Comparison Charts
          </h1>
          <p className="text-gray-600">
            Compare emigrant data across different countries and years
          </p>
        </div>

        {/* Filters */}
        <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-2">
                Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full p-3 rounded-lg border border-green-300 bg-white text-gray-900 focus:ring-green-500 focus:border-green-500"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Top Countries by Emigrants ({selectedYear})
          </h2>

          <div className="h-[500px] bg-white rounded-lg p-4">
            <ResponsiveBar
              data={data}
              keys={["emigrants"]}
              indexBy="country"
              margin={{ top: 50, right: 130, bottom: 140, left: 60 }}
              padding={0.3}
              valueScale={{ type: "linear" }}
              indexScale={{ type: "band", round: true }}
              colors={{ scheme: "nivo" }}
              borderColor={{
                from: "color",
                modifiers: [["darker", 1.6]],
              }}
              theme={{
                axis: {
                  legend: {
                    text: { fontSize: 14, fontWeight: 600 },
                  },
                },
                grid: {
                  line: { stroke: "#d1d5db", strokeWidth: 1 },
                },
              }}
              axisBottom={{
                tickRotation: -45,
                legend: "Country",
                legendPosition: "middle",
                legendOffset: 80,
              }}
              axisLeft={{
                legend: "Number of Emigrants",
                legendPosition: "middle",
                legendOffset: -50,
              }}
              labelSkipWidth={12}
              labelSkipHeight={12}
              role="application"
              ariaLabel="Emigrants comparison chart"
            />
          </div>
        </div>

        {/* Data Summary */}
        <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Data Summary
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600">Total Countries</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.length}
              </p>
            </div>

            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600">Total Emigrants</p>
              <p className="text-2xl font-bold text-gray-900">
                {data
                  .reduce((sum, item) => sum + item.emigrants, 0)
                  .toLocaleString()}
              </p>
            </div>

            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600">Top Country</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.length > 0 ? data[0].country : "N/A"}
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default ComparisonCharts;
