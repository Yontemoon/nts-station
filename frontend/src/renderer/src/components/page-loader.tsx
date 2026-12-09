import { Loader } from '@renderer/components/ui/loader'

function PageLoader() {
  return (
    <div className="flex justify-center p-10">
      <Loader size="lg" />
    </div>
  )
}

export { PageLoader }
