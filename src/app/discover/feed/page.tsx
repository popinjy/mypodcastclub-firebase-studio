'use client';

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { PublicFeed } from "@/components/community/public-feed";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default function DiscoverFeedPage() {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <PublicFeed />
            </SidebarInset>
        </SidebarProvider>
    )
}
