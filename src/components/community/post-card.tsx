
'use client';

import { useState } from 'react';
import type { CommunityPost } from '@/lib/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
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

        toast({
            title: "Post Deleted",
            description: "Your post has been permanently removed.",
        });
    }

    return (
        <Card>
            <CardContent className="p-4">
                 <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 border">
                        <AvatarImage src={post.author.avatarUrl} />
                        <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <div className="flex items-baseline gap-2">
                                <span className="font-semibold text-sm">{post.author.name}</span>
                                <span className="text-xs text-muted-foreground">
                                    {post.timestamp ? formatDistanceToNow(post.timestamp.toDate(), { addSuffix: true }) : 'Just now'}
                                </span>
                            </div>
                             {isAuthor && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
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
                        </div>
                        <div className="space-y-1">
                           <p className="text-sm whitespace-pre-wrap mt-1">{post.topic}</p>
                        </div>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="pt-0 pb-3 px-4">
                <Button variant="ghost" size="sm" onClick={() => setShowReplies(!showReplies)} className="ml-auto">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Reply ({post.replyCount || 0})
                </Button>
            </CardFooter>
            {showReplies && (
                <div className="px-4 pb-4">
                    <ReplySection postId={post.id} />
                </div>
            )}
        </Card>
    );
}
