import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ResponsivePie } from "@nivo/pie";
import { useCompositionData } from "../hooks/useCompositionData";

export const Route = createFileRoute("/composition")({
  component: CompositionCharts,
});

function CompositionCharts() {
  const [selectedYear, setSelectedYear] = useState<number>(2020);
  const {
    destinationData,
    ageGroupData,
    civilStatusData,
    loading,
    error,
    years,
  } = useCompositionData(selectedYear);

  if (loading) {
    return (
      <div className="p-6 min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading composition data...</p>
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
    // 🌿 Neutral background
    <div className="p-6 min-h-screen bg-gray-50 font-sans">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black mb-1">
            Composition Charts
          </h1>
          <p className="text-gray-600">
            View data composition and proportions across different categories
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

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

          {/* Destination Countries */}
          <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Destination Countries Distribution ({selectedYear})
            </h2>

            <div className="h-80 bg-white rounded-lg p-4">
              <ResponsivePie
                data={destinationData}
                margin={{ top: 40, right: 80, bottom: 80, left: 80 }}
                innerRadius={0.5}
                padAngle={0.7}
                cornerRadius={3}
                activeOuterRadiusOffset={8}
                borderWidth={1}
                borderColor={{ from: "color", modifiers: [["darker", 0.2]] }}
                arcLinkLabelsSkipAngle={10}
                arcLinkLabelsTextColor="#000"
                arcLinkLabelsThickness={2}
                arcLinkLabelsColor={{ from: "color" }}
                arcLabelsSkipAngle={10}
                arcLabelsTextColor={{
                  from: "color",
                  modifiers: [["darker", 2]],
                }}
                legends={[
                  {
                    anchor: "bottom",
                    direction: "row",
                    translateY: 56,
                    itemWidth: 100,
                    itemHeight: 18,
                    itemTextColor: "#000",
                    symbolSize: 18,
                  },
                ]}
              />
            </div>
          </div>

          {/* Age Groups */}
          <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Age Groups Distribution ({selectedYear})
            </h2>

            <div className="h-80 bg-white rounded-lg p-4">
              <ResponsivePie
                data={ageGroupData}
                margin={{ top: 40, right: 80, bottom: 80, left: 80 }}
                innerRadius={0.5}
                padAngle={0.7}
                cornerRadius={3}
                activeOuterRadiusOffset={8}
                borderWidth={1}
                borderColor={{ from: "color", modifiers: [["darker", 0.2]] }}
                arcLinkLabelsSkipAngle={10}
                arcLinkLabelsTextColor="#000"
                arcLinkLabelsThickness={2}
                arcLinkLabelsColor={{ from: "color" }}
                arcLabelsSkipAngle={10}
                arcLabelsTextColor={{
                  from: "color",
                  modifiers: [["darker", 2]],
                }}
                legends={[
                  {
                    anchor: "bottom",
                    direction: "row",
                    translateY: 56,
                    itemWidth: 100,
                    itemHeight: 18,
                    itemTextColor: "#000",
                    symbolSize: 18,
                  },
                ]}
              />
            </div>
          </div>

          {/* Civil Status */}
          <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Civil Status Distribution ({selectedYear})
            </h2>

            <div className="h-80 bg-white rounded-lg p-4">
              <ResponsivePie
                data={civilStatusData}
                margin={{ top: 40, right: 80, bottom: 80, left: 80 }}
                innerRadius={0.5}
                padAngle={0.7}
                cornerRadius={3}
                activeOuterRadiusOffset={8}
                borderWidth={1}
                borderColor={{ from: "color", modifiers: [["darker", 0.2]] }}
                arcLinkLabelsSkipAngle={10}
                arcLinkLabelsTextColor="#000"
                arcLinkLabelsThickness={2}
                arcLinkLabelsColor={{ from: "color" }}
                arcLabelsSkipAngle={10}
                arcLabelsTextColor={{
                  from: "color",
                  modifiers: [["darker", 2]],
                }}
                legends={[
                  {
                    anchor: "bottom",
                    direction: "row",
                    translateY: 56,
                    itemWidth: 100,
                    itemHeight: 18,
                    itemTextColor: "#000",
                    symbolSize: 18,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Data Summary */}
        <div className="bg-green-100 rounded-xl p-6 border border-green-300 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Composition Summary
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              ["Total Destinations", destinationData.length],
              ["Age Groups", ageGroupData.length],
              ["Civil Statuses", civilStatusData.length],
              ["Top Destination", destinationData[0]?.label ?? "N/A"],
              ["Most Common Status", civilStatusData[0]?.label ?? "N/A"],
            ].map(([label, value]) => (
              <div key={label} className="bg-white rounded-lg p-4 text-center">
                <p className="text-sm text-gray-600">{label}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default CompositionCharts;
