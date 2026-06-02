import { Navigate, Outlet, createBrowserRouter } from 'react-router';
import { MainLayout } from './pages/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { ChatView } from './pages/ChatView';
import { SearchPage } from './pages/SearchPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { getToken } from '../shared/lib/token';

function ProtectedRoute() {
  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function GuestRoute() {
  if (getToken()) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    Component: GuestRoute,
    children: [
      {
        path: '/login',
        Component: LoginPage,
      },
    ],
  },
  {
    Component: ProtectedRoute,
    children: [
      {
        path: '/',
        Component: MainLayout,
        children: [
          {
            path: 'chat/:chatId',
            Component: ChatView,
          },
          {
            path: 'search',
            Component: SearchPage,
          },
          {
            path: 'profile',
            Component: ProfilePage,
          },
        ],
      },
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
]);
