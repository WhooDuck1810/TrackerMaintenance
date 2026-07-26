import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useLocation } from 'react-router'
import { getStoredAuth } from '@/lib/api'
import { notificationApi } from '@/lib/notificationApi'
import { useNotificationSocket } from '@/lib/useNotificationSocket'
import type { Notification } from '@/types/notification'

type NotificationContextType = {
  unreadCount: number
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>
  notifications: Notification[]
  setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>
  refreshNotifications: () => Promise<void>
}

const NotificationContext = createContext<NotificationContextType>({
  unreadCount: 0,
  setUnreadCount: () => {},
  notifications: [],
  setNotifications: () => {},
  refreshNotifications: async () => {}
})

// Route to Title mapping dictionary
function getPageTitleByPathname(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'Welcome | ProCare System'
  if (pathname === '/login') return 'Sign In | Tracker Maintenance'
  if (pathname === '/home') return 'Home | Tracker Maintenance'

  // Manager routes
  if (pathname === '/manager/dashboard') return 'Manager Dashboard | Tracker Maintenance'
  if (pathname === '/manager/equipment') return 'Equipment Management | Tracker Maintenance'
  if (pathname.startsWith('/manager/equipment/')) return 'Equipment Details | Tracker Maintenance'
  if (pathname === '/manager/tickets') return 'Ticket Management | Tracker Maintenance'
  if (pathname === '/manager/history') return 'Maintenance History | Tracker Maintenance'
  if (pathname === '/manager/maintenance') return 'Maintenance Schedule | Tracker Maintenance'
  if (pathname === '/manager/reports') return 'Reports & Analytics | Tracker Maintenance'
  if (pathname === '/manager/create-ticket') return 'Create Ticket | Tracker Maintenance'

  // Admin routes
  if (pathname === '/admin/dashboard') return 'Admin Dashboard | Tracker Maintenance'
  if (pathname === '/admin/users') return 'User Management | Tracker Maintenance'
  if (pathname === '/admin/users/create') return 'Create User | Tracker Maintenance'
  if (pathname === '/admin/tickets') return 'System Tickets | Tracker Maintenance'
  if (pathname === '/admin/settings') return 'System Settings | Tracker Maintenance'
  if (pathname === '/admin/create-ticket') return 'Create Ticket | Tracker Maintenance'

  // Technician routes
  if (pathname === '/technician/my-tickets') return 'My Assigned Tickets | Tracker Maintenance'

  // Reporter routes
  if (pathname === '/reporter/my-tickets') return 'My Submitted Tickets | Tracker Maintenance'
  if (pathname === '/reporter/create-ticket') return 'Create Ticket Request | Tracker Maintenance'

  // Public equipment
  if (pathname.startsWith('/public/equipment/')) return 'Equipment Information | Tracker Maintenance'

  return 'Tracker Maintenance'
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const { pathname } = useLocation()

  // Real-time WebSocket notifications
  const handleIncomingNotification = useCallback((notification: Notification) => {
    setNotifications((prev) => {
      if (prev.some((n) => n.id === notification.id)) return prev
      return [notification, ...prev]
    })
    setUnreadCount((c) => c + 1)
  }, [])

  useNotificationSocket({ onNotification: handleIncomingNotification })

  const refreshNotifications = useCallback(async () => {
    const auth = getStoredAuth()
    if (!auth?.token) return
    try {
      const count = await notificationApi.getUnreadCount()
      setUnreadCount(count)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void refreshNotifications()
  }, [refreshNotifications, pathname])

  // Update browser tab document.title with (notification count) + Page Name
  useEffect(() => {
    const baseTitle = getPageTitleByPathname(pathname)
    if (unreadCount > 0) {
      document.title = `(${unreadCount > 99 ? '99+' : unreadCount}) ${baseTitle}`
    } else {
      document.title = baseTitle
    }
  }, [unreadCount, pathname])

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        notifications,
        setNotifications,
        refreshNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  return useContext(NotificationContext)
}
