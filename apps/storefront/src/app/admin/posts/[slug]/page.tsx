import PostEditorPage from '@/features/admin/posts/components/editor/PostEditorPage';

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function AdminPostPage({ params }: Props) {
  const { slug } = await params;

  return <PostEditorPage initialSlug={slug} />;
}
