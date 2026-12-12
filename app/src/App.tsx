import { MotionConfig } from 'motion/react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { ModernCursor } from './components/global/ModernCursor'
import { AppShell } from './components/layout/AppShell'
import { Login } from './pages/auth/Login'
import { AnalyticsOverview } from './pages/analytics/AnalyticsOverview'
import { DemandForecast } from './pages/analytics/DemandForecast'
import { ReorderSuggestions } from './pages/analytics/ReorderSuggestions'
import { Home } from './pages/home/Home'
import { AddProduct } from './pages/inventory/AddProduct'
import { Inventory } from './pages/inventory/Inventory'
import { ProductDetail } from './pages/inventory/ProductDetail'
import { NotFound } from './pages/NotFound'
import { CreatePO } from './pages/purchase-orders/CreatePO'
import { PurchaseOrderDetail } from './pages/purchase-orders/PurchaseOrderDetail'
import { PurchaseOrders } from './pages/purchase-orders/PurchaseOrders'
import { Reports } from './pages/reports/Reports'
import { StockValuation } from './pages/reports/StockValuation'
import { Settings } from './pages/settings/Settings'
import { SupplierDetail } from './pages/suppliers/SupplierDetail'
import { Suppliers } from './pages/suppliers/Suppliers'
import { CreateTransfer } from './pages/transfers/CreateTransfer'
import { TransferDetail } from './pages/transfers/TransferDetail'
import { Transfers } from './pages/transfers/Transfers'
import { WarehouseDetail } from './pages/warehouses/WarehouseDetail'
import { Warehouses } from './pages/warehouses/Warehouses'
import { AuthProvider } from './state/auth'
import { StoreProvider } from './state/store'

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: '/inventory', element: <Inventory /> },
      { path: '/inventory/new', element: <AddProduct /> },
      { path: '/inventory/:id', element: <ProductDetail /> },
      { path: '/warehouses', element: <Warehouses /> },
      { path: '/warehouses/:id', element: <WarehouseDetail /> },
      { path: '/transfers', element: <Transfers /> },
      { path: '/transfers/new', element: <CreateTransfer /> },
      { path: '/transfers/:id', element: <TransferDetail /> },
      { path: '/suppliers', element: <Suppliers /> },
      { path: '/suppliers/:id', element: <SupplierDetail /> },
      { path: '/purchase-orders', element: <PurchaseOrders /> },
      { path: '/purchase-orders/new', element: <CreatePO /> },
      { path: '/purchase-orders/:id', element: <PurchaseOrderDetail /> },
      { path: '/analytics', element: <AnalyticsOverview /> },
      { path: '/analytics/forecast', element: <DemandForecast /> },
      { path: '/analytics/reorder', element: <ReorderSuggestions /> },
      { path: '/reports', element: <Reports /> },
      { path: '/reports/stock-valuation', element: <StockValuation /> },
      { path: '/settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <StoreProvider>
          <RouterProvider router={router} />
          <ModernCursor />
        </StoreProvider>
      </AuthProvider>
    </MotionConfig>
  )
}
