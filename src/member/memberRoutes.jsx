import { Route } from 'react-router-dom';
import MemberLayout from './MemberLayout';
import ApprovedOnly from './ApprovedOnly';
import MemberHome from './pages/MemberHome';
import MyProfile from './pages/MyProfile';
import EditMyProfile from './pages/EditMyProfile';
import MemberProfilePage from './pages/MemberProfilePage';
import Certifications from './pages/Certifications';
import ReviewCertificates from './pages/ReviewCertificates';
import MembersDirectory from './pages/MembersDirectory';
import ComingSoon from './pages/ComingSoon';
import Events from '../pages/Events';
import Projects from '../pages/Projects';

// Usage in App.jsx, inside <Routes>:  {memberRoutes()}
export function memberRoutes() {
  return (
    <Route element={<MemberLayout />}>
      <Route path="/dashboard" element={<MemberHome />} />

      {/* Open to pending members too */}
      <Route path="/dashboard/profile" element={<MyProfile />} />
      <Route path="/dashboard/profile/edit" element={<EditMyProfile />} />
      <Route path="/dashboard/certifications" element={<Certifications />} />

      {/* Approved members only */}
      <Route
        path="/dashboard/members"
        element={
          <ApprovedOnly>
            <MembersDirectory />
          </ApprovedOnly>
        }
      />
      <Route
        path="/dashboard/events"
        element={
          <ApprovedOnly>
            <Events />
          </ApprovedOnly>
        }
      />
      <Route
        path="/dashboard/projects"
        element={
          <ApprovedOnly>
            <Projects />
          </ApprovedOnly>
        }
      />
      <Route
        path="/dashboard/resources"
        element={
          <ApprovedOnly>
            <ComingSoon title="Resources" phase="Phase 7" />
          </ApprovedOnly>
        }
      />

      {/* Admins only (the page checks the role itself) */}
      <Route path="/dashboard/review" element={<ReviewCertificates />} />

      {/* Shareable profile — the SQL function decides who may see it */}
      <Route path="/u/:username" element={<MemberProfilePage />} />
    </Route>
  );
}
