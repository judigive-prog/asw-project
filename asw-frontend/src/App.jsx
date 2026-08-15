import { Navigate, Route, Routes } from 'react-router-dom'
import { UserProvider, useUser } from './context/UserContext.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import AppShell from './components/AppShell.jsx'
import HomePage from './pages/HomePage.jsx'
import IssuesPage from './pages/IssuesPage.jsx'
import IssueDetailPage from './pages/IssueDetailPage.jsx'
import UserProfile from './pages/UserProfile.jsx'
import EditProfile from './pages/EditProfile.jsx'
import SettingsLayout from './pages/settings/SettingsLayout.jsx'
import PrioritiesSettings from './pages/settings/PrioritiesSettings.jsx'
import SeveritiesSettings from './pages/settings/SeveritiesSettings.jsx'
import TagsSettings from './pages/settings/TagsSettings.jsx'
import TypesSettings from './pages/settings/TypesSettings.jsx'
import DueDatesSettings from './pages/settings/DueDatesSettings.jsx'
import StatusesSettings from './pages/settings/StatusesSettings.jsx'
import './App.css'

function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/issues" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="issues" element={<IssuesPage />} />
        <Route path="issues/:issueId" element={<IssueDetailPage />} />
        <Route path="users/:userId" element={<UserProfile />} />
        <Route path="profile/edit" element={<EditProfile />} />
        <Route path="settings" element={<SettingsLayout />}>
          <Route index element={<Navigate to="statuses" replace />} />
          <Route path="statuses" element={<StatusesSettings />} />
          <Route path="priorities" element={<PrioritiesSettings />} />
          <Route path="severities" element={<SeveritiesSettings />} />
          <Route path="tags" element={<TagsSettings />} />
          <Route path="types" element={<TypesSettings />} />
          <Route path="due-dates" element={<DueDatesSettings />} />
        </Route>
      </Route>
    </Routes>
  )
}

function AppRoutes() {
  const { isAuthenticated } = useUser()

  if (!isAuthenticated) {
    return <LoginScreen />
  }

  return <AuthenticatedRoutes />
}

export default function App() {
  return (
    <UserProvider>
      <AppRoutes />
    </UserProvider>
  )
}
