
'use client';

import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  LayoutGrid,
  Settings,
  Shield,
  Lightbulb,
  Music,
  Bot,
  MessageSquare,
  Users,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Club } from '@/lib/types';

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const firestore = useFirestore();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);

  const isClubOwner = ownedClubs && ownedClubs.length > 0;

  const menuItems = [
    { href: '/', label: 'Podcast Clubs', icon: LayoutGrid, show: true },
    { href: '/community', label: 'Community', icon: Users, show: true },
    { href: '/messages', label: 'Messages', icon: MessageSquare, show: true },
    { href: '/say-it-with-a-podcast', label: 'Say it with a Podcast', icon: Music, show: true },
    { href: '/podcast-details', label: 'Podcast Lookup', icon: Search, show: true },
    { href: '/ai-sandbox', label: 'AI Sandbox', icon: Bot, show: true },
    { href: '/admin', label: 'Admin', icon: Shield, show: isClubOwner },
  ];
  
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="justify-between group-data-[collapsible=icon]:justify-center">
        <Link href="/" className="flex items-center gap-3">
            <div className="bg-primary rounded-lg p-2 text-primary-foreground">
                <Lightbulb className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-headline font-semibold group-data-[collapsible=icon]:hidden">My Podcast Club</h1>
        </Link>
        <SidebarTrigger className="hidden group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item) => (
            item.show && (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={item.label}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Settings">
                    <Link href="/profile">
                        <Settings />
                        <span>Settings</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
