
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Club } from '@/lib/types';
import { ArrowLeft, UploadCloud, X, Trash2, Pencil, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getOrCreateGroupConversation } from '@/lib/conversations';

export default function SettingsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  const [selectedClubId, setSelectedClubId] = useState<string>('');
  const [formData, setFormData] = useState<Partial<Club>>({});
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs, isLoading: isLoadingClubs } = useCollection<Club>(ownedClubsQuery);

  const selectedClub = useMemo(() => {
      return ownedClubs?.find(c => c.id === selectedClubId);
  }, [ownedClubs, selectedClubId]);

  useEffect(() => {
    if (ownedClubs && ownedClubs.length > 0 && !selectedClubId) {
      setSelectedClubId(ownedClubs[0].id);
    }
  }, [ownedClubs, selectedClubId]);

  useEffect(() => {
    if (selectedClub) {
      setFormData(selectedClub);
      setImagePreview(selectedClub.imageUrl);
      setIsEditing(false); // Reset editing state when club changes
    }
  }, [selectedClub]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRadioChange = (value: 'public' | 'private') => {
      setFormData(prev => ({ ...prev, visibility: value }));
  };

  const handleSwitchChange = (value: boolean, name: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // If enabling messaging, trigger conversation creation
    if (name === 'messagingEnabled' && value && firestore && selectedClub) {
        getOrCreateGroupConversation(firestore, selectedClub).then(convoId => {
            if (convoId) {
                toast({ title: "Club Chat Enabled!", description: "Members can now message in the club group chat."})
            }
        });
    }
  }

  const handleCancel = () => {
    if (selectedClub) {
        setFormData(selectedClub);
        setImagePreview(selectedClub.imageUrl);
    }
    setIsEditing(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedClub || !firestore) return;

    const clubRef = doc(firestore, 'clubs', selectedClub.id);
    
    const updatePayload: Partial<Club> = {
      name: formData.name,
      description: formData.description,
      location: formData.location,
      interests: typeof formData.interests === 'string' ? (formData.interests as string).split(',').map(i => i.trim()) : formData.interests,
      visibility: formData.visibility,
      publicCard: formData.visibility === 'private' ? formData.publicCard : false, // Only save publicCard if private
      imageUrl: imagePreview || selectedClub.imageUrl,
      messagingEnabled: formData.messagingEnabled,
    };
    
    updateDocumentNonBlocking(clubRef, updatePayload);
    
    toast({
      title: "Settings Saved",
      description: `${updatePayload.name} has been updated.`,
    });
    setIsEditing(false);
  };

  const handleDeleteClub = () => {
    if (!selectedClub || !firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'clubs', selectedClub.id));
    toast({
        variant: "destructive",
        title: "Club Closed",
        description: `${selectedClub.name} has been permanently closed.`
    });
    // Find a new club to select or navigate away
    const newSelectedId = ownedClubs?.find(c => c.id !== selectedClub.id)?.id || '';
    setSelectedClubId(newSelectedId);
    if (!newSelectedId) {
        router.push('/admin');
    }
  }

  if (isLoadingClubs) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8"><p>Loading clubs...</p></main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!ownedClubs || ownedClubs.length === 0) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 text-center">
            <h1 className="text-2xl font-bold">No Clubs Found</h1>
            <p className="text-muted-foreground mt-2">You don't own any clubs to manage settings for.</p>
            <Button asChild className="mt-4"><Link href="/">Go to Dashboard</Link></Button>
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  const FormFields = (
      <fieldset disabled={!isEditing} className="space-y-6 group/form">
        <div className="grid gap-2">
            <Label htmlFor="image">Club Image</Label>
            <div
                className={cn(
                    "relative mt-1 flex justify-center items-center w-full h-40 border-2 border-dashed border-input rounded-lg",
                    isEditing && "cursor-pointer hover:bg-muted/50"
                )}
                onClick={() => isEditing && fileInputRef.current?.click()}
            >
                {imagePreview ? (
                <>
                    <Image src={imagePreview} alt="Club image preview" fill className="object-cover rounded-lg" />
                    {isEditing && (
                         <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 h-7 w-7 z-10"
                            onClick={(e) => {
                                e.stopPropagation();
                                setImagePreview(null);
                                if(fileInputRef.current) fileInputRef.current.value = '';
                            }}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </>
                ) : (
                <div className="text-center text-muted-foreground">
                    <UploadCloud className="mx-auto h-10 w-10" />
                    <p className="mt-2 text-sm">{isEditing ? "Click to upload an image" : "No image"}</p>
                </div>
                )}
            </div>
            <Input id="image" name="image" type="file" className="hidden" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg, image/gif" />
        </div>
        
        <div className="grid gap-2">
            <Label htmlFor="name">Club Name</Label>
            <Input id="name" name="name" value={formData.name || ''} onChange={handleInputChange} required />
        </div>
        
        <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" value={formData.description || ''} onChange={handleInputChange} required />
        </div>

        <div className="grid grid-cols-2 gap-6">
            <div className="grid gap-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" value={formData.location || ''} onChange={handleInputChange} required />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="interests">Genres (comma-separated)</Label>
                <Input id="interests" name="interests" value={Array.isArray(formData.interests) ? formData.interests.join(', ') : ''} onChange={handleInputChange} />
            </div>
        </div>

        <div className="grid gap-2">
            <Label>Visibility</Label>
            <RadioGroup name="visibility" value={formData.visibility} onValueChange={handleRadioChange}>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="public" id="public" />
                    <Label htmlFor="public">Public - Anyone can find and join.</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="private" id="private" />
                    <Label htmlFor="private">Private - Only people with an invite can join.</Label>
                </div>
            </RadioGroup>
        </div>
      </fieldset>
  );

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Admin</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Club Settings
            </h1>
          </div>

        {selectedClub ? (
        <>
          <form onSubmit={handleSubmit}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                   <Select value={selectedClubId} onValueChange={setSelectedClubId} disabled={isEditing}>
                        <SelectTrigger className="w-[280px] text-2xl font-semibold leading-none tracking-tight border-none shadow-none focus:ring-0 [&>svg]:h-6 [&>svg]:w-6" >
                            <SelectValue placeholder="Select a club..." />
                        </SelectTrigger>
                        <SelectContent>
                            {ownedClubs.map(club => (
                                <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                  <CardDescription>Modify the details for your club below.</CardDescription>
                </div>
                {!isEditing && (
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit Club</span>
                    </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <TooltipProvider>
                  <Tooltip open={isEditing ? false : undefined}>
                    <TooltipTrigger asChild>
                      {FormFields}
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Click the Edit button to make changes.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                    
                {formData.visibility === 'private' && (
                    <div className="flex items-center justify-between rounded-lg border p-4 mt-4">
                        <div className="space-y-0.5">
                            <Label htmlFor="publicCard" className="text-base">Show Public Card</Label>
                            <p className="text-sm text-muted-foreground">
                                Allow non-members to find your club and follow it, but not join.
                            </p>
                        </div>
                        <Switch
                            id="publicCard"
                            name="publicCard"
                            checked={formData.publicCard || false}
                            onCheckedChange={(checked) => handleSwitchChange(checked, 'publicCard')}
                            disabled={!isEditing}
                        />
                    </div>
                )}
                 <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <Label htmlFor="messagingEnabled" className="text-base flex items-center gap-2">
                          <MessageSquare className="h-5 w-5" />
                          Club Messaging
                        </Label>
                        <p className="text-sm text-muted-foreground">
                            Enable a group chat for all club members.
                        </p>
                    </div>
                    <Switch
                        id="messagingEnabled"
                        name="messagingEnabled"
                        checked={formData.messagingEnabled || false}
                        onCheckedChange={(checked) => handleSwitchChange(checked, 'messagingEnabled')}
                        disabled={!isEditing}
                    />
                </div>
              </CardContent>
              {isEditing && (
                <CardFooter className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button type="submit">Save Changes</Button>
                </CardFooter>
              )}
            </Card>
          </form>

          <Card className="border-destructive">
            <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Closing your club is a permanent action and cannot be undone.</CardDescription>
            </CardHeader>
            <CardContent>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Close Club
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the
                                <span className="font-bold"> {selectedClub.name}</span> club and remove all associated data.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteClub}>Yes, close club</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
          </Card>
          </>
          ) : (
            <p>Select a club to see its settings.</p>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
