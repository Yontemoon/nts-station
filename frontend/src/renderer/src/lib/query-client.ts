import { QueryClient } from '@tanstack/react-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Long enough that going back to a page doesn't refetch it.
      staleTime: 5 * 60_000,
      // People switch in and out of a music app all day, and refetching an infinite query
      // reloads every page the user has scrolled through.
      refetchOnWindowFocus: false,
      // By default requests wait silently while offline; this way they fail and offer a retry.
      networkMode: 'always'
    }
  }
})

export { queryClient }
