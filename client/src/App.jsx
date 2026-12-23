
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// Existing RESYNQ components
import CompletedRecordSync from "./components/CompletedRecordSync.jsx";

import Settings from "./pages/Settings.jsx";
import Welcome from "./pages/Welcome.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import SchoolSelection from "./pages/SchoolSelection.jsx";
import ExtensionSetup from "./pages/ExtensionSetup.jsx";
import OnboardingComplete from "./pages/OnboardingComplete.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import MyRecords from "./pages/MyRecords.jsx";
import Backup from "./pages/Backup.jsx";
import Recovery from "./pages/Recovery.jsx";

// Administrator Portal
import AdminPortal from "./admin/AdminPortal.jsx";

function App() {
  return (
    <BrowserRouter>
      {/* Existing AINS completion sync */}
      <CompletedRecordSync />

      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Administrator Portal */}
        <Route
          path="/admin/*"
          element={<AdminPortal />}
        />

        {/* Student onboarding */}
        <Route
          path="/school-selection"
          element={<SchoolSelection />}
        />
        <Route
          path="/extension-setup"
          element={<ExtensionSetup />}
        />
        <Route
          path="/onboarding-complete"
          element={<OnboardingComplete />}
        />

        {/* Student dashboard and features */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/my-records" element={<MyRecords />} />
        <Route path="/backup" element={<Backup />} />
        <Route path="/recovery" element={<Recovery />} />
        <Route path="/settings" element={<Settings />} />

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
