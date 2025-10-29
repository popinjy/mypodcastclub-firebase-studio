
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { mockCurrentUser } from '@/lib/mock-data';
import { useClubs } from '@/context/clubs-context';
import { ClubCard } from '@/components/dashboard/club-card';
import { Pencil } from 'lucide-react';
import { mockCurrentUser as user } from '@/lib/mock-data';

export default function ProfilePage() {
  const { clubs } = useClubs();

  const myClubs = clubs.filter(club => club.isMember);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="max-w-4xl mx-auto">
            <Card>
                <CardHeader className="flex flex-col items-center text-center space-y-4 p-8 bg-muted/30">
                    <div className="relative">
                        <Avatar className="h-24 w-24 border-4 border-background">
                            <AvatarImage src={user.avatarUrl} alt={user.name} />
                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <Button variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full">
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit Profile</span>
                        </Button>
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-3xl font-headline">{user.name}</CardTitle>
                        <CardDescription className="text-md">Welcome to your Clink Collective profile.</CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <h2 className="text-2xl font-headline font-bold text-foreground mb-4">
                        My Clubs ({myClubs.length})
                    </h2>
                     {myClubs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {myClubs.map((club) => {
                            const userRole = club.ownerId === user.id ? 'owner' : 'member';
                            return <ClubCard key={club.id} club={club} userRole={userRole} />;
                        })}
                        </div>
                    ) : (
                        <div className="text-center py-16 border-2 border-dashed rounded-lg">
                            <p className="text-xl font-semibold">You haven't joined any clubs yet.</p>
                            <p className="text-muted-foreground mt-2">Find a new club to join on the main dashboard.</p>
                            <Button asChild className="mt-4">
                                <Link href="/">Find Clubs</Link>
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
