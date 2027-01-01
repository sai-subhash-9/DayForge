import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/Auth/LoginPage';
import { RegisterPage } from './pages/Auth/RegisterPage';
import { OnboardingPage } from './pages/Onboarding/OnboardingPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { MyDayPage } from './pages/MyDay/MyDayPage';
import { TasksPage } from './pages/Tasks/TasksPage';
import { HabitsPage } from './pages/Habits/HabitsPage';
import { CalendarPage } from './pages/Calendar/CalendarPage';
import { GoalsPage } from './pages/Goals/GoalsPage';
import { ProjectsPage } from './pages/Projects/ProjectsPage';
import { FocusPage } from './pages/Focus/FocusPage';
import { AICoachPage } from './pages/AICoach/AICoachPage';
import { AnalyticsPage } from './pages/Analytics/AnalyticsPage';
import { ReviewsPage } from './pages/Reviews/ReviewsPage';
import { NotesPage } from './pages/Notes/NotesPage';
import { DiaryPage } from './pages/Diary/DiaryPage';
import { AchievementsPage } from './pages/Achievements/AchievementsPage';
import { SettingsPage } from './pages/Settings/SettingsPage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-df-bg text-sm text-df-muted font-serif italic">
        Opening DayForge...
      </div>
    );
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to={user?.onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
  }
  return children;
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
              <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
              <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />

              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/my-day" element={<MyDayPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/habits" element={<HabitsPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/goals" element={<GoalsPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/focus" element={<FocusPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/diary" element={<DiaryPage />} />
                <Route path="/ai-coach" element={<AICoachPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/achievements" element={<AchievementsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
