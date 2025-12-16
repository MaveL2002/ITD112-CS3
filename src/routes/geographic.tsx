import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import ChoroplethMap from "../components/charts/choroplethMap";
import PHOriginChoropleth from "../components/charts/originChoropleth";
import { useDashboardStats } from "../hooks/useDashboardStats";
import { useComparisonData } from "../hooks/useComparisonData";

export const Route = createFileRoute("/geographic")({
  component: GeographicVisualization,
});

const choroplethComponents = {
  destination: <ChoroplethMap />,
  origin: <PHOriginChoropleth />,
};

type ChoroplethKey = keyof typeof choroplethComponents;

function GeographicVisualization() {
  const [selectedMap, setSelectedMap] =
    useState<ChoroplethKey>("destination");

  const stats = useDashboardStats();
  const { data: topDestinations } = useComparisonData();

  const topFour = useMemo(
    () => topDestinations.slice(0, 4),
    [topDestinations]
  );

  return (
    // Montserrat applied globally via font-sans
    <div className="bg-green-100 min-h-screen font-sans">
      {/* 🔝 TOP NAVIGATION BAR */}
      <div className="p-4 bg-green-200 shadow-md border-b border-green-300">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between">
          {/* Title */}
          <div className="mb-4 md:mb-0">
            <h1 className="text-xl font-bold text-gray-900">
              Geographic Visualization
            </h1>
            <p className="text-sm text-black">
              Filipino Emigrant Data by Location
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Map Type Selector */}
            <div className="flex-1">
              <label className="block text-xs font-medium text-black mb-1">
                Map Type
              </label>
              <select
                value={selectedMap}
                onChange={(e) =>
                  setSelectedMap(e.target.value as ChoroplethKey)
                }
                className="w-full p-2 border border-green-300 rounded-lg shadow-sm focus:ring-green-500 focus:border-green-500 bg-white text-sm text-gray-900"
              >
                <option value="destination">
                  Destination Countries
                </option>
                <option value="origin">
                  Origin Provinces
                </option>
              </select>
            </div>

            {/* Year Selector */}
            <div className="flex-1">
              <label className="block text-xs font-medium text-black mb-1">
                Data Year
              </label>
              <select className="w-full p-2 border border-green-300 rounded-lg bg-white focus:ring-green-500 focus:border-green-500 text-sm text-gray-900">
                <option value="2020">2020</option>
                <option value="2019">2019</option>
                <option value="2018">2018</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      {/* 🔚 END TOP BAR */}

      <div className="max-w-7xl mx-auto p-6">
        {/* Map Description */}
        <div className="bg-green-200 rounded-lg p-6 border border-green-300 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {selectedMap === "destination"
              ? "Destination Countries Map"
              : "Origin Provinces Map"}
          </h3>

          <p className="text-black mb-4">
            {selectedMap === "destination"
              ? "This map shows the distribution of Filipino emigrants across different destination countries. Darker colors indicate higher numbers of emigrants."
              : "This map shows the distribution of Filipino emigrants by their origin provinces within the Philippines. Darker colors indicate higher numbers of emigrants from that region."}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-800">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                Map Features:
              </h4>
              <ul className="list-disc list-inside space-y-1">
                <li>Interactive hover tooltips</li>
                <li>Color-coded data visualization</li>
                <li>Responsive design</li>
                <li>Real-time data updates</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                Data Source:
              </h4>
              <ul className="list-disc list-inside space-y-1">
                <li>Firebase Firestore Database</li>
                <li>CSV file uploads</li>
                <li>Real-time synchronization</li>
                <li>Multi-year data support</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Section Title */}
        <h2 className="text-2xl font-bold text-black mb-4">
          Emigrant Destination of Filipinos by Country in 2013
        </h2>

        {/* Map Display */}
        <div className="bg-green-200 rounded-lg p-6 border border-green-300">
          <div className="bg-white rounded-lg p-4">
            {choroplethComponents[selectedMap]}
          </div>
        </div>

        {/* Statistics + Top Destinations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Map Statistics */}
          <div className="bg-green-200 rounded-lg p-6 border border-green-300">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Map Statistics
            </h3>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-black">
                  Total Countries Covered
                </span>
                <span className="font-semibold text-gray-900">
                  {stats.isLoading ? "—" : stats.totalCountries}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-black">
                  Philippine Provinces
                </span>
                <span className="font-semibold text-gray-900">
                  {stats.isLoading ? "—" : stats.totalProvinces}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-black">
                  Data Years Available
                </span>
                <span className="font-semibold text-gray-900">
                  {stats.isLoading ? "—" : stats.dataYears}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-black">
                  Total Emigrants Tracked
                </span>
                <span className="font-semibold text-gray-900">
                  {stats.isLoading
                    ? "—"
                    : `${stats.totalEmigrants}M`}
                </span>
              </div>
            </div>
          </div>

          {/* Top Destinations */}
          <div className="bg-green-200 rounded-lg p-6 border border-green-300">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Top Destinations
            </h3>

            <div className="space-y-3">
              {topFour.length === 0 ? (
                <p className="text-gray-800">
                  No data available
                </p>
              ) : (
                topFour.map((item) => (
                  <div
                    key={item.country}
                    className="flex justify-between"
                  >
                    <span className="text-black">
                      {item.country}
                    </span>
                    <span className="font-semibold text-gray-900">
                      {item.emigrants.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GeographicVisualization;
