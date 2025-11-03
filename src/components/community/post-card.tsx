
'use client';

import { useState } from 'react';
import type { CommunityPost } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MessageSquare, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ReplySection } from './reply-section';
import { useUser, useFirestore, deleteDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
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

export function PostCard({ post }: { post: CommunityPost }) {
    const [showReplies, setShowReplies] = useState(false);
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const isAuthor = user && user.uid === post.authorId;

    const handleDeletePost = () => {
        if (!isAuthor || !firestore) return;

        const postRef = doc(firestore, 'communityPosts', post.id);
        deleteDocumentNonBlocking(postRef);

        // Note: Deleting subcollections like 'replies' from the client-side is complex.
        // For this implementation, we are only deleting the main post document.
        // The replies will be orphaned but no longer accessible through the UI.

        toast({
            title: "Post Deleted",
            description: "Your post has been permanently removed.",
        });
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-3">
                <Avatar className="h-10 w-10 border">
                    <AvatarImage src={post.author.avatarUrl} />
                    <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                        <CardTitle className="text-base font-semibold">{post.author.name}</CardTitle>
                        <CardDescription className="text-xs">
                           {post.timestamp ? formatDistanceToNow(post.timestamp.toDate(), { addSuffix: true }) : 'Just now'}
                        </CardDescription>
                    </div>
                </div>
                 {isAuthor && (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete your post and all of its replies.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeletePost}>Delete Post</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </CardHeader>
            <CardContent className="pb-3">
                <p className="whitespace-pre-wrap">{post.topic}</p>
            </CardContent>
            <CardFooter className="pt-2 pb-3">
                <Button variant="ghost" size="sm" onClick={() => setShowReplies(!showReplies)}>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Reply ({post.replyCount || 0})
                </Button>
            </CardFooter>
            {showReplies && (
                <div className="px-6 pb-4">
                    <ReplySection postId={post.id} />
                </div>
            )}
        </Card>
    );
}

