import { NextRequest, NextResponse } from 'next/server';
import { canSeePage, filterByPage, noPageAccess, requireScopedUser, visiblePageIds } from '@/lib/access';

// Instagram publishing waits for Instagram to process the media
export const maxDuration = 300;
import { requireAuth, requireRole } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/server';
import { replacePlaceholders } from '@/lib/placeholders';
import { UUID_RE, pageRequiresApproval } from '@/lib/review/guards';
import { normalizeMediaType } from '@/lib/publisher';
import { instagramPublishConstraints, normalizeIncomingMediaUrl, publishDraftMedia, signPostMedia } from '@/lib/media/server';
import { normalizePlatform } from '@/lib/instagram/rules';
import { cleanBioUrl } from '@/lib/bio/rules';
import { directPostDecision } from '@/lib/instagram/release';
import { instagramPublishingEnabled, instagramRowProblem } from '@/lib/instagram/server';
import { facebookAppPublishingEnabled, linkedinPublishingEnabled, xPublishingEnabled } from '@/lib/social/switches';
import { deleteFromPlatform } from '@/lib/social/platformDelete';
import { claimAndPublishInstagram, instagramAppPublishingEnabled } from '@/lib/instagram/appPublish';
import { claimAndPublishFacebook, type FacebookPostRow } from '@/lib/facebook/publish';
import {
  attachSocialIdentities, isSocialPlatform, loadConnectionsLite, loadPageMappings, pageSocialProblem, pickMappingFor,
  socialMediaUrlProblem, socialPublishConstraints, socialTextProblem,
} from '@/lib/social/server';

// Direct (non-approval) scheduling path. All data access is server-side via the service role.
// n8n "Facebook Daily Scheduled Publisher" publishes rows with status='pending' once scheduled_for
// has passed (daily 6 AM run); same-day posts and "publish now" go straight to the n8n webhook.
// LinkedIn / X rows are stored 'pending' (only while their switch is on) for the app's social
// runner (/api/publish/social-run); they never go to the webhook and can't be published now.
// Facebook pages set to publish_via='app' never use the webhook either: "publish now" publishes
// here with the page's own token, and same-day/future posts wait for the app runner.


