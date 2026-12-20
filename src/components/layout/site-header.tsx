"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  UserRound,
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
import { useAuth } from "@/lib/auth/session";
import { ROLE_LABELS, roleHomePath, roleProfilePath } from "@/lib/nav";
import { initials } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste categories" },
];

export function SiteHeader() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const homePath = user ? roleHomePath(user.role) : "/login";
  const profilePath = user ? roleProfilePath(user.role) : "/login";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      toast.success("Signed out");
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 animate-header-in border-b border-border bg-limestone/95 backdrop-blur supports-[backdrop-filter]:bg-limestone/85">
      <div className="container-wide flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="LOOPWISE home"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <BrandLogo />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-carbon/80 transition-colors hover:bg-white hover:text-forest focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {loading ? (
            <span className="h-8 w-24 animate-pulse rounded-lg bg-[#e3e1d7]" aria-hidden="true" />
          ) : user ? (
            <>
              <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                <Link href={homePath}>
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  Dashboard
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-full border border-border bg-white p-0.5 pr-1.5 transition-colors hover:bg-limestone focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
                    aria-label="Open profile menu"
                  >
                    <Avatar className="size-8">
                      {user.image && <AvatarImage src={user.image} alt="" />}
                      <AvatarFallback className="bg-forest text-xs font-semibold text-limestone">
                        {initials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown className="size-4 text-carbon/70" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 bg-white">
                  <DropdownMenuLabel>
                    <span className="block truncate font-medium text-carbon">{user.name}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                    <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-wide text-forest">
                      {ROLE_LABELS[user.role]}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={homePath}>
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={profilePath}>
                      <UserRound className="size-4" aria-hidden="true" />
                      Profile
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
                    {signingOut ? "Signing out…" : "Logout"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="text-forest hover:bg-white">
                <Link href="/login">
                  <LogIn className="size-4" aria-hidden="true" />
                  Login
                </Link>
              </Button>
              <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                <Link href="/register">
                  Register
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="border-border bg-white md:hidden" aria-label="Open navigation menu">
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80 bg-limestone p-0">
            <SheetHeader className="border-b border-border px-5 py-4">
              <SheetTitle>
                <BrandLogo />
              </SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile primary" className="flex flex-col gap-1 px-4 py-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-base font-medium text-carbon hover:bg-white focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-2 border-t border-border px-4 py-4">
              {user ? (
                <>
                  <div className="mb-1 flex items-center gap-3 rounded-xl border border-border bg-white p-3">
                    <Avatar className="size-9">
                      {user.image && <AvatarImage src={user.image} alt="" />}
                      <AvatarFallback className="bg-forest text-xs font-semibold text-limestone">
                        {initials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-carbon">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
                    </div>
                  </div>
                  <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                    <Link href={homePath} onClick={() => setOpen(false)}>
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Dashboard
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="border-border bg-white text-forest">
                    <Link href={profilePath} onClick={() => setOpen(false)}>
                      <UserRound className="size-4" aria-hidden="true" />
                      Profile
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="justify-start text-error hover:bg-error-soft hover:text-error"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    {signingOut ? "Signing out…" : "Logout"}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="outline" className="border-border bg-white text-forest">
                    <Link href="/login" onClick={() => setOpen(false)}>
                      <LogIn className="size-4" aria-hidden="true" />
                      Login
                    </Link>
                  </Button>
                  <Button asChild className="bg-forest text-limestone hover:bg-[#1e4a3f]">
                    <Link href="/register" onClick={() => setOpen(false)}>
                      Register
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
