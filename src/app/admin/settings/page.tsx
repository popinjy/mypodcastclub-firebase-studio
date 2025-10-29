
'use client';

import { useState, useEffect, useRef } from 'react';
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
import { useClubs } from '@/context/clubs-context';
import type { Club } from '@/lib/types';
import { ArrowLeft, UploadCloud, X, Trash2 } from 'lucide-react';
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

export default function SettingsPage() {
  const { clubs, updateClub, deleteClub } = useClubs();
  const { toast } = useToast();
  const router = useRouter();
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // For this example, we'll edit the first club. In a real app, you'd have a selector.
  useEffect(() => {
    if (clubs.length > 0) {
      const clubToEdit = clubs[0];
      setSelectedClub(clubToEdit);
      setImagePreview(clubToEdit.imageUrl);
    }
  }, [clubs]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedClub) return;

    const formData = new FormData(event.currentTarget);
    const updatedClubData: Club = {
      ...selectedClub,
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      location: formData.get('location') as string,
      interests: (formData.get('interests') as string).split(',').map(i => i.trim()),
      visibility: formData.get('visibility') as 'public' | 'private',
      imageUrl: imagePreview || selectedClub.imageUrl,
    };

    updateClub(updatedClubData);
    toast({
      title: "Settings Saved",
      description: `${updatedClubData.name} has been updated.`,
    });
  };

  const handleDeleteClub = () => {
    if (!selectedClub) return;
    deleteClub(selectedClub.id);
    toast({
        variant: "destructive",
        title: "Club Closed",
        description: `${selectedClub.name} has been permanently closed.`
    });
    router.push('/admin');
  }

  if (!selectedClub) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8">
            <p>No clubs available to edit.</p>
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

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

          <form onSubmit={handleSubmit}>
            <Card>
              <CardHeader>
                <CardTitle>Edit: {selectedClub.name}</CardTitle>
                <CardDescription>Modify the details for your club below.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-2">
                  <Label htmlFor="image">Club Image</Label>
                  <div
                    className="relative mt-1 flex justify-center items-center w-full h-40 border-2 border-dashed border-input rounded-lg cursor-pointer hover:bg-muted/50"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imagePreview ? (
                      <>
                        <Image src={imagePreview} alt="Club image preview" fill className="object-cover rounded-lg" />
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
                      </>
                    ) : (
                      <div className="text-center text-muted-foreground">
                        <UploadCloud className="mx-auto h-10 w-10" />
                        <p className="mt-2 text-sm">Click to upload an image</p>
                      </div>
                    )}
                  </div>
                  <Input id="image" name="image" type="file" className="hidden" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg, image/gif" />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="name">Club Name</Label>
                  <Input id="name" name="name" defaultValue={selectedClub.name} required />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" name="description" defaultValue={selectedClub.description} required />
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="location">Location</Label>
                        <Input id="location" name="location" defaultValue={selectedClub.location} required />
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="interests">Genres (comma-separated)</Label>
                        <Input id="interests" name="interests" defaultValue={selectedClub.interests.join(', ')} />
                    </div>
                </div>

                <div className="grid gap-2">
                  <Label>Visibility</Label>
                  <RadioGroup name="visibility" defaultValue={selectedClub.visibility}>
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
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button type="submit">Save Changes</Button>
              </CardFooter>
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
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

    

    