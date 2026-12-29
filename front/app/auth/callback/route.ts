import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getPublicOrigin, getCookieDomain, PUBLIC_ROOT_DOMAIN } from "@/lib/utils/url";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { isDedicatedAdmin } from "@/lib/constants";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const next = searchParams.get("next") || "/myprofile";
    const redirectTo = getPublicOrigin(request);

    if (!code) {
        const fallbackRes = NextResponse.redirect(`${redirectTo}${next}`);
        fallbackRes.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        fallbackRes.headers.set("Pragma", "no-cache");
        return fallbackRes;
    }

    const host = request.headers.get("host") || "";
    const cleanHost = host.split(":")[0].toLowerCase();
    const port = host.includes(":") ? `:${host.split(":")[1]}` : "";
    const isIpAddress = /^(\d{1,3}\.){3}\d{1,3}$/.test(cleanHost) || cleanHost.includes(":") || cleanHost === "[::1]";
    const isLocalhost = cleanHost === "localhost" || cleanHost === "127.0.0.1" || cleanHost.endsWith(".localhost") || cleanHost.endsWith(".local") || isIpAddress;
    const cookieDomain = getCookieDomain(host);

    const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const cleanUrl = rawUrl.trim().replace(/\/+$/, "").replace(/^["']|["']$/g, "");
    const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim().replace(/^["']|["']$/g, "");

    // Tampung cookies sementara agar bisa diterapkan ke response redirect final
    const cookiesToSetList: Array<{ name: string; value: string; options: any }> = [];

    const supabase = createServerClient(
        cleanUrl,
        anonKey,
        {
            cookies: {
                getAll() {
                    const cookieHeader = request.headers.get("cookie") || "";
                    return cookieHeader
                        .split(";")
                        .map((c) => {
                            const [name, ...val] = c.trim().split("=");
                            return { name, value: val.join("=") };
                        })
                        .filter((c) => c.name);
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        const cookieOptions: any = {
                            ...options,
                            path: "/",
                        };
                        if (cookieDomain) {
                            cookieOptions.domain = cookieDomain;
                        }
                        cookiesToSetList.push({ name, value, options: cookieOptions });
                    });
                },
            },
        }
    );

    const { data: sessionData, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
        console.error("[AUTH CALLBACK] exchangeCodeForSession error:", error);
        const errorRedirect = NextResponse.redirect(
            `${redirectTo}/login?error=${encodeURIComponent(error.message)}`
        );
        errorRedirect.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        errorRedirect.headers.set("Pragma", "no-cache");
        return errorRedirect;
    }

    const authUser = sessionData?.user;
    let isAdmin = false;
    let member: any = null;

    if (authUser) {
        try {
            // 1. Cek di tabel members via Supabase client (berdasarkan auth id)
            const { data: mById } = await supabase
                .from("members")
                .select("id, role, email, username")
                .eq("id", authUser.id)
                .maybeSingle();
            if (mById) member = mById;


            // 2. Jika tidak ditemukan via ID, cari via email
            if (!member && authUser.email) {
                const { data: memberByEmail } = await supabase
                    .from("members")
                    .select("id, role, email, username")
                    .ilike("email", authUser.email)
                    .maybeSingle();
                if (memberByEmail) {
                    member = memberByEmail;
                }
            }

            // 3. Fallback Service Role Client untuk bypass RLS jika diperlukan
            if (!member) {
                try {
                    const serviceClient = createServiceRoleClient();
                    const { data: sMember } = await serviceClient
                        .from("members")
                        .select("id, role, email, username")
                        .eq("id", authUser.id)
                        .maybeSingle();

                    if (sMember) {
                        member = sMember;
                    } else if (authUser.email) {
                        const { data: sMemberEmail } = await serviceClient
                            .from("members")
                            .select("id, role, email, username")
                            .ilike("email", authUser.email)
                            .maybeSingle();

                        if (sMemberEmail) {
                            member = sMemberEmail;
                            // Sinkronisasi ID jika ID di tabel members berbeda dengan authUser.id
                            if (sMemberEmail.id !== authUser.id) {
                                try {
                                    await serviceClient
                                        .from("members")
                                        .update({ id: authUser.id })
                                        .eq("id", sMemberEmail.id);
                                } catch (syncErr) {
                                    console.error("[AUTH CALLBACK] Sync id failed:", syncErr);
                                }

                            }
                        }
                    }
                } catch (srErr) {
                    console.error("[AUTH CALLBACK] Service role error:", srErr);
                }
            }

            if (member && member.role === "admin") {
                isAdmin = true;
            }
        } catch (mErr) {
            console.error("[AUTH CALLBACK] Error checking member role:", mErr);
        }

        // Validasi Sistem: Jika email akun Google tidak terdaftar di tabel members, tolak login!
        if (!member) {
            console.warn(`[AUTH CALLBACK] Unauthorized login: ${authUser.email} tidak terdaftar di tabel members.`);
            await supabase.auth.signOut({ scope: "global" });
            const errorMsg = encodeURIComponent("Email tidak terdaftar. Gunakan email saat register atau hubungi admin.");
            return NextResponse.redirect(new URL(`/login?error=${errorMsg}`, request.url));
        }
    }


    // Tentukan URL tujuan
    const nextParam = searchParams.get("next");
    const isExplicitCustomPath = nextParam && nextParam !== "/myprofile" && nextParam !== "/";

    let targetUrl: string;

    const isDedicated =
        isDedicatedAdmin(member?.username) ||
        isDedicatedAdmin(authUser?.email);

    if (isDedicated) {
        if (isLocalhost) {
            targetUrl = `${redirectTo}/admin`;
        } else {
            let rootDomain = PUBLIC_ROOT_DOMAIN;
            const parts = cleanHost.split(".");
            if (parts.length >= 2) {
                if (cleanHost.endsWith(".web.id") && parts.length >= 3) {
                    rootDomain = parts.slice(-3).join(".");
                } else {
                    rootDomain = parts.slice(-2).join(".");
                }
            }
            const rootHost = `${rootDomain}${port}`;
            const defaultAdminUrl = `https://admin.${rootHost}`;
            targetUrl = process.env.NEXT_PUBLIC_ADMIN_URL
                ? `${process.env.NEXT_PUBLIC_ADMIN_URL}/`
                : `${defaultAdminUrl}/`;
        }
        console.log(`[AUTH CALLBACK] Dedicated admin user detected (${authUser?.email}), redirecting to ${targetUrl}`);
    } else if (isAdmin && !isExplicitCustomPath) {
        // User adalah ADMIN -> arahkan ke halaman login dengan modal pilih role (Admin vs Member)
        targetUrl = `${redirectTo}/login?roleSelect=1`;
        console.log(`[AUTH CALLBACK] Admin user detected (${authUser?.email}), redirecting to role selection modal: ${targetUrl}`);
    } else {
        const destination = isExplicitCustomPath ? nextParam : "/myprofile";
        targetUrl = destination.startsWith("http") ? destination : `${redirectTo}${destination}`;
        console.log(`[AUTH CALLBACK] Standard user detected (${authUser?.email}), redirecting to ${targetUrl}`);
    }

    const response = NextResponse.redirect(targetUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    response.headers.set("Pragma", "no-cache");

    // Terapkan semua cookies sesi yang telah dibuat
    cookiesToSetList.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options);
    });

    return response;
}


