import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireApprovedUser } from "@/lib/user-auth";
import { prisma } from "@/lib/prisma";
import { THEME_PRESETS } from "@/lib/themes";
import { cacheDel, CACHE_KEYS } from "@/lib/cache";

const KNOWN_THEME_IDS = new Set(THEME_PRESETS.map((t) => t.id));

export async function PATCH(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido." }, { status: 400 });
  }

  const { themePreset, customThemeId } = body as {
    bgImageUrl?: unknown;
    themePreset?: string;
    customThemeId?: string | null;
  };

  if (themePreset !== undefined && !KNOWN_THEME_IDS.has(themePreset)) {
    return NextResponse.json({ error: "themePreset invalido." }, { status: 422 });
  }

  const data: {
    themePreset?: string;
    customColors?: Prisma.InputJsonValue | typeof Prisma.JsonNull;
  } = {};
  if (themePreset !== undefined) {
    data.themePreset = themePreset;
    // Picking a builtin preset clears any active custom theme.
    data.customColors = Prisma.JsonNull;
  }

  if (customThemeId !== undefined) {
    if (customThemeId === null) {
      data.customColors = Prisma.JsonNull;
    } else {
      // Own theme or a published community theme — both applyable.
      const theme = await prisma.userTheme.findFirst({
        where: { id: customThemeId, OR: [{ userId: auth.user.id }, { isPublic: true }] },
        select: { colors: true },
      });
      if (!theme) {
        return NextResponse.json({ error: "Tema nao encontrado." }, { status: 404 });
      }
      data.customColors = theme.colors as Prisma.InputJsonValue;
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nenhum campo para atualizar." }, { status: 400 });
  }

  const updated = await prisma.userProfile.upsert({
    where: { userId: auth.user.id },
    create: { userId: auth.user.id, ...data },
    update: data,
    select: { themePreset: true, customColors: true },
  });

  // Invalidate the profile cache so the next GET returns the updated colors.
  await cacheDel(CACHE_KEYS.userProfile(auth.user.id), CACHE_KEYS.userPublicProfile(auth.user.id));

  return NextResponse.json(updated);
}
