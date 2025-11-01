
'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Construction } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function EditEventPage() {
  // For now, this page is a placeholder as event editing is not implemented.
  // In the future, this would fetch the event data based on the `eventId` param.

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-center gap-4 mb-8">
             <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin/events">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Events</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Edit Event
            </h1>
          </div>
          
           <Card className="flex flex-col items-center justify-center p-8 text-center">
                <CardHeader>
                    <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-4">
                        <Construction className="w-8 h-8" />
                    </div>
                    <CardTitle>Feature Not Available</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        Editing events is not yet implemented. Please check back later.
                    </p>
                    <Button asChild className="mt-4"><Link href="/admin/events">Go Back</Link></Button>
                </CardContent>
            </Card>

        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
