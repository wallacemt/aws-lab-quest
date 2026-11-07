import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { requireAdmin } from "@/lib/admin-auth";
import {
  buildTemplateVariables,
  ensureSystemTemplates,
  renderTemplateWithVariables,
} from "@/lib/admin-email-templates";
import { devAuditLog } from "@/lib/dev-audit";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderDailyPraticeInviteTemplate } from "@/features/admin/email/templates";

const TEMPLATE_CODE = "daily-practice-invite";

type Body = {
  userIds?: string[];
};

async function resolveTemplate() {
  let template = await prisma.adminEmailTemplate.findUnique({ where: { code: TEMPLATE_CODE } });
  if (!template) {
    await ensureSystemTemplates();
    template = await prisma.adminEmailTemplate.findUnique({ where: { code: TEMPLATE_CODE } });
  }
  return template && template.active ? template : null;
}

export const POST = withAdminAudit("users/engagement-invite", async (request: NextRequest) => {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) {
    return adminCheck.response;
  }

  const body = (await request.json().catch(() => ({}))) as Body;
  const userIds = Array.isArray(body.userIds) ? body.userIds.filter(Boolean) : [];
  devAuditLog("admin.users.engagement-invite.request", {
    adminUserId: adminCheck.userId,
    targetedUsers: userIds.length,
  });

  const users = await prisma.user.findMany({
    where: {
      role: "user",
      active: true,
      accessStatus: "approved",
      ...(userIds.length > 0 ? { id: { in: userIds } } : {}),
    },
    select: {
      email: true,
      name: true,
    },
    take: 500,
  });

  const dbTemplate = await resolveTemplate();

  let sent = 0;

  for (const user of users) {
    try {
      let subject: string;
      let html: string;
      if (dbTemplate) {
        const variables = buildTemplateVariables({ name: user.name ?? "aluno" });
        subject = renderTemplateWithVariables(dbTemplate.subject, variables);
        html = renderTemplateWithVariables(dbTemplate.html, variables);
      } else {
        const content = renderDailyPraticeInviteTemplate({ name: user.name });
        subject = content.subject;
        html = content.html;
      }
      await sendEmail({
        to: user.email,
        subject,
        html,
        from: process.env.RESEND_FROM_ENGAGEMENT_EMAIL,
      });
      sent += 1;
    } catch {
      // Continue sending for remaining users.
    }
  }

  devAuditLog("admin.users.engagement-invite.completed", {
    adminUserId: adminCheck.userId,
    selectedUsers: users.length,
    sent,
  });

  return NextResponse.json({ sent });
});
