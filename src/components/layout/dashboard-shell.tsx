"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Recycle,
  Sparkles,
  Tags,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { listNotifications } from "@/lib/api";
import { useAuth } from "@/lib/auth/session";
import { FullPageLoader } from "@/lib/auth/guard";
import { ROLE_LABELS } from "@/lib/nav";
import { cn, initials } from "@/lib/utils";
import type { Role } from "@/types/api";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  exact?: boolean;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/request-pickup", label: "Request pickup", icon: Plus },
    { href: "/dashboard/requests", label: "My requests", icon: ClipboardList },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/assistant", label: "AI assistant", icon: Sparkles },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  OPERATOR: [
    { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/operator/requests", label: "Assigned requests", icon: Truck },
    { href: "/operator/recycling", label: "Recycling", icon: Recycle },
    { href: "/assistant", label: "AI assistant", icon: Sparkles },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/operator/profile", label: "Profile", icon: UserRound },
  ],
  ADMIN: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/requests", label: "Requests", icon: ClipboardList },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/operators", label: "Operators", icon: Users },
    { href: "/admin/areas", label: "Service areas", icon: MapPin },
    { href: "/assistant", label: "AI assistant", icon: Sparkles },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/profile", label: "Profile", icon: UserRound },
  ],
};

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1 px-3">
      {NAV_ITEMS[role].map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-lime/80",
              active
                ? "bg-lime text-forest shadow-sm"
                : "text-limestone/80 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-4.5 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const canUseBusinessApis = !(user?.role === "OPERATOR" && user?.mustChangePassword);

  const { data: unreadData } = useQuery({
    queryKey: ["notifications", "unread-count", user?.id],
    queryFn: () => listNotifications({ page: 1, limit: 1, unreadOnly: true }),
    enabled: Boolean(user) && canUseBusinessApis,
    refetchInterval: 60_000,
  });
  const unreadCount = canUseBusinessApis ? (unreadData?.meta.total ?? 0) : 0;

  if (!user) return <FullPageLoader label="Loading your workspace…" />;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out");
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  };

  const navBlock = (
    <div className="flex h-full flex-col bg-forest bg-grid-forest">
      <div className="flex h-16 items-center px-5">
        <Link
          href="/"
          aria-label="LOOPWISE home"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-lime"
        >
          <BrandLogo tone="light" />
        </Link>
      </div>
      <div className="mx-4 mb-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">{ROLE_LABELS[role]} workspace</p>
        <p className="mt-0.5 truncate text-sm font-medium text-limestone">{user.name}</p>
      </div>
      <div className="flex-1 overflow-y-auto pb-4">
        <SidebarNav role={role} onNavigate={() => setMobileOpen(false)} />
      </div>
      <div className="border-t border-white/10 p-4">
        <Link
          href="/"
          className="mb-3 inline-flex w-full items-center justify-center rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-limestone/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-lime/80"
        >
          Back to LOOPWISE public site
        </Link>
        <div className="mb-3 flex items-center gap-3">
          <Avatar className="size-9 border border-white/20">
            {user.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback className="bg-lime text-sm font-semibold text-forest">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-limestone/65">{user.email}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="w-full justify-start text-limestone/80 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {signingOut ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-limestone">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block" aria-label="Sidebar">
        {navBlock}
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="border-border bg-white" aria-label="Open dashboard menu">
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 border-0 bg-forest p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Dashboard navigation</SheetTitle>
                  <SheetDescription>Navigate your LOOPWISE workspace</SheetDescription>
                </SheetHeader>
                {navBlock}
              </SheetContent>
            </Sheet>
            <BrandLogo withText={false} />
            <span className="font-heading text-sm font-semibold text-forest">
              {ROLE_LABELS[role]} workspace
            </span>
          </div>

          <div className="hidden lg:block">
            <p className="text-sm text-muted-foreground">
              Signed in as <span className="font-medium text-carbon">{user.name}</span> ·{" "}
              <span className="font-mono text-xs uppercase tracking-wide text-forest">{role}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button asChild variant="ghost" size="icon" className="relative text-forest hover:bg-limestone" aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}>
              <Link href="/notifications">
                <Bell className="size-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold leading-5 text-white" aria-hidden="true">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
            {canUseBusinessApis && (
              <Button asChild variant="ghost" size="icon" className="text-forest hover:bg-limestone lg:hidden" aria-label="AI assistant">
                <Link href="/assistant">
                  <Sparkles className="size-5" aria-hidden="true" />
                </Link>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="ml-1 flex items-center gap-2 rounded-full p-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
                  aria-label="Account menu"
                >
                  <Avatar className="size-9 border border-border">
                    {user.image && <AvatarImage src={user.image} alt="" />}
                    <AvatarFallback className="bg-forest text-sm font-semibold text-limestone">{initials(user.name)}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 bg-white">
                <DropdownMenuLabel>
                  <span className="block truncate font-medium text-carbon">{user.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={role === "ADMIN" ? "/admin/profile" : role === "OPERATOR" ? "/operator/profile" : "/dashboard/profile"}>
                    <UserRound className="size-4" aria-hidden="true" />
                    Profile & security
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/notifications">
                    <Bell className="size-4" aria-hidden="true" />
                    Notifications
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={signingOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleSignOut();
                  }}
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {signingOut ? "Signing out…" : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
