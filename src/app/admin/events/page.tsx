
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { CreateEventForm } from '@/components/admin/create-event-form';
import { ViewEventsList } from '@/components/admin/view-events-list';

export default function EventsPage() {
  const [isCreating, setIsCreating] = useState(false);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
               <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href="/admin">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Admin</span>
                </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Manage Events
              </h1>
            </div>
             {!isCreating && (
              <Button onClick={() => setIsCreating(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create New Event
              </Button>
            )}
          </div>
          
          {isCreating ? (
            <CreateEventForm onComplete={() => setIsCreating(false)} />
          ) : (
            <ViewEventsList />
          )}

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
