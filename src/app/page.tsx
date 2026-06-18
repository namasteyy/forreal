import { MainLayout } from "@/frontend/components/layout/MainLayout";
import { LandingPage } from "@/frontend/components/landing/LandingPage";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export default async function Home() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy_key',
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  let user = null;
  const guestUserCookie = cookieStore.get('forreal_guest_user');
  if (guestUserCookie) {
    try {
      user = JSON.parse(decodeURIComponent(guestUserCookie.value));
    } catch (e) {
      console.error('Failed to parse guest user cookie in page.tsx', e);
    }
  }

  if (!user) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy_key',
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    const { data } = await supabase.auth.getUser();
    user = data?.user || null;
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <main className="h-screen-safe w-screen overflow-hidden">
      <MainLayout />
    </main>
  );
}
