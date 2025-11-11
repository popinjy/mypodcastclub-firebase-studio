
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
import { Lightbulb, LogIn, ArrowLeft } from 'lucide-react';
import { useFirebase, useAuth, useUser, initiateEmailSignIn, initiatePasswordReset, initiateGoogleSignIn, initiateAppleSignIn } from '@/firebase';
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
import { Separator } from "@/components/ui/separator";

const formSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const GoogleIcon = () => (
    <svg className="h-5 w-5" viewBox="0 0 24 24">
        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.16H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.84l3.66-2.75z" />
        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.16l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);

const AppleIcon = () => (
    <svg className="h-5 w-5" viewBox="0 0 24 24">
        <path fill="currentColor" d="M17.47,15.65a7.1,7.1,0,0,1-2.34.52,3.22,3.22,0,0,1-1.49-.35,3.48,3.48,0,0,1-1.2-1,4.78,4.78,0,0,1-.83-1.63,6.38,6.38,0,0,1-.31-2.1,5.17,5.17,0,0,1,.8-3.11,3.49,3.49,0,0,1,3-1.6,3.13,3.13,0,0,1,1.35.3,3.28,3.28,0,0,1,1.15,1,4.28,4.28,0,0,1,.73,1.52,1,1,0,0,1-1.39.75,3.31,3.31,0,0,0-1.89-.6,2.2,2.2,0,0,0-2.31,2.4,4.24,4.24,0,0,0,.34,1.8,2,2,0,0,0,1,1.13,1.7,1.7,0,0,0,1.21.08,2.7,2.7,0,0,0,2-1.35,1,1,0,1,1,1.24.78A6.8,6.8,0,0,1,17.47,15.65Zm.5-12.83a2.38,2.38,0,0,1,1.61.69,2.5,2.5,0,0,1,1,1.78,2.39,2.39,0,0,1-1.61.68,2.5,2.5,0,0,1-1-1.78A2.52,2.52,0,0,1,17.97,2.82Z" />
    </svg>
);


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

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (auth) {
        try {
            await initiateEmailSignIn(auth, values.email, values.password);
            // On success, the onAuthStateChanged listener in provider will handle redirect
        } catch (error: any) {
            console.error("Login error:", error);
            // https://firebase.google.com/docs/auth/admin/errors
            let errorMessage = "An authentication error occurred. Please try again.";
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
                errorMessage = "Invalid email or password. Please check your credentials and try again.";
            }
            toast({
                variant: "destructive",
                title: "Login Failed",
                description: errorMessage,
            });
        }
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
  
  const handleSocialSignIn = (provider: 'google' | 'apple') => {
      if (!auth) {
           toast({ variant: "destructive", title: "Authentication service not available." });
           return;
      }
      if (provider === 'google') {
          initiateGoogleSignIn(auth);
      } else {
          initiateAppleSignIn(auth);
      }
  }


  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-8">
      <div className="absolute top-8 left-8 flex items-center gap-2 z-10">
        <div className="bg-primary rounded-lg p-2 text-primary-foreground">
          <Lightbulb className="w-5 h-5" />
        </div>
        <Link href="/" className="text-lg font-headline font-semibold">My Podcast Club</Link>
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

            <div className="mt-6">
                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                    </div>
                </div>

                <div className="flex flex-col gap-4 mt-6">
                    <Button variant="outline" onClick={() => handleSocialSignIn('google')}>
                        <GoogleIcon />
                        <span className="ml-2">Continue with Google</span>
                    </Button>
                    <Button variant="outline" onClick={() => handleSocialSignIn('apple')}>
                        <AppleIcon />
                        <span className="ml-2">Continue with Apple</span>
                    </Button>
                </div>
            </div>

        </CardContent>
      </Card>
      
       <div className="absolute bottom-8 text-center z-10 text-sm text-foreground/60">
            <p>Don't have an account? <Link href="/signup" className="underline hover:text-primary">Sign up</Link></p>
        </div>
    </div>
  );
}
