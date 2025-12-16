import { forwardRef } from "react";
import {
  AiFillDashboard,
  AiOutlineBarChart,
  AiOutlinePieChart,
  AiOutlineLineChart,
  AiOutlineAreaChart,
  AiOutlineDotChart,
  AiOutlineUpload,
  AiOutlineGlobal,
} from "react-icons/ai";
import { MdRadar, MdAccountTree } from "react-icons/md";
import { Link } from "@tanstack/react-router";

const navigationItems = [
  { name: "Dashboard", icon: <AiFillDashboard />, path: "/" },
  { name: "Geographic", icon: <AiOutlineGlobal />, path: "/geographic" },
  { name: "Comparison", icon: <AiOutlineBarChart />, path: "/comparison" },
  { name: "Composition", icon: <AiOutlinePieChart />, path: "/composition" },
  { name: "Trends", icon: <AiOutlineLineChart />, path: "/trends" },
  { name: "Distribution", icon: <AiOutlineAreaChart />, path: "/distribution" },
  { name: "Relationships", icon: <AiOutlineDotChart />, path: "/relationships" },

  { name: "Upload Data", icon: <AiOutlineUpload />, path: "/upload" },
  { name: "MLP Forecasting", icon: <AiOutlineUpload />, path: "/forecasting" },
];

const NavBar = forwardRef<HTMLElement>((_props, ref) => {
  return (
    <nav
      ref={ref}
      className="
        w-full
        bg-white
        border-b
        border-gray-200
        shadow-sm
        overflow-x-auto
      "
    >
      <div className="flex items-center gap-4 px-6 py-3 whitespace-nowrap">
        {navigationItems.map((item) => (
          <Link
            key={item.name}
            to={item.path}
            className="
              group
              flex items-center gap-2
              px-4 py-2
              rounded-lg
              border border-[#BEF4D1]
              bg-white
              transition-all
              duration-200
              hover:bg-[#BEF4D1]/70
              hover:shadow-sm
            "
          >
            <span className="text-primary text-xl">
              {item.icon}
            </span>

            <span className="text-[#333333] text-sm font-medium">
              {item.name}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
});

NavBar.displayName = "NavBar";

export default NavBar;
