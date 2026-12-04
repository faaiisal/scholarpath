import CourseManager from "@/components/onboarding/course-manager";

export default async function EducationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CourseManager educationId={id} />;
}
