
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppHeader } from '@/components/layout/app-header';
import { AuthenticatedFeed } from '@/components/community/authenticated-feed';

export default function CommunityPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    // If the initial user check is done and there's no user, redirect to the public feed.
    if (!isUserLoading && !user) {
      router.replace('/discover/feed');
    }
  }, [user, isUserLoading, router]);

  // While checking for the user, or if the user is logged out and we are about to redirect, show a loader.
  if (isUserLoading || !user) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 flex justify-center items-center h-[calc(100vh-4rem)]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // If we reach here, the user is authenticated.
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <AuthenticatedFeed />
      </SidebarInset>
    </SidebarProvider>
  );
}
