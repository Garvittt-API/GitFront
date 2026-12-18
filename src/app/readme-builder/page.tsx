import { Builder } from '@/components/builder';

export const metadata = {
  title: 'README Studio — GitFront',
  description: 'Build your GitHub profile README from a template.',
};

interface ReadmeBuilderPageProps {
  searchParams: Promise<{ username?: string; template?: string }>;
}

export default async function ReadmeBuilderPage({ searchParams }: ReadmeBuilderPageProps) {
  const params = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your next README starts here.</h1>
        <p className="mt-2 text-muted-foreground">
          Choose a look. Make it yours with your GitHub profile. No sign-in to preview.
        </p>
      </div>
      <Builder studio="readme" initialUsername={params.username} initialTemplate={params.template} />
    </div>
  );
}
