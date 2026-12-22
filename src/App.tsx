import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";

const NotFound = lazy(() => import("./pages/NotFound"));
const Performance = lazy(() => import("./pages/Performance"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const StudentLogin = lazy(() => import("./pages/StudentLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminDepartments = lazy(() => import("./pages/admin/AdminDepartments"));
const AdminSemesters = lazy(() => import("./pages/admin/AdminSemesters"));
const AdminSubjects = lazy(() => import("./pages/admin/AdminSubjects"));
const AdminFiles = lazy(() => import("./pages/admin/AdminFiles"));
const AdminStudents = lazy(() => import("./pages/admin/AdminStudents"));
const AdminLogs = lazy(() => import("./pages/admin/AdminLogs"));
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard"));
const StudentMaterials = lazy(() => import("./pages/student/StudentMaterials"));
const StudentProfile = lazy(() => import("./pages/student/StudentProfile"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/student-login" element={<StudentLogin />} />
            <Route path="/admin/dashboard" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/departments" element={<ProtectedRoute requiredRole="admin"><AdminDepartments /></ProtectedRoute>} />
            <Route path="/admin/semesters" element={<ProtectedRoute requiredRole="admin"><AdminSemesters /></ProtectedRoute>} />
            <Route path="/admin/subjects" element={<ProtectedRoute requiredRole="admin"><AdminSubjects /></ProtectedRoute>} />
            <Route path="/admin/files" element={<ProtectedRoute requiredRole="admin"><AdminFiles /></ProtectedRoute>} />
            <Route path="/admin/students" element={<ProtectedRoute requiredRole="admin"><AdminStudents /></ProtectedRoute>} />
            <Route path="/admin/logs" element={<ProtectedRoute requiredRole="admin"><AdminLogs /></ProtectedRoute>} />
            <Route path="/student/dashboard" element={<ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/materials" element={<ProtectedRoute requiredRole="student"><StudentMaterials /></ProtectedRoute>} />
            <Route path="/student/profile" element={<ProtectedRoute requiredRole="student"><StudentProfile /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
