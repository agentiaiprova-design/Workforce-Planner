import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, ClipboardList, CalendarDays, CalendarRange, Send, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Lavoratori", href: "/workers", icon: Users },
  { name: "Mansioni", href: "/tasks", icon: ClipboardList },
  { name: "Fabbisogno", href: "/requirements", icon: CalendarDays },
  { name: "Pianificazione Turni", href: "/schedule", icon: CalendarRange },
  { name: "Esporta", href: "/export", icon: Send },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  const NavItems = () => (
    <>
      {navigation.map((item) => {
        const isActive = location === item.href;
        return (
          <Link key={item.name} href={item.href} onClick={() => setOpen(false)}>
            <span
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r bg-sidebar h-screen fixed inset-y-0 left-0 z-50">
        <div className="flex h-14 items-center border-b px-4">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight text-primary">
            <CalendarRange className="h-6 w-6" />
            <span>VivaioOptimizer</span>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
          <NavItems />
        </nav>
      </aside>

      {/* Mobile Header & Sidebar */}
      <div className="flex flex-1 flex-col lg:pl-64 min-h-screen">
        <header className="sticky top-0 z-40 flex h-14 items-center border-b bg-background px-4 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-2">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="flex h-14 items-center border-b px-4">
                <div className="flex items-center gap-2 font-bold text-lg tracking-tight text-primary">
                  <CalendarRange className="h-6 w-6" />
                  <span>VivaioOptimizer</span>
                </div>
              </div>
              <nav className="space-y-1 p-4">
                <NavItems />
              </nav>
            </SheetContent>
          </Sheet>
          <div className="font-bold text-lg tracking-tight text-primary">VivaioOptimizer</div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
