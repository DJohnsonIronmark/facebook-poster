'use client';

import { useState } from 'react';
import type { ScheduledPost } from '@/app/page';
import PlatformBadge from './PlatformBadge';
import { publishedPostUrl } from '@/lib/social/rules';

interface PostListProps {
  posts: ScheduledPost[];
  loading: boolean;
  emptyMessage: string;
  showPublishButton: boolean;
  onPostDeleted: (postId: string) => void;
  onPostPublished: (postId: string) => void;
  /** false for Internal View Only (viewer) accounts: hides Publish Now and Delete */
  canEdit?: boolean;
}

export default function PostList({
  posts,
  loading,
  emptyMessage,
  showPublishButton,
  onPostDeleted,
  onPostPublished,
  canEdit = true,
}: PostListProps) {
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async (post: ScheduledPost) => {
    setError(null);
    setPublishingId(post.id);

    try {
      const response = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: post.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to publish post');
      }

      onPostPublished(post.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish');
    } finally {
      setPublishingId(null);
    }
  };

  // fromPlatform: also delete the published post on Facebook / Instagram / LinkedIn (the app record is removed
  // only after the platform confirms). Without it, only the app's record goes.
  const handleDelete = async (postId: string, fromPlatform: string | null = null) => {
    const question = fromPlatform
      ? `Delete this post from ${fromPlatform}? It will be removed from the live ${fromPlatform} account and from this list. This can't be undone.`
      : 'Remove this post from the app? (A post that is already published stays live on the platform.)';
    if (!confirm(question)) return;

    setError(null);
    setDeletingId(postId);

    try {
      const response = await fetch(`/api/posts?id=${postId}${fromPlatform ? '&from_platform=1' : ''}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete post');
      }

      onPostDeleted(postId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Not scheduled';
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const truncateText = (text: string, maxLength: number = 150) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading posts...</span>
        </div>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="text-center text-gray-500">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-lg font-medium">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {posts.map((post) => (
        <div key={post.id} className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-medium text-gray-900">
                  {post.location_number ? `${post.location_number} - ` : ''}{post.franchise_name}
                </h3>
                <p className="text-sm text-gray-500">
                  {post.platform === 'linkedin' ? `LinkedIn: ${post.linkedin_org_name || 'company page'}`
                    : post.platform === 'x' ? `X: ${post.x_username ? `@${post.x_username}` : 'account'}`
                    : `Page ID: ${post.facebook_page_id}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PlatformBadge platform={post.platform} />
                {post.status === 'published' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Published
                  </span>
                ) : post.status === 'publishing' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                    Publishing…
                  </span>
                ) : post.status === 'failed' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Failed
                  </span>
                ) : post.scheduled_for ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Scheduled
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    Draft
                  </span>
                )}
              </div>
            </div>

            {post.status === 'failed' && post.publish_error && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2 mb-3 text-sm" role="status">
                <span className="font-medium">Publishing failed:</span> {post.publish_error}
              </div>
            )}

            {/* Content */}
            <div className="bg-gray-50 rounded-lg p-3 mb-3">
              <p className="text-gray-700 whitespace-pre-wrap">{truncateText(post.post_content)}</p>
            </div>

            {/* Link */}
            {post.link_url && (
              <div className="mb-3">
                <a
                  href={post.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  {post.link_url}
                </a>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t">
              <div className="text-sm text-gray-500">
                {post.status === 'published' ? (
                  <>Published: {formatDate(post.published_at)}</>
                ) : (
                  <>Scheduled: {formatDate(post.scheduled_for)}</>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* Published LinkedIn / X posts link to the live post */}
                {post.status === 'published' && (post.platform === 'linkedin' || post.platform === 'x') && (() => {
                  const href = publishedPostUrl(post.platform, post.platform_post_id, post.x_username);
                  return href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer"
                      className={`px-3 py-1.5 text-sm rounded-lg ${post.platform === 'x' ? 'bg-gray-900 text-white hover:bg-black' : 'bg-[#0a66c2] text-white hover:bg-[#004182]'}`}>
                      {post.platform === 'x' ? 'View on X' : 'View on LinkedIn'}
                    </a>
                  ) : null;
                })()}
                {/* Preview Link - only for published Facebook posts with facebook_post_id */}
                {post.status === 'published' && post.facebook_post_id && (post.platform || 'facebook') === 'facebook' && (
                  <a
                    href={`https://www.facebook.com/${post.facebook_post_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-blue-100 text-blue-700 text-sm rounded-lg hover:bg-blue-200 flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    View on Facebook
                  </a>
                )}
                {/* "Publish now" goes through the Facebook webhook; other platforms publish on schedule only */}
                {canEdit && showPublishButton && ((post.platform || 'facebook') === 'facebook' || post.platform === 'instagram') && post.status === 'pending' && (
                  <button
                    onClick={() => handlePublish(post)}
                    disabled={publishingId === post.id}
                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {publishingId === post.id ? (
                      <span className="flex items-center gap-1">
                        <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Publishing...
                      </span>
                    ) : (
                      'Publish Now'
                    )}
                  </button>
                )}
                {canEdit && post.status === 'published'
                  && ((((post.platform || 'facebook') === 'facebook' || post.platform === 'instagram') && post.facebook_post_id)
                    || (post.platform === 'linkedin' && post.platform_post_id)) && (() => {
                  const where = post.platform === 'instagram' ? 'Instagram' : post.platform === 'linkedin' ? 'LinkedIn' : 'Facebook';
                  return (
                    <button
                      onClick={() => handleDelete(post.id, where)}
                      disabled={deletingId === post.id}
                      className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deletingId === post.id ? 'Deleting...' : `Delete from ${where}`}
                    </button>
                  );
                })()}
                {canEdit && (
                  <button
                    onClick={() => handleDelete(post.id)}
                    disabled={deletingId === post.id}
                    title={post.status === 'published' ? 'Removes it from this app only; the published post stays live' : undefined}
                    className="px-3 py-1.5 bg-red-100 text-red-700 text-sm rounded-lg hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deletingId === post.id ? 'Deleting...' : post.status === 'published' ? 'Remove from list' : 'Delete'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
