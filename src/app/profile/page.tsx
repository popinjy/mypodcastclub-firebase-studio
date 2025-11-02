
'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClubCard } from '@/components/dashboard/club-card';
import { Pencil, Loader2, UserPlus, Mail } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, useDoc, setDocumentNonBlocking } from '@/firebase';
import { collection, where, query, doc } from 'firebase/firestore';
import type { Club, UserProfile } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';


export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userProfileRef);

  useEffect(() => {
    if (userProfile) {
      setFormData(userProfile);
    } else if (user && !isLoadingProfile) {
        // If there's a user but no profile, pre-fill form data for creation
        setFormData({
            name: user.displayName || '',
            email: user.email || '',
            username: '',
            bio: '',
        });
    }
  }, [user, userProfile, isLoadingProfile]);


  const myClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCancel = () => {
    if (userProfile) {
        setFormData(userProfile);
    }
    setIsEditing(false);
  };
  
  const handleSave = () => {
    if (!userProfileRef) return;

    const payload: Partial<UserProfile> = {
        name: formData.name,
        username: formData.username,
        bio: formData.bio,
    };
    
    // If it's an existing profile, update it. Otherwise, create it.
    if (userProfile) {
        updateDocumentNonBlocking(userProfileRef, payload);
        toast({ title: 'Profile Updated', description: 'Your changes have been saved.'});
    } else if (user) {
        if (!formData.email) {
            toast({ variant: 'destructive', title: 'Email is required.' });
            return;
        }
        const newProfile: UserProfile = {
            id: user.uid,
            email: formData.email,
            name: formData.name,
            username: formData.username,
            bio: formData.bio,
            avatarUrl: user.photoURL || '',
        };
        setDocumentNonBlocking(userProfileRef, newProfile, { merge: true });
        toast({ title: 'Profile Created!', description: 'Welcome to Clink Collective!' });
    }
    setIsEditing(false);
  };

  if (isUserLoading || (user && isLoadingProfile)) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 flex justify-center items-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </main>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!user) {
    return (
        <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 text-center">
            <h1 className="text-2xl font-bold mb-4">Please log in</h1>
            <p className="text-muted-foreground">You need to be logged in to view your profile.</p>
             <Button asChild className="mt-4">
                <Link href="/login">Log In</Link>
             </Button>
          </main>
        </SidebarInset>
      </SidebarProvider>
    )
  }
  
  // User is logged in, but no profile exists. Show creation form.
  if (!userProfile) {
     return (
        <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader className="text-center">
                    <UserPlus className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle className="text-2xl font-bold">Create Your Profile</CardTitle>
                    <CardDescription>Complete your profile to get started.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" name="email" value={formData.email || ''} onChange={handleInputChange} required />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="name">Display Name (Optional)</Label>
                        <Input id="name" name="name" value={formData.name || ''} onChange={handleInputChange} />
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="username">Username (Optional)</Label>
                        <Input id="username" name="username" placeholder="@your-username" value={formData.username || ''} onChange={handleInputChange} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="bio">About Me (Optional)</Label>
                        <Textarea id="bio" name="bio" placeholder="Tell everyone a little about yourself..." value={formData.bio || ''} onChange={handleInputChange} />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button className="w-full" onClick={handleSave}>Save and Continue</Button>
                </CardFooter>
            </Card>
          </main>
        </SidebarInset>
      </SidebarProvider>
    )
  }


  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="max-w-4xl mx-auto">
            <Card>
                <CardHeader className="flex flex-col items-center text-center space-y-4 p-8 bg-muted/30 relative">
                    <div className="relative">
                        <Avatar className="h-24 w-24 border-4 border-background">
                            <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                            <AvatarFallback>{formData.name?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        {/* We can implement image upload later */}
                    </div>
                    <div className="space-y-1">
                        {isEditing ? (
                             <Input name="name" value={formData.name || ''} onChange={handleInputChange} className="text-3xl font-bold h-auto p-0 border-none shadow-none focus-visible:ring-0 font-headline text-center" />
                        ) : (
                            <CardTitle className="text-3xl font-headline">{formData.name || user.displayName}</CardTitle>
                        )}
                        {isEditing ? (
                             <Input name="username" value={formData.username || ''} onChange={handleInputChange} placeholder="Your username" className="text-lg h-auto p-0 border-none shadow-none focus-visible:ring-0 text-muted-foreground text-center" />
                        ) : (
                             formData.username && <p className="text-lg text-muted-foreground">@{formData.username}</p>
                        )}
                        <div className="flex items-center justify-center gap-2 text-muted-foreground pt-1">
                            <Mail className="h-4 w-4"/>
                            <span className="text-sm">{formData.email}</span>
                        </div>
                    </div>
                    {!isEditing && (
                        <Button variant="outline" size="icon" className="absolute top-4 right-4 h-8 w-8 rounded-full" onClick={() => setIsEditing(true)}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit Profile</span>
                        </Button>
                    )}
                </CardHeader>
                <CardContent className="p-6 space-y-8">
                    <div>
                        <h2 className="text-lg font-semibold font-headline mb-2">About Me</h2>
                        {isEditing ? (
                            <Textarea name="bio" value={formData.bio || ''} onChange={handleInputChange} placeholder="Tell us a little about yourself..." className="min-h-[100px]" />
                        ) : (
                            <p className="text-muted-foreground">{formData.bio || "No bio yet."}</p>
                        )}
                    </div>
                    
                    {isEditing && (
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={handleCancel}>Cancel</Button>
                            <Button onClick={handleSave}>Save Changes</Button>
                        </div>
                    )}
                    
                    <div>
                        <h2 className="text-2xl font-headline font-bold text-foreground mb-4">
                            My Clubs ({myClubs?.length ?? 0})
                        </h2>
                         {isLoadingClubs && <p>Loading clubs...</p>}
                         {myClubs && myClubs.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myClubs.map((club) => {
                                const userRole = club.ownerId === user.uid ? 'owner' : 'member';
                                return <ClubCard key={club.id} club={club} userRole={userRole} />;
                            })}
                            </div>
                        ) : (
                            !isLoadingClubs && (
                                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                                    <p className="text-xl font-semibold">You haven't joined any clubs yet.</p>
                                    <p className="text-muted-foreground mt-2">Find a new club to join on the main dashboard.</p>
                                    <Button asChild className="mt-4">
                                        <Link href="/">Find Clubs</Link>
                                    </Button>
                                </div>
                            )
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
