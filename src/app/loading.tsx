export default function HomeLoading() {
  return (
    <div className="relative isolate flex min-h-[80vh] items-center justify-center bg-slate-900">
      <div className="animate-pulse text-center">
        <div className="mx-auto mb-4 h-10 w-80 rounded-full bg-white/10" />
        <div className="mx-auto mb-8 h-6 w-56 rounded-full bg-white/10" />
        <div className="mx-auto h-14 w-full max-w-[42rem] rounded-full bg-white/10" />
      </div>
    </div>
  );
}
