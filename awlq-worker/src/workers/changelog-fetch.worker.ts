import { Worker } from "bullmq";
import { connection, ChangelogFetchJobData } from "../queues/index.js";
import { prisma } from "../prisma.js";
import { logger } from "../shared/logger.js";
import { sendEmail } from "../services/email.js";
import { generateUnsubscribeToken } from "../shared/unsubscribe-token.js";
import { config } from "../config.js";

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const GITHUB_REPO_OWNER = "wallacemt";
const GITHUB_REPO_NAME = "aws-lab-quest";

type GitHubRelease = {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  published_at: string | null;
};

async function fetchGitHubReleases(): Promise<GitHubRelease[]> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (token) {
    headers["Authorization"] = `token ${token}`;
  }

  const url = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases?per_page=50`;

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });

  if (!res.ok) {
    throw new Error(`GitHub API responded with ${res.status}: ${await res.text()}`);
  }

  return res.json() as Promise<GitHubRelease[]>;
}

export function createChangelogFetchWorker(): Worker {
  return new Worker<ChangelogFetchJobData>(
    "changelog-fetch",
    async (job) => {
      logger.info({ manual: job.data.manual ?? false }, "changelog-fetch: starting");

      const releases = await fetchGitHubReleases();

      for (const release of releases) {
        await prisma.changelogRelease.upsert({
          where: { githubId: release.id },
          create: {
            githubId: release.id,
            tagName: release.tag_name,
            name: release.name ?? null,
            bodyMarkdown: release.body ?? null,
            published: true,
            releasedAt: release.published_at ? new Date(release.published_at) : null,
          },
          // Do not overwrite admin-managed fields (adminSummary, highlight, published)
          // on subsequent syncs — only update the GitHub-sourced fields.
          update: {
            tagName: release.tag_name,
            name: release.name ?? null,
            bodyMarkdown: release.body ?? null,
            releasedAt: release.published_at ? new Date(release.published_at) : null,
          },
        });
      }

      // Existing imports are marked emailed by migration; only newly created rows qualify.
      const pending = await prisma.changelogRelease.findMany({
        where: { published: true, emailedAt: null },
        orderBy: { createdAt: "asc" },
        take: 10,
      });
      for (const release of pending) {
        const claim = await prisma.changelogRelease.updateMany({
          where: { id: release.id, emailedAt: null },
          data: { emailedAt: new Date() },
        });
        if (claim.count === 0) continue;
        const users = await prisma.user.findMany({
          where: {
            accessStatus: "approved",
            active: true,
            emailNotifications: true,
            notifyProductUpdateEmails: true,
          },
          select: { id: true, email: true, name: true },
          take: 1000,
        });
        const unsubscribeFooter = (userId: string) => {
          const token = generateUnsubscribeToken(userId);
          return `<p style="font-size:12px;color:#64748b">Para deixar de receber novidades, <a href="${config.app.url}/api/user/unsubscribe?token=${token}">descadastre-se aqui</a>.</p>`;
        };
        let cursor = 0;
        const sendBatch = async () => {
          while (cursor < users.length) {
            const user = users[cursor++];
            if (!user) continue;
            try {
              await sendEmail({
                to: user.email,
                subject: `Novidade no AWS Lab Quest: ${release.name ?? release.tagName}`,
                html: `<main style="font-family:Arial,sans-serif"><h1>${escapeHtml(release.name ?? release.tagName)}</h1><p>${escapeHtml(release.adminSummary ?? release.bodyMarkdown ?? "Uma nova versão foi publicada.")}</p><p><a href="${config.app.url}/changelog">Ver novidades</a></p>${unsubscribeFooter(user.id)}</main>`,
                from: process.env.RESEND_FROM_ENGAGEMENT_EMAIL,
              });
            } catch (err) {
              logger.warn(
                { err, userId: user.id, releaseId: release.id },
                "changelog-fetch: release email failed",
              );
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(5, users.length) }, () => sendBatch()));
      }

      logger.info({ releaseCount: releases.length }, "changelog-fetch: upserted releases");
    },
    {
      connection,
      concurrency: 1,
    },
  );
}
