'use client';

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminPage() {

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Club Administration
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Member Requests</CardTitle>
                        <CardDescription>Accept or reject new member requests.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-center">No pending requests.</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Podcast Suggestions</CardTitle>
                        <CardDescription>View and manage suggested podcasts.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-center">No new suggestions.</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Create Event</CardTitle>
                        <CardDescription>Schedule the next club meeting.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full">Create New Event</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Message Members</CardTitle>
                        <CardDescription>Send an announcement to all members.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full" variant="outline">Send Message</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Club Settings</CardTitle>
                        <CardDescription>Manage club details or close the club.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full" variant="outline">View Settings</Button>
                    </CardContent>
                </Card>
            </div>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