// GET - Fetch all posts
export async function GET() {
  const auth = await requireScopedUser();
  if (auth.error) return auth.error;

  const supabase = auth.supabase;
  const { data: allPosts, error } = await supabase
    .from('facebook_scheduled_posts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('posts GET', error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
  // Only posts for pages this user can access on Facebook (admins: all)
  const data = filterByPage(auth.scope, (allPosts || []) as { facebook_page_id: string }[]) as typeof allPosts;
  // Review-workflow posts still hold private draft media until scheduled
  await signPostMedia(supabase, data || []);
  await attachSocialIdentities(supabase, data || []);
  return NextResponse.json({ posts: data });
}

// POST - Create a new post
export async function POST(request: NextRequest) {
  // Viewers are Internal View Only: they can see posts but not create, delete or publish them
  const { error: authError } = await requireRole(['admin', 'manager']);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { facebook_page_id, franchise_name, post_content, link_url, scheduled_for, publish_now, media_url, city, base_url, phone } = body;

    if (!facebook_page_id || !post_content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    {
      const scoped = await requireScopedUser(['admin', 'manager']);
      if (scoped.error) return scoped.error;
      if (!canSeePage(scoped.scope, String(facebook_page_id))) return noPageAccess();
    }

    // Approval workflow is enforced server-side, not just in the form
    if (await pageRequiresApproval(String(facebook_page_id))) {
      return NextResponse.json(
        { error: "This page's client requires approval. Submit it as a draft through the approval workflow." },
        { status: 409 }
      );
    }

    // Instagram / LinkedIn / X: refused while that platform's switch is off; never "publish now";
    // never the Facebook webhook (lib/instagram/release.ts)
    const platform = normalizePlatform(body.platform);
    if (!platform) return NextResponse.json({ error: 'platform must be facebook, instagram, linkedin or x' }, { status: 400 });
    const decision = directPostDecision({
      platform, publishNow: !!publish_now, instagramEnabled: instagramPublishingEnabled(),
      linkedinEnabled: linkedinPublishingEnabled(), xEnabled: xPublishingEnabled(),
      instagramAppPublishing: instagramAppPublishingEnabled(),
    });
    // Instagram "publish now" by the app itself (INSTAGRAM_APP_PUBLISHING_ENABLED)
    const igAppPublishNow = platform === 'instagram' && instagramAppPublishingEnabled() && !!publish_now;
    if (!decision.ok) return NextResponse.json({ error: decision.error }, { status: decision.status });
    const postGroupId = body.post_group_id ? String(body.post_group_id) : null;
    if (postGroupId && !UUID_RE.test(postGroupId)) return NextResponse.json({ error: 'Invalid post_group_id' }, { status: 400 });

    const placeholderValues = {
      city: city || '',
      franchise_name: franchise_name || '',
      location_number: body.location_number || '',
      base_url: base_url || '',
      phone: phone || '',
    };
    const mediaType = normalizeMediaType(body.media_type);
    const processedContent = replacePlaceholders(post_content, placeholderValues);
    // Instagram has no link cards; X keeps links in the text itself
    const processedLinkUrl = mediaType || platform === 'instagram' || platform === 'x' ? '' : replacePlaceholders(link_url || '', placeholderValues);

    let scheduledIso: string | null = null;
    if (scheduled_for && !publish_now) {
      const d = new Date(scheduled_for);
      if (isNaN(d.getTime())) return NextResponse.json({ error: 'Invalid schedule date' }, { status: 400 });
      scheduledIso = d.toISOString();
    }
    if (platform !== 'facebook' && !scheduledIso && !igAppPublishNow) {
      const label = platform === 'instagram' ? 'Instagram' : platform === 'linkedin' ? 'LinkedIn' : 'X';
      return NextResponse.json({ error: `${label} posts need a schedule date` }, { status: 400 });
    }
    // Direct posts schedule immediately, so uploaded (private) media is copied to the public
    // bucket now: n8n/Facebook fetch media_url unauthenticated once the row is 'pending'.
    const supabase = createServiceClient();

    // Every Facebook page publishes from the app: "publish now" publishes after the insert below;
    // scheduled posts are published by the app's runner (Vercel Cron) when due. No n8n webhook.
    const appPublishing = platform === 'facebook';
    if (appPublishing && !facebookAppPublishingEnabled()) {
      return NextResponse.json({ error: 'Facebook publishing is turned off (FACEBOOK_APP_PUBLISHING_ENABLED).' }, { status: 409 });
    }
    const appPublishNow = appPublishing && !!publish_now;
    const incoming = normalizeIncomingMediaUrl(media_url);
    if (mediaType && !incoming.ok) return NextResponse.json({ error: 'Invalid media_url' }, { status: 400 });
    if (platform === 'instagram') {
      const { data: igPages } = await supabase
        .from('facebook_pages').select('ig_user_id').eq('facebook_page_id', String(facebook_page_id));
      const igUserId = (igPages || []).map((p: { ig_user_id: string | null }) => p.ig_user_id).find(Boolean) || null;
      const problem = instagramRowProblem({
        caption: processedContent, mediaType, mediaUrl: incoming.ok ? incoming.value : null, igUserId,
      });
      if (problem) return NextResponse.json({ error: `Instagram: ${problem}` }, { status: 400 });
    }
    // Instagram: link in bio tile link (placeholders allowed)
    const bio = platform === 'instagram' ? cleanBioUrl(replacePlaceholders(String(body.bio_link_url || '').trim(), placeholderValues)) : null;
    if (bio && !bio.ok) return NextResponse.json({ error: `Instagram bio_link: ${bio.error}` }, { status: 400 });
    if (isSocialPlatform(platform)) {
      const label = platform === 'x' ? 'X' : 'LinkedIn';
      const mediaValue = mediaType && incoming.ok ? incoming.value : null;
      const mappings = await loadPageMappings(supabase, [String(facebook_page_id)]);
      const page = pickMappingFor(platform, mappings.get(String(facebook_page_id)));
      if (!page) return NextResponse.json({ error: `${label}: page not found` }, { status: 400 });
      const connections = await loadConnectionsLite(supabase, [page.linkedin_connection_id, page.x_connection_id]);
      const problem = pageSocialProblem(platform, page, connections)
        || socialMediaUrlProblem(platform, mediaType, mediaValue)
        || socialTextProblem(platform, processedContent, { hasMedia: !!mediaValue, hasLink: !!processedLinkUrl });
      if (problem) return NextResponse.json({ error: `${label}: ${problem}` }, { status: 400 });
    }
    let publicMediaUrl: string | null = null;
    if (mediaType && incoming.ok) {
      const constraints = platform === 'instagram' ? instagramPublishConstraints(mediaType)
        : isSocialPlatform(platform) ? socialPublishConstraints(platform, mediaType) : {};
      const published = await publishDraftMedia(supabase, incoming.value, mediaType, constraints);
      if (!published.ok) return NextResponse.json({ error: `Media not published: ${published.error}` }, { status: 400 });
      publicMediaUrl = published.url;
    }

    // Save first to get the post ID
    const { data: saved, error: insertErr } = await supabase
      .from('facebook_scheduled_posts')
      .insert({
        facebook_page_id,
        franchise_name,
        location_number: body.location_number || null,
        post_content: processedContent,
        link_url: processedLinkUrl || null,
        // app "publish now": stored as due now, then claimed and published below
        scheduled_for: appPublishNow || igAppPublishNow ? new Date().toISOString() : scheduledIso,
        status: publish_now && !appPublishNow && !igAppPublishNow ? 'published' : 'pending',
        published_at: publish_now && !appPublishNow && !igAppPublishNow ? new Date().toISOString() : null,
        media_url: publicMediaUrl,
        media_type: mediaType,
        platform,
        post_group_id: postGroupId,
        ...(bio && bio.ok && bio.value ? { bio_link_url: bio.value } : {}),
      })
      .select('*')
      .single();
    if (insertErr || !saved) {
      console.error('posts POST insert', insertErr);
      return NextResponse.json({ error: 'Failed to save post' }, { status: 500 });
    }

    if (igAppPublishNow) {
      const result = await claimAndPublishInstagram(supabase, saved);
      if (result.ok) {
        return NextResponse.json({ success: true, message: 'Published to Instagram', post: { ...saved, status: 'published', facebook_post_id: result.mediaId } });
      }
      return NextResponse.json({ error: `Instagram post saved but not published: ${result.error}` }, { status: 502 });
    }

    if (appPublishNow) {
      const result = await claimAndPublishFacebook(supabase, saved as FacebookPostRow);
      if (result.status === 'published') {
        return NextResponse.json({ success: true, message: 'Post published successfully', post: { ...saved, status: 'published', facebook_post_id: result.facebookPostId } });
      }
      const why = result.status === 'failed' ? result.error : result.reason;
      return NextResponse.json({ error: `Post saved but not published: ${why}` }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: 'Post scheduled successfully', post: saved });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Delete a post
export async function DELETE(request: NextRequest) {
  // Viewers are Internal View Only: they can see posts but not create, delete or publish them
  const { error: authError } = await requireRole(['admin', 'manager']);
  if (authError) return authError;

  const postId = new URL(request.url).searchParams.get('id');
  if (!postId || !UUID_RE.test(postId)) {
    return NextResponse.json({ error: 'Valid post ID is required' }, { status: 400 });
  }

  const supabase = createServiceClient();
  {
    const scoped = await requireScopedUser(['admin', 'manager']);
    if (scoped.error) return scoped.error;
    const { data: owner } = await supabase.from('facebook_scheduled_posts').select('facebook_page_id').eq('id', postId).maybeSingle();
    if (owner && !canSeePage(scoped.scope, String((owner as { facebook_page_id: string }).facebook_page_id))) return noPageAccess();
  }

  // ?from_platform=1: delete the published post on Facebook / Instagram / LinkedIn first; the app's record is
  // only removed once the platform has deleted it, so a refusal never leaves a live post untracked.
  const fromPlatform = new URL(request.url).searchParams.get('from_platform') === '1';
  let alreadyGone = false;
  if (fromPlatform) {
    const { data: post } = await supabase.from('facebook_scheduled_posts')
      .select('id, status, platform, facebook_page_id, facebook_post_id, platform_post_id').eq('id', postId).maybeSingle();
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    if (post.status !== 'published') {
      return NextResponse.json({ error: 'Only published posts can be deleted from the platform' }, { status: 409 });
    }
    const result = await deleteFromPlatform(supabase, post);
    if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status });
    alreadyGone = result.alreadyGone;
  }

  const { error } = await supabase.from('facebook_scheduled_posts').delete().eq('id', postId);
  if (error) {
    console.error('posts DELETE', error);
    return NextResponse.json({ error: fromPlatform ? 'Deleted from the platform, but failed to remove it from the app; refresh and remove it from the list' : 'Failed to delete post' }, { status: 500 });
  }
  return NextResponse.json({ success: true, deleted_from_platform: fromPlatform, already_gone: alreadyGone });
}
