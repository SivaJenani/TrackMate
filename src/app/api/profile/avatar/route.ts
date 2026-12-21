import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "avatars";
// Only formats the app renders. Anything else, SVG included, is refused.
const AVATAR_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image was sent" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "That image is too large. Pick one under 5 MB." }, { status: 400 });
    }
    const type = (file.type || "").toLowerCase();
    const ext = AVATAR_TYPES[type];
    if (!ext) {
      return NextResponse.json({ error: "Use a JPG, PNG or WebP image" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: type, upsert: true, cacheControl: "31536000" });

    if (error) {
      return NextResponse.json(
        { error: error.message.includes("Bucket not found") ? "Photo storage is not set up yet" : error.message },
        { status: 500 }
      );
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Upload failed";
    if (msg === "Unauthorized") return NextResponse.json({ error: msg }, { status: 401 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/** Removes an uploaded avatar file. Called after the profile photo is cleared. */
export async function DELETE(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
    const url = typeof body?.url === "string" ? body.url : "";
    const marker = `/object/public/${BUCKET}/`;
    const at = url.indexOf(marker);
    if (!at) return NextResponse.json({ removed: false });

    const path = decodeURIComponent(url.slice(at + marker.length).split("?")[0]);
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!path.startsWith(`${user.id}/`)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await supabase.storage.from(BUCKET).remove([path]);
    return NextResponse.json({ removed: true });
  } catch {
    return NextResponse.json({ removed: false });
  }
}
