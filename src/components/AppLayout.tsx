import type { ReactNode } from "react";
import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlineOutlined";
import ChevronRight from "@mui/icons-material/ChevronRight";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import NotificationsNoneOutlined from "@mui/icons-material/NotificationsNoneOutlined";
import PointOfSaleOutlined from "@mui/icons-material/PointOfSaleOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import TrendingUpOutlined from "@mui/icons-material/TrendingUpOutlined";
import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined";
import type { Page } from "../types";

const navItems = [
  { label: "Dashboard", page: "Dashboard", icon: AssessmentOutlined },
  { label: "New Order", page: "New Order", icon: PointOfSaleOutlined },
  { label: "Sales History", page: "Sales History", icon: ReceiptLongOutlined },
  { label: "Inventory", page: "Inventory", icon: Inventory2Outlined },
  { label: "Expenses", page: "Expenses", icon: PaymentsOutlined },
  { label: "Reports", icon: TrendingUpOutlined },
] as const;

function Sidebar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  return (
    <aside className="sidebar">
      <button className="brand" onClick={() => onNavigate("Dashboard")} aria-label="Go to dashboard">
        <span className="brand-mark"><WaterDropOutlined sx={{ fontSize: 23, color: "white" }} /></span>
        <span>
          <strong className="f-bold">Cherry Water</strong>
          <small className="f-regular">Management System</small>
        </span>
      </button>

      <nav className="nav">
        <p className="eyebrow f-semibold">WORKSPACE</p>
        {navItems.map((item) => {
          const isActive = item.label === page;
          const NavIcon = item.icon;
          return (
            <button
              key={item.label}
              className={`nav-item ${isActive ? "active" : ""}`}
              onClick={() => "page" in item && onNavigate(item.page)}
              aria-current={isActive ? "page" : undefined}
            >
              <NavIcon sx={{ fontSize: 18, flexShrink: 0 }} />
              <span className={isActive ? "f-semibold" : "f-medium"}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-spacer" />
      <section className="station">
        <p className="f-regular">YOUR STATION</p>
        <strong className="f-semibold">Cherry Water · Main</strong>
        <span><CheckCircleOutline sx={{ fontSize: 13 }} />Open for business</span>
      </section>
      <section className="account">
        <span className="avatar f-semibold">MR</span>
        <span className="account-copy">
          <strong className="f-semibold">Maria Reyes</strong>
          <small className="f-regular">Administrator</small>
        </span>
        <ExpandMore sx={{ fontSize: 18 }} />
      </section>
    </aside>
  );
}

function Topbar({ page }: { page: Page }) {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span className="f-regular">Workspace</span>
        <ChevronRight sx={{ fontSize: 14 }} />
        <strong className="f-medium">{page}</strong>
      </div>
      <div className="session">
        <span className="f-regular">{currentDate}</span>
        <i />
        <NotificationsNoneOutlined sx={{ fontSize: 18 }} />
      </div>
    </header>
  );
}

export default function AppLayout({
  page,
  onNavigate,
  children,
}: {
  page: Page;
  onNavigate: (page: Page) => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <Sidebar page={page} onNavigate={onNavigate} />
      <div className="workspace">
        <Topbar page={page} />
        {children}
      </div>
    </div>
  );
}
