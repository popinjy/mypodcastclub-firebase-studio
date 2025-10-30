
'use client';

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Leaf, LogIn, ArrowLeft } from 'lucide-react';
import { useAuth, useUser, initiateEmailSignIn, initiatePasswordReset } from '@/firebase';
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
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
import { Label } from "@/components/ui/label";

const formSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

export default function LoginPage() {
  const auth = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [resetEmail, setResetEmail] = useState("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (user) {
      router.push('/');
    }
  }, [user, router]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    if (auth) {
      initiateEmailSignIn(auth, values.email, values.password);
    } else {
        toast({
            variant: "destructive",
            title: "Authentication service not available.",
            description: "Please try again later.",
        });
    }
  }

  const handlePasswordReset = async () => {
    if (!auth) {
        toast({ variant: 'destructive', title: "Authentication service not available." });
        return;
    }
    if (!resetEmail) {
        toast({ variant: 'destructive', title: "Email required", description: "Please enter your email address." });
        return;
    }
    try {
        await initiatePasswordReset(auth, resetEmail);
        toast({
            title: "Password Reset Email Sent",
            description: `If an account exists for ${resetEmail}, you will receive an email with instructions.`,
        });
        setResetEmail("");
    } catch (error: any) {
        console.error("Password reset error:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to send password reset email. Please try again.",
        });
    }
  };


  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-8">
      <div className="absolute top-8 left-8 flex items-center gap-2 z-10">
        <div className="bg-primary rounded-lg p-2 text-primary-foreground">
          <Leaf className="w-5 h-5" />
        </div>
        <Link href="/" className="text-lg font-headline font-semibold">Clink Collective</Link>
      </div>

      <Card className="z-10 w-full max-w-md animate-fade-in-up">
        <CardHeader>
          <div className="flex items-center gap-4 relative">
             <Button onClick={() => router.back()} variant="outline" size="icon" className="absolute -left-12 h-8 w-8">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Go back</span>
            </Button>
            <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit">
                <LogIn className="w-8 h-8" />
            </div>
          </div>
          <div className="text-center pt-4">
            <CardTitle className="font-headline text-3xl">Welcome Back</CardTitle>
            <CardDescription>Log in to access your podcast clubs.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="name@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex justify-between items-center">
                        <FormLabel>Password</FormLabel>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="link" type="button" className="p-0 h-auto text-xs">Forgot Password?</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Reset Password</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Enter your email address below and we'll send you a link to reset your password.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <div className="grid gap-2 py-2">
                                    <Label htmlFor="reset-email">Email</Label>
                                    <Input
                                        id="reset-email"
                                        type="email"
                                        value={resetEmail}
                                        onChange={(e) => setResetEmail(e.target.value)}
                                        placeholder="name@example.com"
                                    />
                                </div>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handlePasswordReset}>Send Reset Link</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full">Log In</Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
       <div className="absolute bottom-8 text-center z-10 text-sm text-foreground/60">
            <p>Don't have an account? <Link href="/signup" className="underline hover:text-primary">Sign up</Link></p>
        </div>
    </div>
  );
}
