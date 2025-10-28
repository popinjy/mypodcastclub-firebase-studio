'use client';

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ClubCard } from "@/components/dashboard/club-card";
import { CreateClubDialog } from "@/components/dashboard/create-club-dialog";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useClubs } from "@/context/clubs-context";

export default function DashboardPage() {
  const { clubs } = useClubs();

  const upcomingEvents = clubs
    .map(club => ({ ...club.nextEvent, clubName: club.name, clubId: club.id }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 3);

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Dashboard
              </h1>
              <CreateClubDialog />
            </div>

            <div>
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Your Clubs</h2>
              {clubs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {clubs.map((club) => (
                    <ClubCard key={club.id} club={club} />
                  ))}
                </div>
              ) : (
                <Card className="flex flex-col items-center justify-center p-8 text-center">
                    <CardContent className="p-0">
                        <h3 className="text-lg font-semibold">No clubs yet!</h3>
                        <p className="text-muted-foreground mt-2">
                            Get started by creating your first podcast club.
                        </p>
                    </CardContent>
                </Card>
              )}
            </div>

            <div>
              <h2 className="text-2xl font-headline font-bold text-foreground mb-4">Upcoming Events</h2>
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {upcomingEvents.length > 0 ? (
                      upcomingEvents.map((event, index) => (
                        <Link href={`/clubs/${event.clubId}`} key={index} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                          <div>
                            <p className="font-semibold">{event.title}</p>
                            <p className="text-sm text-muted-foreground">{event.clubName}</p>
                          </div>
                          <div className="text-right flex items-center gap-4">
                              <span className="text-sm text-muted-foreground">{format(event.date, "MMM d, yyyy")}</span>
                              <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </Link>
                      ))
                    ) : (
                        <div className="p-4 text-center text-muted-foreground">
                            No upcoming events.
                        </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
