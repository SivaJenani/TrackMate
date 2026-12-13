import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAuthFrozen } from "@/lib/demo-store";

const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "avatars";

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
    const type = file.type || "image/jpeg";
    if (!type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files can be used" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    if (isAuthFrozen()) {
      // Demo mode has no storage bucket: hand the cropped image back inline.
      return NextResponse.json({ url: `data:${type};base64,${bytes.toString("base64")}` });
    }

    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const ext = type === "image/png" ? "png" : "jpg";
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
