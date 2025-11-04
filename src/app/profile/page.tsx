
'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClubCard } from '@/components/dashboard/club-card';
import { Pencil, Loader2, UserPlus, Mail, Link as LinkIcon, Plus, Trash, Bell, Trash2, MessageSquare } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, useDoc, setDocumentNonBlocking, useAuth } from '@/firebase';
import { collection, where, query, doc, deleteDoc } from 'firebase/firestore';
import type { Club, UserProfile, UserLink, NotificationSettings, ClubEvent } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const defaultNotificationSettings: NotificationSettings = {
  newEvents: true,
  clubAnnouncements: true,
  suggestionUpdates: true,
};

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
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
      setFormData({
        ...userProfile,
        links: userProfile.links || [],
        notificationSettings: userProfile.notificationSettings || defaultNotificationSettings,
      });
    } else if (user && !isLoadingProfile) {
      setFormData({
        name: user.displayName || '',
        email: user.email || '',
        username: '',
        bio: '',
        links: [],
        notificationSettings: defaultNotificationSettings,
      });
    }
  }, [user, userProfile, isLoadingProfile]);


  const myClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
  }, [firestore, user]);

  const { data: myClubs, isLoading: isLoadingClubs } = useCollection<Club>(myClubsQuery);
  const myClubIds = useMemo(() => myClubs?.map(c => c.id) || [], [myClubs]);
  
  const myEventsQuery = useMemoFirebase(() => {
    if (!firestore || myClubIds.length === 0) return null;
    return query(collection(firestore, 'events'), where('clubId', 'in', myClubIds));
  }, [firestore, myClubIds]);
  const { data: myEvents } = useCollection<ClubEvent>(myEventsQuery);


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLinkChange = (index: number, field: 'platform' | 'url', value: string) => {
    const newLinks = [...(formData.links || [])];
    newLinks[index] = { ...newLinks[index], [field]: value };
    setFormData(prev => ({ ...prev, links: newLinks }));
  };

  const addLink = () => {
    const newLinks = [...(formData.links || []), { platform: '', url: '' }];
    setFormData(prev => ({ ...prev, links: newLinks }));
  };

  const removeLink = (index: number) => {
    const newLinks = (formData.links || []).filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, links: newLinks }));
  };

  const handleNotificationChange = (key: keyof NotificationSettings, value: boolean) => {
    setFormData(prev => ({
      ...prev,
      notificationSettings: {
        ...(prev.notificationSettings || defaultNotificationSettings),
        [key]: value,
      },
    }));
  };

  const handleCancel = () => {
    if (userProfile) {
       setFormData({
        ...userProfile,
        links: userProfile.links || [],
        notificationSettings: userProfile.notificationSettings || defaultNotificationSettings,
      });
    }
    setIsEditing(false);
  };
  
  const handleSave = () => {
    if (!userProfileRef) return;
    
    const payload: Partial<UserProfile> = {
        name: formData.name,
        username: formData.username,
        bio: formData.bio,
        links: formData.links?.filter(link => link.platform && link.url),
        notificationSettings: formData.notificationSettings,
    };
    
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
            avatarUrl: user.photoURL || '',
            ...payload
        };
        setDocumentNonBlocking(userProfileRef, newProfile, { merge: true });
        toast({ title: 'Profile Created!', description: 'Welcome to Clink Collective!' });
    }
    setIsEditing(false);
  };

  const handleDeleteAccount = async () => {
    if (!user || !firestore) return;
    try {
        // First, delete the user's profile document from Firestore.
        if (userProfileRef) {
            await deleteDoc(userProfileRef);
        }
        // Then, delete the user's authentication record.
        await auth.currentUser?.delete();
        toast({ title: "Account Deleted", description: "Your account has been permanently deleted." });
        router.push('/');
    } catch (error: any) {
        console.error("Account deletion error:", error);
        toast({
            variant: "destructive",
            title: "Deletion Failed",
            description: "An error occurred while deleting your account. You may need to re-authenticate.",
        });
    }
  }

  const handleMessage = () => {
      if (!userProfile) return;
      router.push(`/messages?start_convo=${userProfile.id}`);
  }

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
  if (!userProfile && !isEditing) {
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
            <div className="space-y-8">
              <Card>
                  <CardHeader className="flex flex-col items-center text-center space-y-4 p-8 bg-muted/30 relative">
                      <div className="relative">
                          <Avatar className="h-24 w-24 border-4 border-background">
                              <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                              <AvatarFallback>{formData.name?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
                          </Avatar>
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
                      <div className="absolute top-4 right-4 flex gap-2">
                        {!isEditing && (
                            <Button variant="outline" size="icon" className="h-9 w-9 rounded-full" onClick={() => setIsEditing(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Profile</span>
                            </Button>
                        )}
                      </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                      <div className="space-y-2">
                          <Label className="text-lg font-semibold font-headline">About Me</Label>
                          {isEditing ? (
                              <Textarea name="bio" value={formData.bio || ''} onChange={handleInputChange} placeholder="Tell us a little about yourself..." className="min-h-[100px]" />
                          ) : (
                              <p className="text-muted-foreground">{formData.bio || "No bio yet."}</p>
                          )}
                      </div>
                      <Separator/>
                      <div className="space-y-4">
                        <Label className="text-lg font-semibold font-headline flex items-center gap-2">
                          <LinkIcon className="h-5 w-5" />
                          Links
                        </Label>
                        {isEditing ? (
                          <div className="space-y-4">
                            {(formData.links || []).map((link, index) => (
                              <div key={index} className="flex gap-2">
                                <Input
                                  placeholder="Platform (e.g., Twitter)"
                                  value={link.platform}
                                  onChange={(e) => handleLinkChange(index, 'platform', e.target.value)}
                                />
                                <Input
                                  placeholder="URL (e.g., https://...)"
                                  value={link.url}
                                  onChange={(e) => handleLinkChange(index, 'url', e.target.value)}
                                />
                                <Button variant="ghost" size="icon" onClick={() => removeLink(index)}>
                                  <Trash className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                            <Button variant="outline" size="sm" onClick={addLink}>
                              <Plus className="mr-2 h-4 w-4" /> Add Link
                            </Button>
                          </div>
                        ) : (
                          formData.links && formData.links.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {formData.links.map((link, index) => (
                                <Button asChild variant="outline" key={index}>
                                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                                    {link.platform}
                                  </a>
                                </Button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-muted-foreground text-sm">No links added yet.</p>
                          )
                        )}
                      </div>
                  </CardContent>
                  {isEditing && (
                      <CardFooter className="flex justify-end gap-2">
                          <Button variant="outline" onClick={handleCancel}>Cancel</Button>
                          <Button onClick={handleSave}>Save Changes</Button>
                      </CardFooter>
                  )}
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notification Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label className="text-base">New Events</Label>
                      <p className="text-sm text-muted-foreground">Notify me when a club schedules a new event.</p>
                    </div>
                    <Switch
                      checked={formData.notificationSettings?.newEvents}
                      onCheckedChange={(checked) => handleNotificationChange('newEvents', checked)}
                      disabled={!isEditing}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label className="text-base">Club Announcements</Label>
                      <p className="text-sm text-muted-foreground">Notify me when a club owner sends a message.</p>
                    </div>
                    <Switch
                      checked={formData.notificationSettings?.clubAnnouncements}
                      onCheckedChange={(checked) => handleNotificationChange('clubAnnouncements', checked)}
                      disabled={!isEditing}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label className="text-base">Suggestion Updates</Label>
                      <p className="text-sm text-muted-foreground">Notify me about new podcast suggestions and votes.</p>
                    </div>
                    <Switch
                      checked={formData.notificationSettings?.suggestionUpdates}
                      onCheckedChange={(checked) => handleNotificationChange('suggestionUpdates', checked)}
                      disabled={!isEditing}
                    />
                  </div>
                </CardContent>
                 {isEditing && (
                      <CardFooter className="flex justify-end gap-2">
                          <Button variant="outline" onClick={handleCancel}>Cancel</Button>
                          <Button onClick={handleSave}>Save Settings</Button>
                      </CardFooter>
                  )}
              </Card>
              
              <div>
                  <h2 className="text-2xl font-headline font-bold text-foreground mb-4">
                      My Clubs ({myClubs?.length ?? 0})
                  </h2>
                   {isLoadingClubs && <p>Loading clubs...</p>}
                   {myClubs && myClubs.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {myClubs.map((club) => {
                          const userRole = club.ownerId === user.uid ? 'owner' : 'member';
                          return <ClubCard key={club.id} club={club} events={myEvents || []} userRole={userRole} />;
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

               <Card className="border-destructive">
                <CardHeader>
                    <CardTitle className="text-destructive">Danger Zone</CardTitle>
                </CardHeader>
                <CardContent>
                    <CardDescription>
                      Permanently deleting your account is an irreversible action. All your data, including club ownership and memberships, will be removed.
                    </CardDescription>
                </CardContent>
                <CardFooter>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete My Account
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeleteAccount}>Yes, delete my account</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
              </Card>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
