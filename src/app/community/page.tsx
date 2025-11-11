'use client';

import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppHeader } from '@/components/layout/app-header';
import { AuthenticatedFeed } from '@/components/community/authenticated-feed';
import { PublicFeed } from '@/components/community/public-feed';

export default function CommunityGatewayPage() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        {user ? <AuthenticatedFeed /> : <PublicFeed />}
      </SidebarInset>
    </SidebarProvider>
  );
}
