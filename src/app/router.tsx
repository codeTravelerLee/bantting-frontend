import { createBrowserRouter, createMemoryRouter, Navigate, type RouteObject } from 'react-router'
import { TabLayout } from '@/components/layout/TabLayout'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { AdminPage } from '@/pages/AdminPage'
import { ChatListPage } from '@/pages/ChatListPage'
import { ChatRoomPage } from '@/pages/ChatRoomPage'
import { CreatePostPage } from '@/pages/CreatePostPage'
import { DevicesPage } from '@/pages/DevicesPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { LoginTwoFactorPage } from '@/pages/LoginTwoFactorPage'
import { MemberProfilePage } from '@/pages/MemberProfilePage'
import { MyPage } from '@/pages/MyPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { PasswordResetPage } from '@/pages/PasswordResetPage'
import { PaymentMethodsPage } from '@/pages/PaymentMethodsPage'
import { PostDetailPage } from '@/pages/PostDetailPage'
import { SecurityPage } from '@/pages/SecurityPage'
import { TwoFactorSetupPage } from '@/pages/TwoFactorSetupPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { VerifyPage } from '@/pages/VerifyPage'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/login/2fa', element: <LoginTwoFactorPage /> },
  { path: '/signup', element: <VerifyPage /> },
  { path: '/password-reset', element: <PasswordResetPage /> },
  { path: '/verify', element: <Navigate to="/signup" replace /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <TabLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'chats', element: <ChatListPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'me', element: <MyPage /> },
        ],
      },
      { path: 'new', element: <CreatePostPage /> },
      { path: 'posts/:postId', element: <PostDetailPage /> },
      { path: 'posts/:postId/edit', element: <CreatePostPage /> },
      { path: 'members/:memberId', element: <MemberProfilePage /> },
      { path: 'chats/:postId', element: <ChatRoomPage /> },
      { path: 'me/devices', element: <DevicesPage /> },
      { path: 'me/security', element: <SecurityPage /> },
      { path: 'me/security/2fa', element: <TwoFactorSetupPage /> },
      { path: 'me/settings', element: <SettingsPage /> },
      { path: 'me/payment-methods', element: <PaymentMethodsPage /> },
      { path: 'admin', element: <AdminPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router =
  import.meta.env.VITE_ROUTER_MODE === 'memory'
    ? createMemoryRouter(routes, {
        initialEntries: [import.meta.env.VITE_DEMO === 'true' ? '/' : '/login'],
      })
    : createBrowserRouter(routes)
