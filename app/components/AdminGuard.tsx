"use client";
import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { useI18n } from "../lib/i18n";

// Wraps Admin-only pages. The page content is not rendered (and its data is
// not loaded) until the logged-in user is confirmed to have the Admin role.
// - Not logged in  -> back to the login page
// - Not an Admin   -> to the POS page
export default function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { t } = useI18n();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    const checkRole = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;
      if (authError || !user) {
        router.replace("/");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!active) return;
      if (profileError || profile?.role?.toLowerCase() !== "admin") {
        router.replace("/pos");
        return;
      }

      setAllowed(true);
    };

    checkRole();
    return () => {
      active = false;
    };
  }, [router]);

  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-500">
        {t("guard.checking")}
      </div>
    );
  }

  return <>{children}</>;
}
