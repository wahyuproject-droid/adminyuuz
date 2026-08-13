import{AdminShell}from"@/components/admin/admin-shell";import{requireAdmin}from"@/lib/auth";import{getUnreadNotifications}from"@/lib/admin-data";
export default async function Layout({children}:{children:React.ReactNode}){const[admin,unread]=await Promise.all([requireAdmin(),getUnreadNotifications()]);return <AdminShell admin={admin} unread={unread}>{children}</AdminShell>}
