
'use client';

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FindClubPage() {
  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
               <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href="/">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Dashboard</span>
                </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Find a Club
              </h1>
            </div>

            {/* The club list and search functionality have been removed. */}
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground">Ready to build the new Find a Club page.</p>
            </div>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
