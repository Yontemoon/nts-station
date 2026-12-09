import { Loader } from '@renderer/components/ui/loader'

export function PageLoader() {
  return (
    <div className="flex justify-center p-10">
      <Loader size="lg" />
    </div>
  )
}
