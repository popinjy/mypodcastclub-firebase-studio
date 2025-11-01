
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Ban } from 'lucide-react';

export default function RequestsPage() {

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                  <Link href="/admin">
                      <ArrowLeft className="h-4 w-4" />
                      <span className="sr-only">Back to Admin</span>
                  </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Membership Requests
              </h1>
            </div>

            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Ban className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="text-xl font-semibold mt-4">Feature Temporarily Unavailable</p>
                <p className="text-muted-foreground mt-2">The member request feature is currently being updated. Please check back later.</p>
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
