import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { OrgProvider } from '@/contexts/org-context';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { AuthGuard } from '@/components/auth-guard';
import { TransactionSheetProvider } from '@/components/providers/transaction-sheet-provider';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <OrgProvider>
      <AuthGuard>
        <TransactionSheetProvider>
          <SidebarProvider defaultOpen={false}>
            <AppSidebar />
            <SidebarInset>
              <DashboardHeader />
              <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-0">
                {children}
              </div>
            </SidebarInset>
          </SidebarProvider>
        </TransactionSheetProvider>
      </AuthGuard>
    </OrgProvider>
  );
}
