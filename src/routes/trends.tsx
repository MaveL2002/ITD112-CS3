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

// Custom Candlestick Shape Component
const CandlestickShape = (props: any) => {
  const { x, y, width, height, payload } = props;

  // treat 0 as valid, only null/undefined as missing
  if (
    !payload ||
    payload.open == null ||
    payload.close == null ||
    payload.high == null ||
    payload.low == null
  ) {
    return null;
  }

  const { open, close /* high, low not used visually here but kept */ } =
    payload as OHLCData;
  const isGreen = close >= open;
  const color = isGreen ? "#22c55e" : "#ef4444";

  // ensure sensible values
  const bodyTop = Math.min(y, y + height);
  const bodyHeight = Math.max(Math.abs(height), 3);
  const centerX = x + width / 2;

  return (
    <g>
      {/* Wick line (limited length so it doesn't overshoot wildly) */}
      <line
        x1={centerX}
        y1={y - 8}
        x2={centerX}
        y2={y + height + 8}
        stroke={color}
        strokeWidth={2}
      />

      {/* Body */}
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

// Transform age group trend data to OHLC format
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
    const volatility = Math.abs(value) * 0.1; // 10% volatility (positive)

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
  const [selectedCountry, setSelectedCountry] = useState<string>("USA");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>("");

  const {
    countryTrends = [],
    ageGroupTrends = [],
    loading,
    error,
    countries = [],
    ageGroups = [],
  } = useTrendData(selectedCountry);

  // FIX: set default age group only when ageGroups changes (avoid render loop)
  useEffect(() => {
    if (!selectedAgeGroup && ageGroups && ageGroups.length > 0) {
      setSelectedAgeGroup(ageGroups[0]);
    }
  }, [ageGroups, selectedAgeGroup]);

  const candlestickData = transformToOHLC(ageGroupTrends, selectedAgeGroup);

  if (loading) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-gray-300">Loading trend data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-red-400">Error loading data: {String(error)}</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-black mb-2">Trend Analysis</h1>
          <p className="text-gray-300 text-lg">
            Analyze trends over time across different countries and categories
          </p>
        </div>

        {/* Filters */}
        <div className="bg-secondary rounded-lg p-6 border border-gray-700 mb-6">
          <h2 className="text-xl font-semibold text-black mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Country
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full p-3 border border-gray-600 rounded-lg bg-primary text-black focus:ring-highlights focus:border-highlights"
              >
                {countries.map((country: string) => (
                  <option
                    key={country}
                    value={country}
                    className="bg-primary text-black"
                  >
                    {country}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Age Group
              </label>
              <select
                value={selectedAgeGroup}
                onChange={(e) => setSelectedAgeGroup(e.target.value)}
                className="w-full p-3 border border-gray-600 rounded-lg bg-primary text-black focus:ring-highlights focus:border-highlights"
              >
                {ageGroups.map((ageGroup: string) => (
                  <option
                    key={ageGroup}
                    value={ageGroup}
                    className="bg-primary text-black"
                  >
                    {ageGroup}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Country Trends */}
          <div className="bg-secondary rounded-lg p-6 border border-gray-700 overflow-hidden">
            <h2 className="text-xl font-semibold text-black mb-4">
              Country Trends Over Time
            </h2>

            {/* Nivo requires a parent with explicit height. Use inline style so it's always defined. */}
            <div style={{ height: 320, width: "100%" }}>
              <ResponsiveLine
                data={Array.isArray(countryTrends) ? countryTrends.slice(0, 5) : []}
                margin={{ top: 50, right: 40, bottom: 50, left: 60 }}
                xScale={{ type: "point" }}
                yScale={{
                  type: "linear",
                  min: "auto",
                  max: "auto",
                  stacked: false,
                  reverse: false,
                }}
                yFormat=" >-.0f"
                axisTop={null}
                axisRight={null}
                axisBottom={{
                  tickSize: 5,
                  tickPadding: 5,
                  tickRotation: 0,
                  legend: "Year",
                  legendOffset: 36,
                  legendPosition: "middle",
                }}
                axisLeft={{
                  tickSize: 5,
                  tickPadding: 5,
                  tickRotation: 0,
                  legend: "Emigrants",
                  legendOffset: -40,
                  legendPosition: "middle",
                }}

                theme={{
                    grid: {
                      line: {
                        stroke: "#374151", // Change this to any color you want
                        strokeWidth: 1,
                      },
                    },
                  }}

                pointSize={6}
                pointColor={{ theme: "background" }}
                pointBorderWidth={2}
                pointBorderColor={{ from: "blackColor" }}
                pointLabelYOffset={-12}
                useMesh={true}
                legends={[
                  // moved legend to bottom-left and reduced translate to avoid pushing the chart
                  {
                    anchor: "bottom-left",
                    direction: "row",
                    justify: false,
                    translateX: 0,
                    translateY: 36,
                    itemsSpacing: 8,
                    itemDirection: "left-to-right",
                    itemWidth: 80,
                    itemHeight: 20,
                    itemOpacity: 0.85,
                    symbolSize: 10,
                    symbolShape: "circle",
                  },
                ]}
              />
            </div>
          </div>

          {/* Age Group Candlestick Chart */}
          <div className="bg-secondary rounded-lg p-6 border border-gray-700 overflow-hidden">
            <h2 className="text-xl font-semibold text-black mb-4">
              Age Group Trends - {selectedAgeGroup || "—"} (Candlestick)
            </h2>

            {/* Recharts ResponsiveContainer ensures the chart fits the card width */}
            <div style={{ width: "100%", height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={candlestickData}
                  margin={{ top: 20, right: 20, left: 10, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis
                    dataKey="year"
                    stroke="#9ca3af"
                    tick={{ fill: "#9ca3af" }}
                    axisLine={{ stroke: "#374151" }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#9ca3af"
                    label={{
                      value: "Emigrants",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#000",
                    }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1f2937",
                      border: "1px solid #374151",
                      borderRadius: 8,
                      color: "#fff",
                    }}
                    formatter={(value: number) => [
                      Math.round(Number(value)).toLocaleString(),
                      "",
                    ]}
                    labelFormatter={(label: string) => `Year: ${label}`}
                  />
                  {/* Render candles using custom shape; Bar's width will adapt */}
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

        {/* Data Summary */}
        <div className="bg-secondary rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-black mb-4">
            Trend Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-gray-400 text-sm">Countries Tracked</p>
              <p className="text-2xl font-bold text-black">
                {countries.length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Age Groups</p>
              <p className="text-2xl font-bold text-black">
                {ageGroups.length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Selected Country</p>
              <p className="text-2xl font-bold text-black">{selectedCountry}</p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Selected Age Group</p>
              <p className="text-2xl font-bold text-black">
                {selectedAgeGroup || "—"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TrendAnalysis;
