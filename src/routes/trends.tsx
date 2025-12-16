import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ResponsiveLine } from "@nivo/line";
import {
  ResponsiveContainer,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Bar,
} from "recharts";
import { useTrendData } from "../hooks/useTrendData";

interface OHLCData {
  year: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

// Custom Candlestick Shape
const CandlestickShape = (props: any) => {
  const { x, y, width, height, payload } = props;

  if (
    !payload ||
    payload.open == null ||
    payload.close == null ||
    payload.high == null ||
    payload.low == null
  ) {
    return null;
  }

  const { open, close } = payload as OHLCData;
  const isGreen = close >= open;
  const color = isGreen ? "#22c55e" : "#ef4444";

  const bodyTop = Math.min(y, y + height);
  const bodyHeight = Math.max(Math.abs(height), 3);
  const centerX = x + width / 2;

  return (
    <g>
      <line
        x1={centerX}
        y1={y - 8}
        x2={centerX}
        y2={y + height + 8}
        stroke={color}
        strokeWidth={2}
      />
      <rect
        x={x + width * 0.18}
        y={bodyTop}
        width={width * 0.64}
        height={bodyHeight}
        fill={color}
        stroke={color}
      />
    </g>
  );
};

export const Route = createFileRoute("/trends")({
  component: TrendAnalysis,
});

function transformToOHLC(
  ageGroupTrends: any[],
  selectedAgeGroup: string
): OHLCData[] {
  const selectedData = ageGroupTrends.find(
    (trend) => trend.id === selectedAgeGroup
  );

  if (!selectedData || !selectedData.data) return [];

  return selectedData.data.map((point: any, index: number, arr: any[]) => {
    const value = Number(point.y ?? 0);
    const prevValue = index > 0 ? Number(arr[index - 1].y ?? value) : value;
    const volatility = Math.abs(value) * 0.1;

    return {
      year: String(point.x),
      open: prevValue,
      high: value + volatility,
      low: value - volatility,
      close: value,
    };
  });
}

function TrendAnalysis() {
  const [selectedCountry, setSelectedCountry] = useState("USA");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState("");

  const {
    countryTrends = [],
    ageGroupTrends = [],
    loading,
    error,
    countries = [],
    ageGroups = [],
  } = useTrendData(selectedCountry);

  useEffect(() => {
    if (!selectedAgeGroup && ageGroups.length > 0) {
      setSelectedAgeGroup(ageGroups[0]);
    }
  }, [ageGroups, selectedAgeGroup]);

  const candlestickData = transformToOHLC(ageGroupTrends, selectedAgeGroup);

  if (loading) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading trend data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-red-500">Error loading data</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-black mb-2">
            Trend Analysis
          </h1>
          <p className="text-[#333333] text-lg">
            Analyze trends over time across different countries and categories
          </p>
        </div>

        {/* Filters */}
        <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8] mb-6">
          <h2 className="text-xl font-semibold text-black mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#333333] mb-2">
                Country
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full p-3 rounded-lg bg-white border border-[#9DE6B8] text-black"
              >
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#333333] mb-2">
                Age Group
              </label>
              <select
                value={selectedAgeGroup}
                onChange={(e) => setSelectedAgeGroup(e.target.value)}
                className="w-full p-3 rounded-lg bg-white border border-[#9DE6B8] text-black"
              >
                {ageGroups.map((ageGroup) => (
                  <option key={ageGroup} value={ageGroup}>
                    {ageGroup}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8]">
            <h2 className="text-xl font-semibold text-black mb-4">
              Country Trends Over Time
            </h2>

            <div style={{ height: 320 }}>
              <ResponsiveLine
                data={countryTrends.slice(0, 5)}
                margin={{ top: 40, right: 40, bottom: 50, left: 60 }}
                xScale={{ type: "point" }}
                yScale={{ type: "linear" }}
                axisBottom={{ legend: "Year", legendOffset: 36 }}
                axisLeft={{ legend: "Emigrants", legendOffset: -40 }}
                theme={{
                  grid: {
                    line: {
                      stroke: "#9DE6B8",
                    },
                  },
                }}
                pointSize={6}
                useMesh
              />
            </div>
          </div>

          <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8]">
            <h2 className="text-xl font-semibold text-black mb-4">
              Age Group Trends – {selectedAgeGroup}
            </h2>

            <div style={{ height: 320 }}>
              <ResponsiveContainer>
                <ComposedChart data={candlestickData}>
                  <CartesianGrid stroke="#9DE6B8" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Bar
                    dataKey="close"
                    fill="transparent"
                    shape={<CandlestickShape />}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-[#BEF4D1] rounded-xl p-6 border border-[#9DE6B8]">
          <h3 className="text-lg font-semibold text-black mb-4">
            Trend Summary
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-sm text-[#333333]">Countries</p>
              <p className="text-2xl font-bold">{countries.length}</p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Age Groups</p>
              <p className="text-2xl font-bold">{ageGroups.length}</p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Country</p>
              <p className="text-2xl font-bold">{selectedCountry}</p>
            </div>
            <div>
              <p className="text-sm text-[#333333]">Age Group</p>
              <p className="text-2xl font-bold">{selectedAgeGroup}</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default TrendAnalysis;
