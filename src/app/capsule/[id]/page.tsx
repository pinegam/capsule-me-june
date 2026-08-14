type CapsulePageProps = {
  params: Promise<{ id: string }>;
};

export default async function CapsulePage({ params }: CapsulePageProps) {
  const { id } = await params;

  return (
    <div className="flex min-h-full flex-1 items-center justify-center px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-800">
        캡슐 번호 : {id}
      </h1>
    </div>
  );
}
