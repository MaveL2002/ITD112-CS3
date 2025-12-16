import { useRef } from "react";
import { Outlet, createRootRoute } from "@tanstack/react-router";
import Header from "../components/header";
import NavBar from "../components/navBar";
import { NavBarProvider } from "../context/navBarContext";

const RootLayout = () => {
  const headerRef = useRef<HTMLElement>(null);
  const navBarRef = useRef<HTMLElement>(null);

  return (
    <div className="app-layout flex flex-col min-h-screen bg-gray-50">
      
      {/* 🔝 TOP NAVIGATION BAR */}
      <nav
        className="top-nav w-full bg-green-200 border-b border-green-300 shadow-sm"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="max-w-7xl mx-auto px-6">
          <NavBar ref={navBarRef} />
        </div>
      </nav>

      {/* 🔽 MAIN CONTENT AREA */}
      <div className="main-content flex flex-col flex-1 overflow-hidden">
        
        {/* Header (kept intact) */}
        <Header ref={headerRef} />

        {/* Page Content */}
        <main
          className="content flex-1 overflow-auto px-6 py-4 bg-gray-50"
          role="main"
        >
          <Outlet />
        </main>

      </div>
    </div>
  );
};

export const Route = createRootRoute({
  component: () => (
    <NavBarProvider>
      <RootLayout />
    </NavBarProvider>
  ),
});
