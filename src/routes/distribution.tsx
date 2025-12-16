import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ResponsiveLine } from "@nivo/line";
import { useDistributionData } from "../hooks/useDistributionData";

export const Route = createFileRoute("/distribution")({
  component: DistributionCharts,
});

function DistributionCharts() {
  const [selectedYear, setSelectedYear] = useState<number>(2020);
  const { distributionData, loading, error, years, statistics } =
    useDistributionData(selectedYear);

  const countryDensityData = useMemo(() => {
    return distributionData.slice(0, 5).map((series) => ({
      id: series.id,
      data: series.data.map((point) => ({
        x: point.x,
        y: point.y,
      })),
    }));
  }, [distributionData]);

  if (loading) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading distribution data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-red-500">Error loading data: {error}</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-black mb-2">
            Distribution Density Plots
          </h1>
          <p className="text-[#333333] text-lg">
            Visualize country distribution patterns using density curves
          </p>
        </div>

        {/* Filters */}
        <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8] mb-6">
          <h2 className="text-xl font-semibold text-black mb-4">Filters</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#333333] mb-2">
                Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full p-3 rounded-lg bg-white border border-[#9DE6B8] text-black"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <p className="text-sm text-[#333333]">
                Select a year to view the country distribution for that period.
              </p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-6 mb-6">
          <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8]">
            <h2 className="text-xl font-semibold text-black mb-4">
              Country Distribution Density Over Time
            </h2>

            <div className="h-96">
              <ResponsiveLine
                data={countryDensityData}
                margin={{ top: 50, right: 180, bottom: 70, left: 80 }}
                xScale={{ type: "linear", min: 1960, max: 2040 }}
                yScale={{ type: "linear", min: "auto", max: "auto" }}
                curve="monotoneX"
                axisBottom={{
                  tickSize: 5,
                  tickPadding: 10,
                  legend: "Year",
                  legendOffset: 50,
                  legendPosition: "middle",
                }}
                axisLeft={{
                  tickSize: 5,
                  tickPadding: 10,
                  legend: "Count",
                  legendOffset: -60,
                  legendPosition: "middle",
                }}
                enablePoints={false}
                enableArea
                areaOpacity={0.15}
                colors={{ scheme: "nivo" }}
                lineWidth={3}
                enableGridX={false}
                enableGridY
                gridYValues={5}
                theme={{
                  axis: {
                    ticks: {
                      text: { fill: "#374151" },
                    },
                    legend: {
                      text: { fill: "#374151" },
                    },
                  },
                  grid: {
                    line: {
                      stroke: "#9DE6B8",
                    },
                  },
                  legends: {
                    text: {
                      fill: "#374151",
                    },
                  },
                }}
                legends={[
                  {
                    anchor: "bottom-right",
                    direction: "column",
                    translateX: 140,
                    itemWidth: 120,
                    itemHeight: 20,
                    symbolSize: 12,
                  },
                ]}
                useMesh
              />
            </div>
          </div>
        </div>

        {/* Statistical Summary */}
        <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8]">
          <h3 className="text-lg font-semibold text-black mb-4">
            Distribution Statistics
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-sm text-[#333333]">Mean</p>
              <p className="text-2xl font-bold text-black">
                {statistics.mean.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Median</p>
              <p className="text-2xl font-bold text-black">
                {statistics.median.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Standard Deviation</p>
              <p className="text-2xl font-bold text-black">
                {statistics.standardDeviation.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Range</p>
              <p className="text-2xl font-bold text-black">
                {statistics.range.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default DistributionCharts;
