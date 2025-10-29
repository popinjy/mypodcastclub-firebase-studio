
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreateEventForm } from '@/components/admin/create-event-form';
import { ViewEventsList } from '@/components/admin/view-events-list';
import { useState, useRef } from 'react';

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState("view-events");

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    // Scroll the main content area to the top.
    // The main scrollable container is the document's scrolling element.
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-center gap-4 mb-8">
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 max-w-md">
              <TabsTrigger value="view-events">View Events</TabsTrigger>
              <TabsTrigger value="create-event">Create Event</TabsTrigger>
            </TabsList>
            <TabsContent value="view-events" className="mt-6">
              <ViewEventsList />
            </TabsContent>
            <TabsContent value="create-event" className="mt-6">
              <CreateEventForm onComplete={() => handleTabChange("view-events")} />
            </TabsContent>
          </Tabs>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
