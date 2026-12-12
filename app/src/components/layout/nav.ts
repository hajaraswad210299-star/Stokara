import navAnalyticsActive from '../../assets/figma/nav-analytics-active.svg'
import navAnalyticsOutline from '../../assets/figma/nav-analytics-outline.svg'
import navHomeActive from '../../assets/figma/nav-home-active.svg'
import navHomeOutline from '../../assets/figma/nav-home-outline.svg'
import navInventoryActive from '../../assets/figma/nav-inventory-active.svg'
import navInventoryOutline from '../../assets/figma/nav-inventory-outline.svg'
import navPoActive from '../../assets/figma/nav-purchase-orders-active.svg'
import navPoOutline from '../../assets/figma/nav-purchase-orders-outline.svg'
import navReportsActive from '../../assets/figma/nav-reports-active.svg'
import navReportsOutline from '../../assets/figma/nav-reports-outline.svg'
import navSuppliersActive from '../../assets/figma/nav-suppliers-active.svg'
import navSuppliersOutline from '../../assets/figma/nav-suppliers-outline.svg'
import navTransfersActive from '../../assets/figma/nav-transfers-active.svg'
import navTransfersOutline from '../../assets/figma/nav-transfers-outline.svg'
import navWarehousesActive from '../../assets/figma/nav-warehouses-active.svg'
import navWarehousesOutline from '../../assets/figma/nav-warehouses-outline.svg'

export const navItems = [
  { path: '/', label: 'Home', icon: navHomeOutline, activeIcon: navHomeActive, phase: 1 },
  { path: '/inventory', label: 'Inventory', icon: navInventoryOutline, activeIcon: navInventoryActive, phase: 3 },
  { path: '/warehouses', label: 'Warehouses', icon: navWarehousesOutline, activeIcon: navWarehousesActive, phase: 4 },
  { path: '/transfers', label: 'Transfers', icon: navTransfersOutline, activeIcon: navTransfersActive, phase: 4 },
  { path: '/suppliers', label: 'Suppliers', icon: navSuppliersOutline, activeIcon: navSuppliersActive, phase: 5 },
  { path: '/purchase-orders', label: 'Purchase Orders', icon: navPoOutline, activeIcon: navPoActive, phase: 5 },
  { path: '/analytics', label: 'Analytics', icon: navAnalyticsOutline, activeIcon: navAnalyticsActive, phase: 6 },
  { path: '/reports', label: 'Reports', icon: navReportsOutline, activeIcon: navReportsActive, phase: 6 },
] as const

export const extraRoutes = [{ path: '/settings', label: 'Settings', phase: 6 }] as const

const subTitles: Record<string, string> = {
  '/inventory/new': 'Add product',
  '/transfers/new': 'New transfer',
  '/purchase-orders/new': 'New purchase order',
  '/analytics/forecast': 'Demand forecast',
  '/analytics/reorder': 'Reorder suggestions',
  '/reports/stock-valuation': 'Stock valuation',
}

/** Per-route document title, e.g. "Inventory · Stokara". */
export function titleForPath(pathname: string): string {
  const all = [...navItems, ...extraRoutes]
  const section = pathname === '/' ? navItems[0] : all.find((n) => n.path !== '/' && pathname.startsWith(n.path))
  if (!section) return 'Page not found · Stokara'
  const sub = subTitles[pathname]
  if (sub) return `${sub} · ${section.label} · Stokara`
  const isDetail = pathname !== section.path && pathname !== '/'
  const label = section.path === '/' ? 'Inventory Overview' : section.label
  return isDetail ? `${label} detail · Stokara` : `${label} · Stokara`
}
