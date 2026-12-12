import IssueDetailView from '@/components/IssueDetailView';

export default async function IssueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <IssueDetailView issueId={decodeURIComponent(id)} />;
}
