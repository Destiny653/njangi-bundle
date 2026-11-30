'use client';

import { useRouter } from 'next/navigation';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserOrganisations } from '@/hooks/use-user-dashboard';

export default function PortalPage() {
  const router = useRouter();
  const { data: organisations, isLoading, isError } = useUserOrganisations();

  return (
    <div className="container mx-auto max-w-7xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Member Portal</h1>
        <p className="text-muted-foreground mt-2">
          Select an organization to access your dashboard.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-destructive/10 text-destructive rounded-lg border p-10 text-center">
          Failed to load organizations. Please try again later.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {organisations?.map((org) => (
            <Card
              key={org.id}
              className="border-border/60 hover:border-primary/50 group cursor-pointer transition-all"
              onClick={() => router.push(`/portal/${org.id}/dashboard`)}
            >
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="bg-primary/10 text-primary border-primary/20 flex h-14 w-14 items-center justify-center rounded-full border text-xl font-bold">
                  {org.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <CardTitle className="group-hover:text-primary transition-colors">
                    {org.name}
                  </CardTitle>
                  <CardDescription className="mt-1 line-clamp-1">
                    {org.description || 'No description available'}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  className="group-hover:bg-primary group-hover:text-primary-foreground w-full transition-colors"
                  variant="outline"
                >
                  Access Dashboard
                </Button>
              </CardContent>
            </Card>
          ))}

          {organisations?.length === 0 && (
            <div className="bg-muted/40 col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
              <p className="text-foreground text-lg font-medium">
                No Organizations Found
              </p>
              <p className="text-muted-foreground mt-1">
                You are not a member of any organization yet.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
