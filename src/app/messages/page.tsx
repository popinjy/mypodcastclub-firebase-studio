
'use client';

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { MessageSquareDashed } from 'lucide-react';

export default function MessagesPage() {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="h-[calc(100vh-4rem)] flex items-center justify-center">
                     <div className="h-full flex flex-col items-center justify-center text-center p-8">
                        <MessageSquareDashed className="h-16 w-16 text-muted-foreground" />
                        <h2 className="mt-6 text-xl font-semibold">Messaging is Under Construction</h2>
                        <p className="mt-2 text-muted-foreground">Private and group messaging features are coming soon!</p>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
