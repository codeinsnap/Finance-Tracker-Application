import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAppSelector } from './app/hooks'
import { MainLayout } from './components/layout/MainLayout'
import { FinanceLoader } from './components/ui/FinanceLoader'
import { AuthPage } from './features/auth/AuthPages'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { FinancialsPage } from './features/dashboard/FinancialsPage'
import { EarningDetailPage } from './features/earnings/EarningDetailPage'
import { EarningsPage } from './features/earnings/EarningsPage'
import { ExpenseDetailPage } from './features/expenses/ExpenseDetailPage'
import { ExpensesPage } from './features/expenses/ExpensesPage'
import { InvestmentDetailPage } from './features/investments/InvestmentDetailPage'
import { InvestmentsPage } from './features/investments/InvestmentsPage'
import { LoanDetailPage } from './features/loans/LoanDetailPage'
import { LoansPage } from './features/loans/LoansPage'
import { ProfilePage } from './features/profile/ProfilePage'

function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAppSelector((state) => state.auth)
  const location = useLocation()

  if (isInitializing) {
    return (
      <FinanceLoader
        variant="fullscreen"
        subtitle="Verifying your Finserv session..."
      />
    )
  }

  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location.pathname }} />
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="investments" element={<InvestmentsPage />} />
          <Route path="investments/:id" element={<InvestmentDetailPage />} />
          <Route path="earnings" element={<EarningsPage />} />
          <Route path="earnings/:id" element={<EarningDetailPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="expenses/:id" element={<ExpenseDetailPage />} />
          <Route path="loans" element={<LoansPage />} />
          <Route path="loans/:id" element={<LoanDetailPage />} />
          <Route path="financials" element={<FinancialsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
