"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  TrendingUp,
  Settings,
  BarChart3,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Target,
  Files,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { UpgradePrompt } from "@/components/server/upgrade-prompt";
import { SubscriptionBadge } from "@/components/server/subscription-badge";

const getMenuItems = () => [
  {
    titleKey: "sidebar.dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    titleKey: "sidebar.trades",
    icon: TrendingUp,
    href: "/dashboard/trades",
  },
  // {
  //   titleKey: 'sidebar.journal',
  //   icon: BookOpen,
  //   href: '/dashboard/journal',
  // },
  {
    titleKey: "sidebar.playbooks",
    icon: Target,
    href: "/dashboard/playbooks",
  },
  {
    titleKey: "sidebar.analytics",
    icon: BarChart3,
    href: "/dashboard/analytics",
  },
  {
    titleKey: "sidebar.portfolio",
    icon: Wallet,
    href: "/dashboard/portfolio",
  },
  {
    titleKey: "sidebar.files",
    icon: Files,
    href: "/dashboard/files",
  },
  {
    titleKey: "sidebar.sync",
    icon: RefreshCw,
    href: "/dashboard/sync",
  },
  // {
  //   titleKey: 'sidebar.calendar',
  //   icon: Calendar,
  //   href: '/dashboard/calendar',
  // },
  // {
  //   titleKey: 'sidebar.notifications',
  //   icon: Bell,
  //   href: '/dashboard/notifications',
  // },
  {
    titleKey: "sidebar.settings",
    icon: Settings,
    href: "/dashboard/settings",
  },
];

/**
 * Render the dashboard sidebar containing navigation links, an account area, and an upgrade prompt.
 *
 * The component tracks a collapsed state to toggle compact/expanded layout, normalizes the current
 * pathname to determine and highlight the active navigation item, and exposes controls for user
 * account management and subscription status.
 *
 * @returns The sidebar React element ready to be mounted in a dashboard layout
 */
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const menuItems = getMenuItems();

  const normalizedPath = useMemo(() => {
    if (!pathname) return "/";

    const trimTrailingSlash = (path: string) => {
      if (path.length > 1 && path.endsWith("/")) {
        return path.slice(0, -1);
      }
      return path;
    };

    let path = pathname;
    if (locale) {
      const prefix = `/${locale}`;
      if (path.startsWith(prefix)) {
        const sliced = path.slice(prefix.length);
        path = sliced.length > 0 ? sliced : "/";
      }
    }

    if (!path.startsWith("/")) {
      path = `/${path}`;
    }

    return trimTrailingSlash(path);
  }, [locale, pathname]);

  const trimItemHref = (href: string) => {
    if (href.length > 1 && href.endsWith("/")) {
      return href.slice(0, -1);
    }
    return href;
  };

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
        {!collapsed && (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">K</span>
            </div>
            <span className="font-bold text-neutral-900 dark:text-white">
              Keptrade
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          // Fixed active state logic: exact match for /dashboard, or starts with for sub-pages
          const itemHref = trimItemHref(item.href);
          const isActive =
            normalizedPath === itemHref ||
            (itemHref !== "/dashboard" &&
              normalizedPath.startsWith(`${itemHref}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              locale={locale}
              aria-current={isActive ? "page" : undefined}
            >
              <div
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 text-sm font-medium transition-colors rounded-lg",
                  isActive
                    ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                    : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-200"
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{t(item.titleKey)}</span>}
              </div>
            </Link>
          );
        })}
      </nav>
      <UpgradePrompt collapsed={collapsed} />
      {/* User Profile */}
      <div className="p-4 border-t border-neutral-200 dark:border-neutral-800">
        <div className="flex items-start space-x-3">
          <div className="user-button-container">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-8 w-8",
                },
              }}
            />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <SubscriptionBadge collapsed={collapsed} />
              <div
                className="cursor-pointer"
                onClick={() => {
                  // Trigger UserButton click when clicking the div
                  const userButton = document.querySelector(
                    ".user-button-container button"
                  ) as HTMLElement;
                  if (userButton) {
                    userButton.click();
                  }
                }}
              >
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  Manage account
                </p>
              </div>
              {/* <SubscriptionManageButton collapsed={collapsed} /> */}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}