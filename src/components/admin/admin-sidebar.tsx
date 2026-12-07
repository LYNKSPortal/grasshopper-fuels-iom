"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, CheckCircle2, Gift, LogOut, Menu, PackageSearch, UserCog, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { UserMenu } from "@/components/admin/user-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const navItems = [
  { href: "/admin/orders", label: "Orders", icon: PackageSearch },
  { href: "/admin/completed", label: "Completed", icon: CheckCircle2 },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/gift-cards", label: "Gift Cards", icon: Gift },
  { href: "/admin/stock", label: "Stock", icon: Boxes },
  { href: "/admin/users", label: "Users", icon: UserCog, masterOnly: true },
];

function NavLinks({
  pathname,
  onNavigate,
  isMaster,
}: {
  pathname: string;
  onNavigate?: () => void;
  isMaster?: boolean;
}) {
  return (
    <>
      {navItems.filter((item) => !item.masterOnly || isMaster).map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              isActive
                ? "bg-[#18af8a]/10 text-[#18af8a]"
                : "text-[#202e25]/65 hover:bg-[#f7faf9] hover:text-[#202e25] dark:text-white/65 dark:hover:bg-white/5 dark:hover:text-white"
            )}
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function AdminSidebar({
  userName,
  userRole,
}: {
  userName?: string | null;
  userRole?: "master" | "admin" | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isMaster = userRole !== "admin";

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      {/* Mobile top bar with hamburger menu */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-black/5 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#1c2225] lg:hidden">
        <Link href="/admin/orders" className="flex items-center">
          <Image
            src="/logo.png"
            alt="Grasshopper Fuels"
            width={300}
            height={80}
            priority
            className="h-auto w-[130px]"
          />
        </Link>
        <div className="flex items-center gap-2">
          <UserMenu name={userName ?? "Admin"} isMaster={isMaster} />
          <ThemeToggle />
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 text-[#202e25] active:bg-[#f7faf9] dark:border-white/10 dark:text-white dark:active:bg-white/5"
            >
              <Menu className="h-5 w-5" />
            </button>
            <SheetContent side="left" className="w-4/5 max-w-xs p-0">
              <SheetHeader className="border-b border-black/5 dark:border-white/10">
                <SheetTitle className="text-base font-extrabold text-[#202e25] dark:text-white">
                  Grasshopper Fuels Admin
                </SheetTitle>
              </SheetHeader>

              <nav className="flex flex-1 flex-col gap-1 p-3">
                {navItems.filter((item) => !item.masterOnly || isMaster).map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <SheetClose
                      key={item.href}
                      render={
                        <Link
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold transition-colors",
                            isActive
                              ? "bg-[#18af8a]/10 text-[#18af8a]"
                              : "text-[#202e25]/70 active:bg-[#f7faf9] dark:text-white/70 dark:active:bg-white/5"
                          )}
                        />
                      }
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </SheetClose>
                  );
                })}
              </nav>

              <div className="border-t border-black/5 p-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold text-[#202e25]/70 transition-colors active:bg-red-50 active:text-red-600 dark:text-white/70 dark:active:bg-red-500/10 dark:active:text-red-400"
                >
                  <LogOut className="h-5 w-5" />
                  Log Out
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Desktop top bar */}
      <header className="sticky top-0 z-40 hidden items-center gap-6 border-b border-black/5 bg-white px-6 py-3 dark:border-white/10 dark:bg-[#1c2225] lg:flex">
        <Link href="/admin/orders" className="flex shrink-0 items-center">
          <Image
            src="/logo.png"
            alt="Grasshopper Fuels"
            width={300}
            height={80}
            priority
            className="h-auto w-[130px]"
          />
        </Link>

        <nav className="flex flex-1 items-center gap-1">
          <NavLinks pathname={pathname} isMaster={isMaster} />
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <UserMenu name={userName ?? "Admin"} isMaster={isMaster} />
          <ThemeToggle />
        </div>
      </header>
    </>
  );
}
