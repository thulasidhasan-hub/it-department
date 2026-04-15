import { Home, Shield, GraduationCap, BookOpen, Users, BarChart3, Bell, FileText, Layers, LogOut, Upload, UserCircle } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Home", url: "/", icon: Home },
  { title: "Admin Login", url: "/admin-login", icon: Shield },
  { title: "Student Login", url: "/student-login", icon: GraduationCap },
];

const adminItems = [
  { title: "Dashboard", url: "/admin/dashboard", icon: BarChart3 },
  { title: "Departments", url: "/admin/departments", icon: Layers },
  { title: "Semesters", url: "/admin/semesters", icon: BookOpen },
  { title: "Subjects", url: "/admin/subjects", icon: FileText },
  { title: "Upload Materials", url: "/admin/files", icon: Upload },
  { title: "Students", url: "/admin/students", icon: Users },
  { title: "Activity Logs", url: "/admin/logs", icon: Bell },
];

const studentItems = [
  { title: "Dashboard", url: "/student/dashboard", icon: BarChart3 },
  { title: "Materials", url: "/student/materials", icon: BookOpen },
  { title: "My Profile", url: "/student/profile", icon: UserCircle },
];

interface AppSidebarProps {
  variant?: "public" | "admin" | "student";
}

export function AppSidebar({ variant = "public" }: AppSidebarProps) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const { user, signOut, profile } = useAuth();

  const items = variant === "admin" ? adminItems : variant === "student" ? studentItems : mainItems;
  const label = variant === "admin" ? "Admin Panel" : variant === "student" ? "Student Panel" : "Navigation";

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg gradient-accent flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-accent-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-sidebar-foreground">DIT</span>
              <span className="text-xs text-sidebar-foreground/60">Resource Manager</span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="h-8 w-8 rounded-lg gradient-accent flex items-center justify-center mx-auto">
            <GraduationCap className="h-5 w-5 text-accent-foreground" />
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={currentPath === item.url}>
                    <NavLink to={item.url} end className="hover:bg-sidebar-accent/50" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 space-y-2">
        {user && !collapsed && (
          <>
            <div className="text-xs text-sidebar-foreground/60 truncate">
              {profile?.name ?? user.email}
            </div>
            <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" /> Sign Out
            </Button>
          </>
        )}
        {user && collapsed && (
          <Button variant="ghost" size="icon" className="mx-auto text-sidebar-foreground/70" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
          </Button>
        )}
        {!collapsed && (
          <p className="text-xs text-sidebar-foreground/40 text-center">© 2026 DIT</p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
