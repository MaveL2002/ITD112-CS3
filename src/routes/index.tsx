import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AiOutlineBarChart,
  AiOutlinePieChart,
  AiOutlineLineChart,
  AiOutlineAreaChart,
  AiOutlineDotChart,
  AiOutlineUpload,
  AiOutlineGlobal,
  AiOutlineNodeIndex,
} from "react-icons/ai";
import { useDashboardStats } from "../hooks/useDashboardStats";

export const Route = createFileRoute("/")({
  component: Index,
});

const dashboardCards = [
  {
    title: "Geographic Visualization",
    description: "Interactive choropleth maps of emigrant data",
    icon: <AiOutlineGlobal className="text-3xl text-black" />,
    path: "/geographic",
  },
  {
    title: "Comparison Charts",
    description: "Compare emigrant data across different categories",
    icon: <AiOutlineBarChart className="text-3xl text-black" />,
    path: "/comparison",
  },
  {
    title: "Composition Charts",
    description: "View data composition and proportions",
    icon: <AiOutlinePieChart className="text-3xl text-black" />,
    path: "/composition",
  },
  {
    title: "Trend Analysis",
    description: "Analyze trends over time",
    icon: <AiOutlineLineChart className="text-3xl text-black" />,
    path: "/trends",
  },
  {
    title: "Distribution Charts",
    description: "Visualize data distribution patterns",
    icon: <AiOutlineAreaChart className="text-3xl text-black" />,
    path: "/distribution",
  },
  {
    title: "Relationship Analysis",
    description: "Explore correlations and relationships",
    icon: <AiOutlineDotChart className="text-3xl text-black" />,
    path: "/relationships",
  },
  {
    title: "Parallel Sets Flow",
    description: "Visualize data flow between categories",
    icon: <AiOutlineNodeIndex className="text-3xl text-black" />,
    path: "/parallel",
  },
  {
    title: "ML Forecasting",
    description: "Predict emigrant counts using machine learning models",
    icon: <AiOutlineLineChart className="text-3xl text-black" />,
    path: "/forecasting",
  },
  {
    title: "Upload Data",
    description: "Upload CSV files to Firebase",
    icon: <AiOutlineUpload className="text-3xl text-black" />,
    path: "/upload",
  },
];

function Index() {
  const stats = useDashboardStats();

  if (stats.isLoading) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Loading dashboard data...</div>
      </div>
    );
  }

  if (stats.error) {
    return (
      <div className="p-6 bg-primary min-h-screen flex items-center justify-center">
        <div className="text-red-500">Error loading dashboard: {stats.error}</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-primary min-h-screen">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold text-black mb-2">
          
          </h1>
          <p className="text-[#333333] text-lg">
            Comprehensive analysis of Filipino emigrant data
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {[
            {
              label: "Total Countries",
              value: stats.totalCountries,
              icon: <AiOutlineGlobal className="text-3xl text-black" />,
            },
            {
              label: "Data Years",
              value: stats.dataYears,
              icon: <AiOutlineLineChart className="text-3xl text-black" />,
            },
            {
              label: "Total Emigrants (M)",
              value: `${stats.totalEmigrants}M`,
              icon: <AiOutlineBarChart className="text-3xl text-black" />,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="
                bg-[#BEF4D1]
                rounded-xl
                p-6
                border border-[#9DE6B8]
                shadow-sm
              "
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#333333]">{item.label}</p>
                  <p className="text-2xl font-bold text-black">{item.value}</p>
                </div>
                {item.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {dashboardCards.map((card) => (
            <Link
              key={card.title}
              to={card.path}
              className="
                group
                bg-[#BEF4D1]
                rounded-xl
                p-6
                border border-[#9DE6B8]
                transition-all
                duration-300
                hover:shadow-md
                hover:-translate-y-1
              "
            >
              <div className="mb-4">
                <div className="inline-flex p-3 rounded-lg bg-white/60">
                  {card.icon}
                </div>
              </div>

              <h3 className="text-xl font-semibold text-black mb-2">
                {card.title}
              </h3>

              <p className="text-sm text-[#333333]">
                {card.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
